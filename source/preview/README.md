# Preview: the city that lights up

A separate try-out of a new design. Nothing here is part of the live page.

- `app.html`, `city3d.js`, `learn.js`, `ui.js`: page, 3D city, scheduling/points, screens. Build with `python3 preview/build.py /tmp/preview.html` from `source/`.
- `city.json`: made by `fetch_buildings.py` (Overture outlines, writes `b.parquet`) then `prep_city.py`. About two thirds of building heights are estimates, because the open map has none for them.
- Street facts for new streets are in `FACT` in `ui.js`. One-way, tram and turn data (separate work) can join each street in `city.json` and be drawn in `city3d.js`.
- Tests: `node preview/test-misc.js` and `node preview/test-play.js <m|d> <streets already lit> <share of wrong answers>` play the built page.
