# Melbourne Street Trainer

Learn the streets, laneways and landmarks of Melbourne's CBD. Play at **https://melbourne-streets.github.io/street-trainer/**

- `index.html`: the whole game in one page (map data and Leaflet are built in, so it needs no other downloads).
- `manifest.webmanifest`, `sw.js`, `icons/`: make the game installable on phones (Add to Home Screen) and let the installed app open offline. `sw.js` always fetches the newest page first, so deploys show up straight away.
- `config.js`: the Supabase project URL and publishable key used for accounts. Both are public by design. The database rules only ever let a person see their own history.
- Visitor counter: `visitorCounter` in `config.js` is a GoatCounter account name. The page sends it one anonymous ping per opening; if that is blocked the game carries on as normal.
- `source/`: the template, data, build scripts, database setup (`supabase-setup.sql`) and tests.

## Rebuilding

From `source/`, run `python3 scripts/assemble_site.py template.html ../index.html`.

## Tests

- `source/test/game.js`: game modes in guest play.
- `source/test/features.js`: install prompt, offline start, quick test and hints (`node test/features.js <repo folder> <shot dir> [mobile]`).
- `source/test/answers.js`: typo and abbreviation checking.
- `source/test/counter.js`: the game works the same with the visitor counter working, blocked, hanging or failing (`node test/counter.js <repo folder>`).
- `source/test/cloud.js`: accounts and syncing, against the local stand-in in `source/test/supabase-mock/`.
