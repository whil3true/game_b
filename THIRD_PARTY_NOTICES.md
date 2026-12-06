# Shipped component and asset register

| Component and source | Version and use | License carried in the distribution |
|---|---|---|
| [Three.js](https://github.com/mrdoob/three.js/tree/r180) | 0.180.0. WebGL renderer and scene mathematics bundled into game.js. | [MIT notice](licenses/three.txt) |
| [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant) | Fontsource package 5.3.0. Unmodified Latin and Cyrillic WOFF2, weight 600, upright. | [SIL OFL 1.1](licenses/cormorant-garamond.txt) |
| [IBM Plex Mono](https://github.com/IBM/plex) | Fontsource package 5.3.0. Unmodified Latin and Cyrillic WOFF2, weight 400, upright. | [SIL OFL 1.1](licenses/ibm-plex-mono.txt) |

The release verifier checks the esbuild input graph for bundled third-party code and scans the final output for forbidden formats. The font packages supply binary resources. Development tools and their transitive packages are absent from the bundled JavaScript. No development executable is included in the static distribution.

| Original material | Reproducible source |
|---|---|
| Character and shell geometry, pose animation | src/actors.ts and src/mesh.ts |
| Courts, bridges, foliage, tide tables, bower, instruments, boat | src/architecture.ts and src/landmarks.ts |
| Sea, sky, light response, thread, marks, hazard paint and effects | src/render.ts, src/danger.ts and src/effects.ts |
| Mineral grain, flow noise and engraved icons | scripts/art.py |
| Isometric coast, depth, cutaway patches and title view | Browser render from the project geometry via scripts/bake.mjs |
| Music and ambience | scripts/score.py |
| Interactive sounds | src/audio.ts |
| Game interface, text and type layout | src/ui.ts, src/locale.ts and public/style.css |

NumPy, Pillow, Chromium, Playwright, TypeScript, esbuild and FFmpeg are production or verification tools. No commercial reference imagery, code, characters or recordings are distributed. The owner has not designated an open-source license for the original game.
