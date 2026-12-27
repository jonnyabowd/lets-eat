# Let's Eat

A food planner for group trips and get-togethers, laid out as a threaded tree. Days hold meals, meals hold dishes, and dishes hold their ingredients. Each level folds and unfolds, like comment threads on Reddit.

- **One timeline:** days sit on a single rail with outlined markers. Each day holds its breakfast, lunch and dinner as separate rounded cards stacked underneath. Tap a card to open or close it.
- **Date range:** pick a start and an end date and the timeline fills in one day for each, with breakfast, lunch and dinner (up to 31 days). Narrowing the range hides days but keeps their dishes, so widening it again brings them back.
- **Fold any branch:** tap a row or its +/− to open or close it. Folded rows show a one-line summary.
- **Focus:** the toggle under the date pickers switches between View days (every day folded) and View food (everything open, with meal titles set larger than day titles). What's open is remembered per person and isn't shared.
- **Emoji:** tap the 🍽️ beside the title (or the smaller copy beside the trip name at the bottom of the page) to pick another from a grid of food, drink, trip and celebration emojis, search by word (type "taco" and press Enter) or type any emoji from your keyboard. It's saved with the trip and also becomes the browser tab icon. The 🍽️ plate is first in the grid to go back to the default.
- **Theme:** the bottom of the same flyout has nine colour themes (green is the default) and a Custom slider for any hue. The whole palette is one hue at fixed lightness steps, so a theme is just that hue. It's your own: each browser keeps its own theme for each trip, so friends on the same trip can each pick theirs. Until you pick, a trip opens in the colour and font its creator had when they made it. Each swatch is split diagonally into its dark and light shades; tapping the theme that's already chosen flips the whole app between dark and light mode (it stays flipped for every theme until tapped again).
- **Font:** below the theme, 21 display fonts from Google Fonts, in a scrolling grid, each at its heaviest weight (Caprasimo, the default; Jockey One; Bagel Fat One; Pinyon Script; Bungee; Lilita One; Racing Sans One; Kavoon; Rum Raisin; Sarina; Courgette; Coiny; Amaranth; Kreon; Danfo; Gluten; Lisu Bosa; Iosevka Charon Mono; Castoro; IBM Plex Serif; Lusitana) restyle the title, the focused headings and the stat numbers. Each is scaled so the title fits. Like the theme, it's your own choice.
- **Showroom:** a brand-new trip flips to a random colour and title-font pairing every two seconds until it's named. Naming it (or picking a colour or font yourself) stops on whatever is showing, and that pairing becomes yours and the trip's starting look. It doesn't run with reduced motion turned on.
- **Easter egg:** pick dates before naming the trip and it's called "Where Are We Going?" until someone renames it.
- **Avatars:** every dish shows who it's from, at the left of its name: their avatar, or a plus in an empty circle until someone is set up. Tap it to open a switcher of big circles: tap someone to credit the dish to them, tap the person already on the dish to edit their avatar, or tap the plus to add someone new, or the ✕ to close it. The edit panel is laid out like the title's emoji panel: a name, an emoji grid (faces, animals, food and more) with a search or type-any-emoji field, colours plus a Custom slider for any colour, and Upload photo and Remove person buttons. Removing someone takes them off their dishes (the dishes stay) after a confirmation. Without an emoji or photo, the avatar is the first letter of their name. Whoever you last picked or added is used for the next dishes you add, and this browser remembers them. After choosing a photo you can crop it: drag it around the circle and pinch, scroll or slide to zoom, then tap Use photo. Tap a photo avatar in the panel (it has a small crop badge) to adjust the crop later: the whole photo (shrunk to about 20KB) is kept with the person along with where it was cropped, so anyone on the trip can zoom back out and move it around. Photos are shrunk to a small square before they're saved.
- **Add dishes:** each meal card has a name field. Type a dish and press Add or Enter, or just move on to another field; whatever was typed is added. The field stays open while you keep adding with Enter; once you leave it, it folds into an "Add more food" button that reopens it (Esc folds it too). A meal with no dishes shows "Remove" at the right of its header; tapping it shrinks the card to "Add lunch" (or whichever meal), which brings it back. Removed meals drop out of the day's summary, its check mark and the meal count. Tap a dish's name to rename it (Enter or tapping away saves, Esc cancels). Remove takes two taps. Adding a dish rains every food emoji down the page (at most once every 5 seconds, and not at all with reduced motion turned on). Rename the trip (the line under "Let's Eat"). Totals for days, meals and items (dishes) sit at the bottom of the page.

## Look

