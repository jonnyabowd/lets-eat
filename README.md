# Let's Eat

A food planner for group trips and get-togethers, laid out as a vertical timeline. It goes day by day, each day splits into breakfast, lunch and dinner, and each meal lists its dishes.

- **Timeline:** days down the left, meals on the rail, and each dish shows who's making it.
- **Drill down:** tap a meal to see a shopping list for the whole meal, the equipment it needs, and a tab for each dish with its ingredients, recipe steps, servings and time.
- **Edit:** add or remove days and dishes, edit any dish, change meal times and rename the gathering.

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
