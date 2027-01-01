# Preview: the new 3D map

A separate try-out of a new design. Nothing here is part of the live page.

- `app.html`, `ui.js`, `city3d.js`, `learn.js`: page, screens, 3D map, scheduling and points. Build with `python3 preview/build.py /tmp/preview.html` from `source/`.
- `roads.js` is copied from the current app's road rules code (PR 12) and `roads.json` is its `data/roads.min.json`. Merge them back into one when this goes live.
- `city.json`: made by `prep_city.py` from the game's data and the City of Melbourne's 2023 Building Footprints (CC BY 4.0, credited under Preview tools).
- Modes: Free play, Test me (a set number of questions, with a progress bar and best score), Learn (spaced repetition). A right answer never waits: the next question is up in the same moment; only a miss waits for Next.
- Laneways and street numbers are scored by how close the tap is (`askNear`, `askNum` in `ui.js`). Laneway tests start with 30 well-known ones (`FAME` in `learn.js`).
- First visit: a 20-question benchmark quiz (`MIX` in `learn.js`, same mix each time, one go, no hints), offered again a week after the last one. Scores are kept on the device in `P.quiz` as {d day, s score, n questions, p close ones, g right per type, t seconds}. `sendScore` sends the score to GoatCounter, without names, on the live site only (needs `visitorCounter` in config.js); test: `PREVIEW=... node preview/test-send.js`.
- `drive.js`, `drive.json`: drive mode trial, in two versions: on the map (default, tap the corners) and the driver's seat. `drive_data.py` makes the json from the road graph and the City of Melbourne tree list (CC BY). One choice per crossing of the 18 main streets, one-ways followed except a last stretch of up to 60 m, closed only at physical barriers. Jobs are in `JOBS`.
- `stories.txt`: the one-line laneway stories, with a source for each. Shown when learning a lane, after an answer and in the hint.
- Every round starts with plain streets and no names; colour and names only mark what was answered in that round. Names are pinned to a spot on their street (`labelFrame`).
- Arrows and barriers always show; the Tram tracks button hides only the tracks. A marking hides while a question is about it.
- Tests: `PREVIEW=/tmp/preview.html node preview/test.js <m|d> <free|test|find|rules|all|lanes|nums|learn|menus|turn|quiz|quiz2|names|area|lms|cross|stories|drive|drive2>`.
