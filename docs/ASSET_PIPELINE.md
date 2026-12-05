# Asset production

## Source geometry and movement

The mesh authoring functions create bevelled stone courses, radial sectors, swept profiles, tapered spars, sails and toroidal instrument rims. Static details are batched by court. The keeper has jointed legs, arms, helmet, mantle and trailing fabric. Skitter claws move out of phase. Rays flap their sail membranes, bell wardens compress before a shockwave, and the Regent's nacre chambers open around a luminous heart. Pose changes are driven by simulation state. A depth-tested keeper silhouette keeps the player readable behind tall objects.

## Raster production

Run `python3 scripts/art.py` with NumPy and Pillow to rebuild grain, current noise and engraved plates. The maintained images are committed. For changed world geometry run `npm run art:bake` with Node, a compatible Chromium, Python and Pillow, followed by `npm run build`. The baker renders the project's actual scene in 16 colour tiles and 16 16-bit depth tiles, then stitches a 4096 × 3072 WebP and a lossless depth PNG. The blue depth channel identifies water. The 1920 × 1080 title plate comes from the title camera. Renderer versions can change antialiasing at edges.

The Fine and Standard presets render geometry live. The Performance preset places the colour plate and a water-only glint mask in the browser compositor. Its WebGL pass reprojects the matching depth plate and renders the keeper, enemies, weapons, hazards and interactive effects as live 3D geometry. Auto selects the performance path for detected software drivers. Title art on that path is the in-engine still.

## Music and interaction

Run `python3 scripts/score.py` with NumPy and FFmpeg. A twelve-bar score is rendered as two stereo arrangements. Layered partials, damped plucks, bowed notes, filtered wind and a separate percussion loop produce the chart room, exploration and battle mix. Web Audio synthesizes transient effects, footsteps and tuned responses. Output uses local Ogg Vorbis. Player input unlocks the audio context. Pausing, focus changes and music transitions are managed by src/audio.ts.

## Verification assets

Run `node --import=tsx scripts/gallery.mjs` after building to regenerate the review shots. The gallery enters real saved states sampled from a legal fixed-step voyage. `node --import=tsx scripts/film.mjs` instead plays continuously using ordinary mouse and key events and captures the actual browser frames and the game’s Web Audio output. FFmpeg aligns the captured stereo mix with the screen timestamps and encodes an H.264/AAC MP4. The gallery and film are repository review materials and are excluded from dist.
