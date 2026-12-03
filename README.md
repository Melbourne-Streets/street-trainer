# Melbourne Street Trainer

Learn the streets, laneways and landmarks of Melbourne's CBD. Play at **https://melbourne-streets.github.io/street-trainer/**

- `index.html`: the whole game in one page (map data and Leaflet are built in, so it needs no other downloads).
- `config.js`: the Supabase project URL and publishable key used for accounts. Both are public by design. The database rules only ever let a person see their own history.
- `source/`: the template, data, build scripts, database setup (`supabase-setup.sql`) and tests.

## Rebuilding

From `source/`, run `python3 scripts/assemble_site.py template.html ../index.html`.

## Tests

- `source/test/game.js`: game modes in guest play.
- `source/test/cloud.js`: accounts and syncing, against the local stand-in in `source/test/supabase-mock/`.