The theme is monochrome (dark by default, with a light mode that flips the lightness steps): one green, `hsl(152 38% L)`, where only the lightness `L` changes from shade to shade. To try a different green, change `--h` (hue) or `--s` (saturation) at the top of the `<style>` block. Breakfast, lunch and dinner use progressively darker shades for their thread lines. The title and whichever headings are in focus use the chosen display font (Caprasimo by default); everything else is Rubik, with every size on a 4px scale (12, 16, 20, 24, 28, 32, 48).

A new plan starts empty: no trip name and no dates. A short note above the date pickers explains them, the Days / Meals / Dishes toggle is hidden, and a faint preview timeline fades down to the bottom of the screen. Once dates are picked, the note fades out and the toggle fades in. Plans are saved under the browser key `lets-eat-plan-v2`; plans saved under the old key with sample data aren't loaded.

It's one static file (`index.html`) with no build step. Open it in a browser to run it locally.

## Shared plan (Supabase)

When `config.js` holds a Supabase project, each trip gets its own link, and everyone with that link sees and edits the same plan live. When it's `null`, each browser keeps its own copy.

- **Each trip has its own random link.** The bare site is a blank draft. The first time you name the trip or pick a date, it gets a 20-character random id and the address bar switches to it: `letsplan.link/t/kl0gr1pzq58cz59uw4rz` (older `#kl0gr…` links still work and switch over). Share that link; knowing it is the access code, and it's far too long to guess.
- **Share trip** (bottom of the page, next to the trip name) opens the phone's share sheet, or copies the link on computers. It shares just a short link, with no message text, `https://letsplan.link/t/<id>`, which shows a preview of the trip when pasted into a chat (see below) and then opens it.
- **The link never changes.** Rename the trip as often as you like; everyone's link keeps working.
- **A link to a trip that doesn't exist** (say, cut off when copied) says so and opens a blank draft instead of creating it.
- **Locked down:** browsers can't read the table or list trips. They can only open a trip by its exact id, create a new trip and save an existing one, through three database functions (`get_plan`, `create_plan`, `save_plan`). Nobody can delete a trip.
- Live updates go over a broadcast channel per trip: each save pings everyone else on that trip, and they fetch the new version.
- The whole plan is stored as JSON in one row. The last save wins, so if two people save at the same instant, one of those edits can be lost.

### Setup
1. In the [Supabase dashboard](https://supabase.com/dashboard), create a project (any region; the free tier is plenty).
2. Open **SQL Editor → New query**, paste the contents of `supabase.sql` and click **Run**. It's safe to run again after changes.
3. Open **Project Settings → API** (or **Connect**) and copy the **Project URL** and the **anon public** key.
4. Put them in `config.js`: `window.LETS_EAT_SUPABASE = { url: "https://xxxx.supabase.co", anonKey: "eyJ..." };`

The URL and anon key are meant to be public; row-level security protects the data. Never put the `service_role` key in `config.js`.

## Deploy (GitHub Pages)

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, then pick the branch and the `/ (root)` folder.

## letsplan.link and link previews (Cloudflare Worker)

The domain letsplan.link is run by a small Cloudflare Worker in `worker/`:

- `letsplan.link/t/<id>` is the app opened on that trip, with the trip's own preview tags swapped in: the title "What should we eat?" (the trip's name is in the image), its dates and totals as the description, and its image. It's the address the app shows and Share trip hands out, so any copied trip link gets its preview. Chat apps never see what comes after a `#`, which is why trips need this path. There's no redirect, since some apps (iMessage) load the page like a browser and would follow it to the plain tags.
- `letsplan.link/og/<id>.png` draws the preview image: the trip's emoji (large, to the left) beside its name and dates, with its days, meals and items along the bottom like the page's footer, in the colour and title font the trip was made in. Images are cached for a day; the link carries a version so a changed trip gets a new image.
- `letsplan.link/icon.png` and `/manifest.webmanifest` give the Home Screen icon: adding a trip to a phone's Home Screen shows the trip's emoji on your theme colour, named after the trip, and opens that trip (in the browser, so it keeps who you are). The app keeps both links up to date as the emoji, colour or name change.
- Everything else is passed through to GitHub Pages, so the app still deploys from `main`.
- The old address, `jonnyabowd.github.io/lets-eat`, sends people on to letsplan.link (same trip link). Each address keeps its own browser storage, so the move brings along who you are on each trip, your look and any unsaved draft.

To deploy a change to the Worker: in `worker/`, run `npm install`, then `npx wrangler deploy` with `CLOUDFLARE_API_TOKEN` set to a token that has Workers Scripts edit on the account and Workers Routes and DNS edit on letsplan.link.

