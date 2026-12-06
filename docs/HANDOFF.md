# Resume development

The game lives on `feature/initial-game-development` in [draft PR 1](https://github.com/whil3true/game_b/pull/1) into `dev`. The owner controls integration. Read [PROGRESS](PROGRESS.md) and [QA](QA.md), then compare the branch and pull request heads.

```sh
git status --short --branch
git ls-remote origin refs/heads/dev refs/heads/feature/initial-game-development
gh pr view 1 --repo whil3true/game_b --json isDraft,baseRefName,headRefOid
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run verify:dist
npm run smoke
```

Use Node 22.18 or newer. The game runs under `/game_b/`. Playwright uses its installed Chromium or a system Chromium. Set `CHROMIUM_PATH` to select an installed Chrome or Edge. On Linux, `npx playwright install --with-deps chromium` installs the CI browser.

The current first-region candidate is `0.1.0-rc.1`. Its complete route, language support, upgrade draft, endings and saved games are detailed in the [owner report](RELEASE.md). The latest visual pass opens upper masonry around obstructed combatants, preserves the support sockets and marks a successful return at the target. [QA](QA.md) records the sequence that exposed the problem and its retest.

For timing, run `npm run benchmark` on a quiet machine. Set `BENCH_SECONDS=180` and `BENCH_OUTPUT_DIR=artifacts/soak` for repeated voyages. The [saved one-minute run](qa/benchmark.json) and [three-minute run](qa/soak.json) identify browser, driver and drawing buffer. A physical gaming GPU and unassisted human playtests remain part of field acceptance.

After changing static architecture, rebuild the colour and depth plates with `npm run art:bake` and then rebuild dist. See [asset production](ASSET_PIPELINE.md) for texture and score generation. The gallery and film use legal saves or ordinary input. The original targets remain in the gallery for comparison.

The Pages workflow publishes verified dev builds. A pull request builds and tests without deploying. The repository has an Actions Pages source and an environment branch policy for dev. The release artifact also contains a static ZIP.
