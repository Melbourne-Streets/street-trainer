# Preview: the city that lights up

A separate try-out of a new design. Nothing here is part of the live page.

- `app.html`, `ui.js`, `city3d.js`, `learn.js`: page, screens, 3D map, scheduling and points. Build with `python3 preview/build.py /tmp/preview.html` from `source/`.
- `roads.js` is copied from the current app's road rules code (PR 12) and `roads.json` is its `data/roads.min.json`. Merge them back into one when this goes live.
- `city.json`: made by `prep_city.py` from the game's data and the City of Melbourne's 2023 Building Footprints (CC BY 4.0, credited under Preview tools).
- Modes: Free play, Test me (non-stop), Learn (spaced repetition). A right answer never waits: the next question is up in the same moment.
- Tests: `PREVIEW=/tmp/preview.html node preview/test.js <m|d> <free|test|find|rules|all|learn|menus>`.
