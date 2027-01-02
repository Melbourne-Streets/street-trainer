# Preview: the new 3D map

A separate try-out of a new design. Nothing here is part of the live page.

- `app.html`, `ui.js`, `city3d.js`, `learn.js`: page, screens, 3D map, scheduling and points. Build with `python3 preview/build.py /tmp/preview.html` from `source/`.
- `roads.js` is copied from the current app's road rules code (PR 12) and `roads.json` is its `data/roads.min.json`. Merge them back into one when this goes live.
- `city.json`: made by `prep_city.py` from the game's data and the City of Melbourne's 2023 Building Footprints (CC BY 4.0, credited under Preview tools).
- Home page (Jack, 2027-01-02): Learn (the one yellow button), Test me with Change, Free play. Nothing else. A right answer never waits: the next question is up in the same moment; only a miss waits for Next.
- Rush and three strikes are parked: the code stays in ui.js, opened only by `__preview.rush()` and `__preview.strikes()` in the tests.
- Learn (`plan` in learn.js) is the main button: due and missed ones, a few new ones, finishing on a known one. Every mode puts due and missed ones first (`testList`, `run`), and `answered` runs the same schedule everywhere. The 20-question check stays random so scores compare.
- A right answer: `City.run` sends green along the street (420 ms, under the next question), tick, note, short buzz on Android. Sound is off at first and offered once (`sndOffer`).
- `fx.js`: the streak flame on the progress bar (`heat` in ui.js: in a round of 15 it starts at 5 right in a row and is full at 12; a miss puts it out) and the four-second "Perfect run" moment for a perfect round of five or more (`perfectShow`): a ring of fire in the middle of the screen with fireworks round it. Any tap or key ends it; a level card waits until it is over. With reduced motion nothing moves and there are no fireworks. Test part: `flame`.
- Learn shows the new ones first, then mixes the questions: at least two other turns come between seeing a street and being asked about it (`plan`, `nextStep` in learn.js). Each one is asked until it's right once, then it's done for that round and never offered as a wrong option; new ones return in the next round (`e`), then after 1/3/7/16/35/80 days.
- Laneways and street numbers are scored by how close the tap is (`askNear`, `askNum` in `ui.js`). Laneway tests start with 30 well-known ones (`FAME` in `learn.js`).
- First visit: a 20-question benchmark quiz (`MIX` in `learn.js`, same mix each time, one go, no hints), offered again a week after the last one. Scores are kept on the device in `P.quiz` as {d day, s score, n questions, p close ones, g right per type, t seconds}. `sendScore` sends the score to GoatCounter, without names, on the live site only (needs `visitorCounter` in config.js); test: `PREVIEW=... node preview/test-send.js`.
- `drive.js`, `drive.json`: drive mode on the map, parked and not linked from the home page (`__preview.drive()` opens it). `drive_data.py` makes the json from the road graph. An earlier driver's seat view was dropped; it is in the git history (commit aa543f9).
- `stories.txt`: the one-line laneway stories, with a source for each. Shown when learning a lane, after an answer and in the hint.
- Phones and tablets: letters are drawn on the page (`KEYS` in ui.js) and the box is read-only, so the phone's keyboard never opens.
- Letters on phones (`typeKey`, `wireKeys`, `KB` in ui.js) behave like a phone keyboard: types on release, slide to correct, two-thumb overlap, held delete, cursor, no dead gaps. The box is read-only so the phone's own keyboard never opens; we draw the cursor. `City.hush` pauses the map while typing. Test part: `board`.
- Levels (`LEVELS`, `NEED`, `gain`, `placeFrom` in learn.js): 7 levels, each opens a topic. The 20 questions set the starting level, XP or a 14/15 level test (11 on the level, 4 from earlier levels) moves up. Locked topics are left off the map, out of tests and out of Learn. Preview tools has "Go up a level". Moving up by XP also takes 60% of the level's items right (`GATE`, `goal`; Jack, 2027-01-02); the bar is half XP, half items right.
- Every round starts with plain streets and no names; colour and names only mark what was answered in that round. Names are pinned to a spot on their street (`labelFrame`).
- Arrows and barriers always show; the Tram tracks button hides only the tracks. A marking hides while a question is about it.
- Tests: `PREVIEW=/tmp/preview.html node preview/test.js <m|d> <free|test|find|rules|all|lanes|nums|numblock|zone|learn|menus|turn|quiz|quiz2|names|area|lms|cross|stories|route|keys|board|play|flame|levels|levels2>`.
- Street numbers: a tap in the right block or the one next to it is correct (Jack, 2027-01-02), two blocks away needs practice, further is incorrect. With a hint it's needs practice at best.
- Street number questions name the streets on the map (Jack, 2027-01-02). `ODD_ITEMS` in roads.js asks which side the odd numbers are on: two items, a different street each time, because every street going the same way has the same side.
- `ZONE` in ui.js: a landmark that is an area. Chinatown is Little Bourke Street from Swanston to Spring; any tap in it counts.
