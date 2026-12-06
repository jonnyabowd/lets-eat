# Let's Eat

A food planner for group trips and get-togethers, laid out as a vertical timeline. It goes day by day, each day splits into breakfast, lunch and dinner, and each meal lists its dishes.

- **Timeline:** days down the left, meals on the rail, and each dish shows who's making it.
- **Drill down:** tap a meal to see a shopping list for the whole meal, the equipment it needs, and a tab for each dish with its ingredients, recipe steps, servings and time.
- **Edit:** add or remove days and dishes, edit any dish, change meal times and rename the gathering.

It's one static file (`index.html`) with no build step. Open it in a browser to run it locally.

## Storage

Right now the plan saves in each visitor's own browser (`localStorage`). To make one plan everyone shares and edits, replace `load()` and `save()` in `index.html` with calls to a hosted backend such as Firebase or Supabase.

## Deploy (GitHub Pages)

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, then pick the branch and the `/ (root)` folder.
