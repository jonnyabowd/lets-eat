// letsplan.link: share links with a preview made from the trip, and the app itself.
//   /t/<id>      the app opened on that trip, carrying the trip's own preview tags
//   /og/<id>.png the preview image: trip name, dates and the days, meals and items totals
//   anything else is passed through to the app on GitHub Pages, so it still deploys from main
import { ImageResponse, loadGoogleFont } from "workers-og";

const ORIGIN = "https://jonnyabowd.github.io/lets-eat";
// The same public URL and publishable key the app uses (config.js); trips are only readable by id
const SUPABASE = "https://gpuvtjaliypasimptsjq.supabase.co";
const KEY = "sb_publishable__hvl0F2FuC52DLZQ86aTcA_2cNVVmn3";
const ID = /^[a-z0-9]{1,60}$/;
const FONTS = { "Jockey One": 1, "Bagel Fat One": .82, "Pinyon Script": 1, "Bungee": .7, "Lilita One": .9, "Racing Sans One": .8 };
const MAXDAYS = 31;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    let m;
    if ((m = url.pathname.match(/^\/t\/([a-z0-9]+)\/?$/))) return tripPage(url, m[1]);
    if ((m = url.pathname.match(/^\/og\/([a-z0-9]+)\.png$/))) return tripImage(req, ctx, m[1]);
    return fetch(ORIGIN + url.pathname + url.search, { headers: req.headers, method: req.method });
  },
};

async function getPlan(id) {
  if (!ID.test(id)) return null;
  const r = await fetch(SUPABASE + "/rest/v1/rpc/get_plan", {
    method: "POST",
    headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_id: id }),
  });
  if (!r.ok) return null;
  const p = await r.json();
  return p && typeof p === "object" ? p : null;
}

// --- The numbers, worked out the same way as the app's footer
const parseDay = s => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const iso = d => d.toISOString().slice(0, 10);
const fmt = s => parseDay(s).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
function summary(p) {
  const days = Array.isArray(p.days) ? p.days : [];
  let a = p.start, b = p.end;
  if ((!a || !b) && days.length) { const ds = days.map(d => d.date).sort(); a = a || ds[0]; b = b || ds[ds.length - 1]; }
  const ok = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
  if (!ok(a) || !ok(b)) return { title: str(p.title), dates: "", days: 0, meals: 0, items: 0 };
  let n = 0, meals = 0, items = 0;
  for (const d = parseDay(a), e = parseDay(b); d <= e && n < MAXDAYS; d.setUTCDate(d.getUTCDate() + 1), n++) {
    const day = days.find(x => x.date === iso(d));
    if (!day) { meals += 3; continue; }// a day nobody's opened yet still has its three meals
    for (const ml of day.meals || []) if (!ml.off) { meals++; items += (ml.dishes || []).length; }
  }
  return { title: str(p.title), dates: fmt(a) + (b !== a ? " to " + fmt(b) : ""), days: n, meals, items };
}
const str = v => (typeof v === "string" ? v.trim().slice(0, 80) : "");
const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// A trip's page is the app itself with the trip's own preview tags swapped in. No redirect: some
// apps (iMessage among them) load the page like a browser and would follow one to the plain tags.
async function tripPage(url, id) {
  const [p, app] = await Promise.all([getPlan(id), fetch(ORIGIN + "/", { cf: { cacheTtl: 60 } })]);
  if (!p) return new Response(app.body, { status: app.status, headers: page(app.headers) });// the app says the link's wrong
  const s = summary(p);
  const title = s.title || "Let's Eat";
  const desc = [s.dates, s.days ? `${plural(s.days, "day")}, ${plural(s.meals, "meal")}, ${plural(s.items, "item")}` : ""].filter(Boolean).join(" · ")
    + (s.dates ? ". " : "") + "What should we eat? Add what you're bringing.";
  // the version makes apps fetch a new image once the totals change
  const v = ["7", s.title, s.dates, s.days, s.meals, s.items, p.emoji || "", p.hue ?? "", p.font || ""].join("|");
  const img = `${url.origin}/og/${id}.png?v=${await hash(v)}`;
  const set = { "og:title": "What should we eat?", "og:description": desc, "og:image": img, "og:image:alt": title, "description": desc };
  const meta = { element(el) { const k = el.getAttribute("property") || el.getAttribute("name"); if (k in set) el.setAttribute("content", set[k]); } };
  return new HTMLRewriter()
    .on("head", { element(el) { el.prepend('<base href="/">', { html: true }); el.append(`<meta property="og:url" content="${esc(url.origin + url.pathname)}">`, { html: true }); } })
    .on("title", { element(el) { el.setInnerContent(title); } })
    .on("meta[property^='og:'], meta[name='description']", meta)
    .transform(new Response(app.body, { status: 200, headers: page(app.headers) }));
}
const page = h => { const o = new Headers(h); o.set("Content-Type", "text/html; charset=utf-8"); o.set("Cache-Control", "public, max-age=60"); o.delete("Content-Length"); return o; };

