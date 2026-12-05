# Handoff

Work on `feature/initial-game-development` in [draft PR 1](https://github.com/whil3true/game_b/pull/1) into dev. The owner performs integration. The published baseline is c1f1ff5. Use Node 22.18 or newer, `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `npm run serve`. The app opens under /game_b/.

Four connected courts, the spindle, six etchings, the Regent, bilingual UI and music are playable. Auto detects a software renderer and composites the original static court render using its depth image. Static and dynamic render paths share the same world data. Latest validation and unverified scopes are in QA.md. Check git status and origin before continuing. Next work is improving the reward for changing a return angle, collecting true browser playthroughs and measurements, and preparing Pages CI.
