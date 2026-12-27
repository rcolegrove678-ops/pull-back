# Pull-Back
`site/` is the whole game: plain ES modules, no build step. Three.js 0.187.0 loads from jsDelivr.
- `sim.js` physics, `tables.js` table generator, `days.js` the checked daily tables (they repeat after the last day).
- `items.js` everything gifts can unlock (looks and music only). `music.js` holds the tunes.
- New tables: `node find.js <core> <cores> <seconds> > f0.json`, then `node verify.js <core> <cores> f0.json ... > v0.json`, then `node pack.js v0.json ...`. `bot.js` is a player with a shaky thumb who never drifts; a table is kept only if it finishes ten times out of ten. Rerun after any change to `sim.js` or `tables.js`.
- Test: `npm i`, `node test.cjs`, `LIVE=1 node test.cjs`.

## Home screen version
`docs/` is the offline build that GitHub Pages serves (Settings, Pages, branch `main`, folder `/docs`). After changing `site/`, run `node build.js` and commit. `node test-app.cjs` checks that it opens with no network.
