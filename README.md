# Tideglass Canticle

A sounding keeper crosses the exposed reefs of a tidal observatory. Cast a brass spindle through a shell, step across its bearing, then draw the gold thread back through the formation. The Archive and Orchard can be tuned in either order. Their bells open the Meridian Crown.

[Desktop play address](https://whil3true.github.io/game_b/) · [Gameplay images](docs/media) · [Verification record](docs/QA.md)

GitHub Pages publishes successful builds of `dev`. The initial game is under review in [draft PR 1](https://github.com/whil3true/game_b/pull/1). The owner controls integration.

## Controls

| Action | Input |
|---|---|
| Move relative to the screen | WASD or arrow keys |
| Aim and cast | Left mouse button |
| Recall the spindle | Right mouse button or left-click again |
| Cast at the nearest shell / recall | J / K |
| Dodge / sound a full three-note chime | Space / Q |
| Tune an instrument or drink from a cistern | E |
| Chart and etchings / pause | Tab / Esc |

The game supports English and Russian. Language, audio, graphics, and camera movement are configurable in Settings. The game saves locally during a voyage and when paused. After victory or defeat, retry the same chart or start a fresh voyage.

## Development

Use Node 22.18 or newer. From the repository root:

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run verify:dist
npm run serve
```

Open `http://localhost:4173/game_b/`. Desktop Chrome or Edge with WebGL 2, a keyboard and a mouse are the target. For a seeded run append `?seed=1729`. The static build has no runtime network dependency beyond serving its own files.

`npm run smoke` exercises the production application in Chromium. `npm run benchmark` records at least 60 seconds of active gameplay at a 1920 × 1080 viewport. Both use an installed Playwright Chromium or the system Chromium. Set `CHROMIUM_PATH` to select an installed Chrome or Edge executable. CI installs Playwright Chromium. `npm run zip` packages the verified contents of dist.

Production notes cover [game design](docs/GAME_DESIGN.md), [art direction](docs/ART_DIRECTION.md), [asset production](docs/ASSET_PIPELINE.md), [architecture](docs/ARCHITECTURE.md), [reference research](docs/RESEARCH.md) and [resuming work](docs/HANDOFF.md).
