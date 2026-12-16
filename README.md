# Let's Eat

A food planner for group trips and get-togethers, laid out as a threaded tree. Days hold meals, meals hold dishes, and dishes hold their ingredients. Each level folds and unfolds, like comment threads on Reddit.

- **One timeline:** by default every level sits on a single rail and expands straight down. Marker size and fill show the level: solid for days and meals, outlined and smaller for dishes and their sections. "Nested view" switches to an indented, threaded layout, and each person's choice is remembered in their browser.
- **Fold any branch:** tap a row or its +/− to open or close it. In nested view you can also tap a thread line to fold everything inside it. Folded rows show a one-line summary.
- **Zoom:** "Show" opens the whole plan to one level: Days, Meals, Dishes or Ingredients. What's open is remembered per person and isn't shared.
- **Inside a dish:** cook, servings, time and ingredients, plus Recipe and Equipment sections that start folded. Each meal also has a combined shopping list.
- **Edit:** add or remove days and dishes, edit a dish in a side panel and rename the trip (the line under "Let's Eat"). Totals for days, meals, dishes, cooks, ingredients and people sit at the bottom of the page.

## Look

The theme is dark and monochrome: one green, `hsl(152 38% L)`, where only the lightness `L` changes from shade to shade. To try a different green, change `--h` (hue) or `--s` (saturation) at the top of the `<style>` block. Breakfast, lunch and dinner use progressively darker shades for their thread lines. The type is Manrope throughout.

It's one static file (`index.html`) with no build step. Open it in a browser to run it locally.

## Shared plan (Firebase Firestore)

When `config.js` holds a Firebase config, everyone with the link sees and edits the same plan, and changes show up live. When it's `null`, each browser keeps its own copy.

- Each gathering is one Firestore document, `plans/<name>`. The link's `#name` picks it: `…/lets-eat/#ski-trip` is a separate plan, and no `#` means `main`.
- The plan is stored as one JSON string, because Firestore can't hold nested arrays. The last save wins, so if two people save at the same instant, one of those edits can be lost.
- `firestore.rules` lets anyone with the link read and edit, but blocks deletes and any other data.

### Setup
1. In the [Firebase console](https://console.firebase.google.com), create a project. Google Analytics isn't needed.
2. Go to **Build → Firestore Database → Create database**, pick a region and start in **production mode**.
3. On the **Rules** tab, paste the contents of `firestore.rules` and publish.
4. Go to **Project settings → General → Your apps → Web (`</>`)**, register an app and copy the `firebaseConfig` object.
5. Put it in `config.js`: `window.LETS_EAT_FIREBASE = { apiKey: "...", projectId: "...", ... };`

The web config values aren't secret; the rules protect the data. GitHub may still flag the API key. To lock it down, restrict the key to `jonnyabowd.github.io` in Google Cloud Console → APIs & Services → Credentials.

## Deploy (GitHub Pages)

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, then pick the branch and the `/ (root)` folder.
