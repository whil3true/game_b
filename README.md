# Tideglass Canticle

A sounding keeper crosses the exposed reefs of a tidal observatory. Cast a brass spindle through a shell, step across its bearing, then draw the gold thread back through the formation. The Archive and Orchard can be tuned in either order. Their bells open the Meridian Crown.

[Desktop play address](https://whil3true.github.io/game_b/) · [Full voyage](docs/media/voyage.mp4) · [Fighting under the Crown arch](docs/media/arch-combat.mp4) · [Release report](docs/RELEASE.md)

GitHub Pages publishes successful builds of `dev`. The release candidate for the first region is under review in [draft PR 1](https://github.com/whil3true/game_b/pull/1). The owner controls integration.

![The Nacre Regent opens its shell over the Crown spillway](docs/media/open-core.jpg)

[Sounding Quay](docs/media/quay.jpg) · [Salt Archive](docs/media/archive.jpg) · [Glass Orchard](docs/media/orchard.jpg) · [Gold return](docs/media/gold-return.jpg)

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

A gold return breaks closed armour. A straight marked return against a sealed shell can send a bolt back. The game supports English and Russian. Language, audio, graphics, and camera movement are configurable in Settings. The game saves locally during a voyage and when paused. After victory or defeat, retry the same chart or start a fresh voyage.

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

`npm run smoke` exercises the production application in Chromium. `npm run benchmark` records at least 60 seconds of active gameplay at a 1920 × 1080 viewport. Use a separate run with `BENCH_SECONDS=180` for repeated voyages. Set `HEADED=1` for a visible browser on a physical desktop. Both checks use an installed Playwright Chromium or system Chromium. Set `CHROMIUM_PATH` to select an installed Chrome or Edge executable. CI installs Playwright Chromium. `npm run zip` packages the verified contents of dist.

For a benchmark on the deployed site, open the [seeded measurement route](https://whil3true.github.io/game_b/?benchmark=1&seed=1729). Play for 60 active seconds, continuing across voyages if needed. The button then downloads the timing report to your device.

Production notes cover [game design](docs/GAME_DESIGN.md), [art direction](docs/ART_DIRECTION.md), [asset production](docs/ASSET_PIPELINE.md), [architecture](docs/ARCHITECTURE.md), [reference research](docs/RESEARCH.md) and [resuming work](docs/HANDOFF.md).
