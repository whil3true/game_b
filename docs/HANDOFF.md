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

The region includes four courts with both outer routes, two cisterns, six etchings, a complete Regent fight and both endings. The latest visual pass rebuilt the Crown's footprint, sluices, shell articulation, threat paint and hit flashes. The gallery includes matching live and baked views. The gameplay and visual evidence for this pass is being verified. The development log gives the last accepted measurement and remaining work.

After changing static architecture, rebuild the colour and depth plates with `npm run art:bake` and then rebuild dist. See [asset production](ASSET_PIPELINE.md) for texture and score generation. The gallery and film use legal saves or ordinary input. The original targets remain in the gallery for comparison.

The Pages workflow publishes verified dev builds. A pull request builds and tests without deploying. The repository has an Actions Pages source and an environment branch policy for dev. The release artifact also contains a static ZIP.