async function hash(s) {
  const b = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 6).map(x => x.toString(16).padStart(2, "0")).join("");
}

async function tripImage(req, ctx, id) {
  const cache = caches.default, hit = await cache.match(req);
  if (hit) return hit;
  const p = await getPlan(id);
  if (!p) return fetch(ORIGIN + "/og.png");
  const s = summary(p);
  const h = Number.isFinite(+p.hue) && p.hue !== null && p.hue !== "" ? ((+p.hue % 360) + 360) % 360 : 152;
  const font = Object.hasOwn(FONTS, p.font) ? p.font : "Jockey One", dz = FONTS[font];
  const emoji = str(p.emoji) || "🍽️";
  const c = l => `hsl(${h}, 38%, ${l}%)`;
  const title = s.title || "Let's Eat";
  const tsize = Math.round((title.length > 28 ? 92 : title.length > 18 ? 112 : 136) * dz);// a little smaller, to make room for the emoji
  const stat = (n, w) => `<div style="display:flex;flex-direction:column;flex:1;padding:22px 32px;background:${c(12)};border:2px solid ${c(19)};border-radius:20px">
      <div style="display:flex;font-family:'Disp';font-size:${Math.round(112 * dz)}px;line-height:1;color:${c(93)}">${n}</div>
      <div style="display:flex;margin-top:13px;font-size:38px;color:${c(64)}">${n === 1 ? w : w + "s"}</div></div>`;
  const html = `<div style="display:flex;flex-direction:column;width:1200px;height:630px;padding:48px 64px 56px;background:${c(7)};color:${c(93)};font-family:'Rubik'">
    <div style="display:flex;flex:1;flex-direction:column;justify-content:center;padding-bottom:28px">
      <div style="display:flex;align-items:center">
        <div style="display:flex;flex:none;width:120px;height:120px;align-items:center;justify-content:center;font-size:120px;line-height:1;margin-right:36px">${esc(emoji)}</div>
        <div style="display:flex;flex:1;font-family:'Disp';font-size:${tsize}px;line-height:1.08">${esc(title)}</div>
      </div>
      ${s.dates ? `<div style="display:flex;margin:26px 0 0 156px;font-size:52px;color:${c(64)}">${esc(s.dates)}</div>` : ""}
    </div>
    <div style="display:flex;margin-left:156px">${stat(s.days, "day")}<div style="display:flex;width:20px"></div>${stat(s.meals, "meal")}<div style="display:flex;width:20px"></div>${stat(s.items, "item")}</div>
  </div>`;
  const text = "0123456789" + title + s.dates;
  const [disp, rubik] = await Promise.all([
    loadGoogleFont({ family: font, text }),
    loadGoogleFont({ family: "Rubik", weight: 500, text: text + "daysmealsitems to" }),
  ]);
  const res = new ImageResponse(html, {
    width: 1200, height: 630, emoji: "twemoji",
    fonts: [{ name: "Disp", data: disp, weight: 400, style: "normal" }, { name: "Rubik", data: rubik, weight: 500, style: "normal" }],
  });
  const out = new Response(res.body, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
  ctx.waitUntil(cache.put(req, out.clone()));
  return out;
}
