# Asset production

## Source geometry and movement

The mesh authoring functions create bevelled stone courses, radial sectors, swept profiles, tapered spars, sails and toroidal instrument rims. Static details are batched by court. The keeper has jointed legs, arms, helmet, mantle and trailing fabric. Skitter claws move out of phase. Rays flap their sail membranes, bell wardens compress before a shockwave, and the Regent's nacre chambers open around a luminous heart. Pose changes are driven by simulation state. A local cutaway reveals the keeper and nearby opponents behind removable masonry. The silhouette follows the hidden joints along the remaining solid edges.

## Raster production

Run `python3 scripts/art.py` with NumPy and Pillow to rebuild grain, current noise and engraved plates. The maintained images are committed. For changed world geometry run `npm run art:bake` with Node, a compatible Chromium, Python and Pillow, followed by `npm run build`. The baker renders the project's actual scene in 16 colour and 16 packed 16-bit depth tiles per visibility state. A second pass removes upper arch and column geometry. The stitcher produces the 4096 × 3072 coast, its depth, a sparse transparent colour and depth patch, and a 768 × 576 field that identifies obstructing masonry. The blue depth channel identifies water. The 1920 × 1080 title plate comes from the title camera. Renderer versions can change antialiasing at edges.

The Fine and Standard presets render geometry live. The Performance preset places the colour plate and a water-only glint mask in the browser compositor. Its WebGL pass reprojects the matching depth plate and renders the keeper, enemies, weapons, hazards and interactive effects as live 3D geometry. Auto selects the performance path for detected software drivers. Title art on that path is the in-engine still.

## Music and interaction

Run `python3 scripts/score.py` with NumPy and FFmpeg. A twelve-bar score is rendered as two stereo arrangements and a synchronized battle percussion stem. Layered partials, damped plucks, bowed notes, filtered wind and a separate percussion loop produce the chart room, exploration and battle mix. Web Audio synthesizes transient effects, footsteps and tuned responses. Output uses local Ogg Vorbis. Player input unlocks the audio context. Pausing, focus changes and music transitions are managed by src/audio.ts.

## Verification assets

Run `node --import=tsx scripts/gallery.mjs` after building to regenerate the review shots. The gallery enters real saved states sampled from a legal fixed-step voyage. `node --import=tsx scripts/film.mjs` instead plays continuously using ordinary mouse and key events and captures the actual browser frames and the game’s Web Audio output. FFmpeg aligns the captured stereo mix with the screen timestamps and encodes an H.264/AAC MP4. The gallery and film are repository review materials and are excluded from dist.

## Build and verification tools

The Node lockfile pins esbuild and tsx (MIT), TypeScript and Playwright (Apache 2.0), ESLint and typescript-eslint (MIT). NumPy uses BSD-3-Clause and the image authoring environment uses Pillow 13.0.0 (MIT-CMU). Chromium and FFmpeg run as separate desktop tools. Chromium carries its project and bundled third-party notices. FFmpeg licensing depends on the enabled codecs in the installed binary. The game ships the generated PNG, WebP and Ogg output, its runtime bundle and font binaries. The review movies remain in the repository. [NumPy terms](https://numpy.org/doc/stable/license.html) · [Pillow terms](https://pillow.readthedocs.io/en/stable/about.html#license) · [FFmpeg terms](https://ffmpeg.org/legal.html) · [Chromium notices](https://chromium.googlesource.com/chromium/src/+/main/LICENSE)
