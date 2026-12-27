// letsplan.link: share links with a preview made from the trip, and the app itself.
//   /t/<id>      the app opened on that trip, carrying the trip's own preview tags
//   /og/<id>.png the preview image: trip name, dates and the days, meals and items totals
//   /icon.png    the Home Screen icon: an emoji on the theme's colour (?e=emoji&h=hue&m=l for light&s=size)
//   /manifest.webmanifest  names the Home Screen icon after the trip and opens it on the trip
//   anything else is passed through to the app on GitHub Pages, so it still deploys from main
import { ImageResponse, loadGoogleFont } from "workers-og";

const ORIGIN = "https://jonnyabowd.github.io/lets-eat";
// The same public URL and publishable key the app uses (config.js); trips are only readable by id
const SUPABASE = "https://gpuvtjaliypasimptsjq.supabase.co";
const KEY = "sb_publishable__hvl0F2FuC52DLZQ86aTcA_2cNVVmn3";
const ID = /^[a-z0-9]{1,60}$/;
// [size, weight], as in the app
const FONTS = Object.fromEntries([["Caprasimo",.84],["Jockey One",1.01],["Bagel Fat One",.83],["Pinyon Script",1.2],["Bungee",.72],["Lilita One",.93],["Racing Sans One",.97],["Kavoon",.83],["Rum Raisin",.95],["Sarina",.74],["Courgette",.91],["Coiny",.84],["Amaranth",.91,700],["Kreon",.95,700],["Danfo",.76],["Gluten",.78,900],["Lisu Bosa",.97,900],["Iosevka Charon Mono",.81,700],["Castoro",.89,700],["IBM Plex Serif",.83,700],["Lusitana",.97,700]].map(([n, z, w]) => [n, [z, w || 400]]));
const MAXDAYS = 31;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    let m;
    if ((m = url.pathname.match(/^\/t\/([a-z0-9]+)\/?$/))) return tripPage(url, m[1]);
    if ((m = url.pathname.match(/^\/og\/([a-z0-9]+)\.png$/))) return tripImage(req, ctx, m[1]);
    if (url.pathname === "/icon.png") return icon(req, ctx, url);
    if (url.pathname === "/manifest.webmanifest") return manifest(url);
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
  const v = ["8", s.title, s.dates, s.days, s.meals, s.items, p.emoji || "", p.hue ?? "", p.font || ""].join("|");
  const img = `${url.origin}/og/${id}.png?v=${await hash(v)}`;
  const set = { "og:title": "What should we eat?", "og:description": desc, "og:image": img, "og:image:alt": title, "description": desc };
  const meta = { element(el) { const k = el.getAttribute("property") || el.getAttribute("name"); if (k in set) el.setAttribute("content", set[k]); } };
  return new HTMLRewriter()
    .on("head", { element(el) { el.prepend('<base href="/">', { html: true }); el.append(`<meta property="og:url" content="${esc(url.origin + url.pathname)}">`, { html: true }); } })
    .on("title", { element(el) { el.setInnerContent(title); } })
    .on("meta[property^='og:'], meta[name='description']", meta)
    .on("link#touchIcon", { element(el) { const q = iconQuery(str(p.emoji), hueOf(p.hue), p.mode === "light"); el.setAttribute("href", "/icon.png" + (q.size ? "?" + q : "")); } })
    .on("link#manifest", { element(el) { const q = iconQuery(str(p.emoji), hueOf(p.hue), p.mode === "light"); q.set("t", id); if (s.title) q.set("n", s.title); el.setAttribute("href", "/manifest.webmanifest?" + q); } })
    .transform(new Response(app.body, { status: 200, headers: page(app.headers) }));
}
// The Home Screen icon and manifest links, for a trip's emoji and colour (the app keeps them up to date)
function iconQuery(emoji, h, light) {
  const q = new URLSearchParams();
  if (emoji && emoji !== "🍽️") q.set("e", emoji);
  if (h !== 152) q.set("h", h);
  if (light) q.set("m", "l");
  return q;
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
  const h = hueOf(p.hue);
  const font = Object.hasOwn(FONTS, p.font) ? p.font : "Caprasimo", [dz, dw] = FONTS[font];
  const emoji = str(p.emoji) || "🍽️";
  const c = l => `hsl(${h}, 38%, ${l}%)`;
  const title = s.title || "Let's Eat";
  const tsize = Math.round((title.length > 28 ? 92 : title.length > 18 ? 112 : 136) * dz);// a little smaller, to make room for the emoji
  const stat = (n, w) => `<div style="display:flex;flex-direction:column;flex:1;padding:22px 32px;background:${c(12)};border:2px solid ${c(19)};border-radius:20px">
      <div style="display:flex;font-family:'Disp';font-weight:${dw};font-size:${Math.round(112 * dz)}px;line-height:1;color:${c(93)}">${n}</div>
      <div style="display:flex;margin-top:13px;font-size:38px;color:${c(64)}">${n === 1 ? w : w + "s"}</div></div>`;
  const html = `<div style="display:flex;flex-direction:column;width:1200px;height:630px;padding:48px 64px 56px;background:${c(7)};color:${c(93)};font-family:'Rubik'">
    <div style="display:flex;flex:1;flex-direction:column;justify-content:center;padding-bottom:28px">
      <div style="display:flex;align-items:center">
        <div style="display:flex;flex:none;width:120px;height:120px;align-items:center;justify-content:center;font-size:120px;line-height:1;margin-right:36px">${esc(emoji)}</div>
        <div style="display:flex;flex:1;font-family:'Disp';font-weight:${dw};font-size:${tsize}px;line-height:1.08">${esc(title)}</div>
      </div>
      ${s.dates ? `<div style="display:flex;margin:26px 0 0 156px;font-size:52px;color:${c(64)}">${esc(s.dates)}</div>` : ""}
    </div>
    <div style="display:flex;margin-left:156px">${stat(s.days, "day")}<div style="display:flex;width:20px"></div>${stat(s.meals, "meal")}<div style="display:flex;width:20px"></div>${stat(s.items, "item")}</div>
  </div>`;
  const text = "0123456789" + title + s.dates;
  const [disp, rubik] = await Promise.all([
    loadGoogleFont({ family: font, weight: dw, text }),
    loadGoogleFont({ family: "Rubik", weight: 500, text: text + "daysmealsitems to" }),
  ]);
  const res = new ImageResponse(html, {
    width: 1200, height: 630, emoji: "twemoji",
    fonts: [{ name: "Disp", data: disp, weight: dw, style: "normal" }, { name: "Rubik", data: rubik, weight: 500, style: "normal" }],
  });
  const out = new Response(res.body, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
  ctx.waitUntil(cache.put(req, out.clone()));
  return out;
}

const hueOf = v => (v !== null && v !== "" && Number.isFinite(+v) ? Math.round(((+v % 360) + 360) % 360) : 152);
// One emoji (a few code points at most: flags, skin tones, joined emoji)
const emojiOf = v => { const e = String(v || "").slice(0, 16); return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(e) ? e : "🍽️"; };

// iOS rounds the corners itself, and Android crops to its own shape: the emoji sits well inside the middle
async function icon(req, ctx, url) {
  const cache = caches.default, hit = await cache.match(req);
  if (hit) return hit;
  const q = url.searchParams;
  const size = [180, 192, 512].includes(+q.get("s")) ? +q.get("s") : 180;
  const h = hueOf(q.get("h")), light = q.get("m") === "l";
  const e = Math.round(size * .58);
  const html = `<div style="display:flex;width:${size}px;height:${size}px;align-items:center;justify-content:center;background:hsl(${h}, 38%, ${light ? 89 : 11}%)">
    <div style="display:flex;width:${e}px;height:${e}px;align-items:center;justify-content:center;font-size:${e}px;line-height:1">${esc(emojiOf(q.get("e")))}</div></div>`;
  const res = new ImageResponse(html, { width: size, height: size, emoji: "twemoji" });
  const out = new Response(res.body, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=604800" } });
  ctx.waitUntil(cache.put(req, out.clone()));
  return out;
}

// Adding a trip to the Home Screen names the icon after the trip and opens that trip. It opens in the
// browser rather than as a separate app, so it keeps who you are and your theme from the browser.
function manifest(url) {
  const q = url.searchParams, id = ID.test(q.get("t") || "") ? q.get("t") : "";
  const name = str(q.get("n")).slice(0, 40) || "Let's Eat";
  const iq = iconQuery(emojiOf(q.get("e")), hueOf(q.get("h")), q.get("m") === "l");
  const src = s => { const x = new URLSearchParams(iq); x.set("s", s); return "/icon.png?" + x; };
  const bg = `hsl(${hueOf(q.get("h"))} 38% ${q.get("m") === "l" ? 89 : 11}%)`;
  const body = {
    name, short_name: name, start_url: id ? "/t/" + id : "/", scope: "/", display: "browser",
    background_color: bg, theme_color: bg,
    icons: [
      { src: src(192), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: src(512), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: src(512), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=300" } });
}
