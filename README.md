# Let's Eat

A food planner for group trips and get-togethers, laid out as a threaded tree. Days hold meals, meals hold dishes, and dishes hold their ingredients. Each level folds and unfolds, like comment threads on Reddit.

- **One timeline:** days sit on a single rail with outlined markers. Each day holds its breakfast, lunch and dinner as separate rounded cards stacked underneath. Tap a card to open or close it.
- **Date range:** pick a start and an end date and the timeline fills in one day for each, with breakfast, lunch and dinner (up to 31 days). Narrowing the range hides days but keeps their dishes, so widening it again brings them back.
- **Fold any branch:** tap a row or its +/− to open or close it. Folded rows show a one-line summary.
- **Focus:** the toggle under the date pickers switches between Day focus (every day folded) and Food focus (everything open, with meal titles set larger than day titles). What's open is remembered per person and isn't shared.
- **Emoji:** tap the 🍽️ beside the title to pick another from a grid of food, drink, trip and celebration emojis, search by word (type "taco" and press Enter) or type any emoji from your keyboard. It's saved with the trip and also becomes the browser tab icon. The "Order" button next to the field restores the default plate.
- **Theme:** the bottom of the same flyout has nine colour themes (green is the default) and a Custom slider for any hue. The whole palette is one hue at fixed lightness steps, so a theme is just that hue. It's saved with the trip, so everyone sharing it sees the same colours. Each swatch is split diagonally into its dark and light shades; tapping the theme that's already chosen flips the whole app between dark and light mode (it stays flipped for every theme until tapped again).
- **Font:** below the theme, six display fonts from Google Fonts (Jockey One, the default; Bagel Fat One; Pacifico; Bungee; Lilita One; Shrikhand) restyle the title, the focused headings and the stat numbers. Each is scaled so the title fits. It's saved with the trip, like the theme.
- **Add dishes:** each meal card has a name field. Type a dish and press Order or Enter, or just move on to another field; whatever was typed is added. The field stays open while you keep adding with Enter; once you leave it, it folds into an "Add more food" button that reopens it (Esc folds it too). Tap a dish's name to rename it (Enter or tapping away saves, Esc cancels). Remove takes two taps. Adding a dish rains every food emoji down the page (at most once every 5 seconds, and not at all with reduced motion turned on). Rename the trip (the line under "Let's Eat"). Totals for days, meals and dishes sit at the bottom of the page.

## Look

The theme is monochrome (dark by default, with a light mode that flips the lightness steps): one green, `hsl(152 38% L)`, where only the lightness `L` changes from shade to shade. To try a different green, change `--h` (hue) or `--s` (saturation) at the top of the `<style>` block. Breakfast, lunch and dinner use progressively darker shades for their thread lines. The title and whichever headings are in focus use the chosen display font (Jockey One by default); everything else is Rubik, with every size on a 4px scale (12, 16, 20, 24, 28, 32, 48).

A new plan starts empty: no trip name and no dates. A short note above the date pickers explains them, the Days / Meals / Dishes toggle is hidden, and a faint preview timeline fades down to the bottom of the screen. Once dates are picked, the note fades out and the toggle fades in. Plans are saved under the browser key `lets-eat-plan-v2`; plans saved under the old key with sample data aren't loaded.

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
