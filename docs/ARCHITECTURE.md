# Runtime architecture

The browser loads static HTML, a locally bundled Three.js WebGL 2 renderer, fonts, raster art and audio. Relative URLs work under `/game_b/`. A voyage performs no network writes.

## Simulation and saved games

The simulation advances at 60 fixed steps per simulated second. Each step consumes immediate input and emits events for damage, geometry, sound and the interface. One spatial definition covers the walkable courts, sloped bridges, solid supports and gate conditions. The mouse intersects the deck plane at the keeper’s elevation. Keyboard movement follows the projected camera axes. The seed determines encounter placement, the variable patrol slot and upgrade choices. Visual noise has separate seeds.

The ledger persists the full active simulation, including a spindle in motion, marked enemies, projectile delays, wave fronts, a locked boss target and pending etching choices. It validates stored data and carries forward the original v1 save shape. Victory and defeat consume the active save. Preferences and the best successful voyage time remain in a separate record. Switching away from an active tab pauses and saves the voyage and suspends the audio context.

## Scene and combat presentation

A perspective camera overlooks the title. Gameplay uses a tracking orthographic camera. Fine and Standard draw the courts as meshes. Performance uses native-resolution raster scenery with a WebGL depth pass, dynamic meshes, live water highlights and the full-size HTML interface. Auto selects the appropriate path for the detected renderer. The software path adapts the foreground resolution independently of the background and interface.

A small depth field locates removable masonry in front of the keeper or a nearby opponent. A feathered opening reveals the underlying socket, paving and combatants. On the live path the arch shader cuts the geometry. On the raster path a second colour and depth patch reveals the same underlying view. The camera, plates, pointer projection and cutaway share the same transform. A depth-tested keeper silhouette covers the edges of solid objects outside the removable set.

Hazard chevrons, expanding wave rims and the spindle have different shapes. Marked returns, reflected bolts and cross-bearing hits have distinct local labels and sounds. Particle shards and rings use instancing. The sound bus combines the interactive synthesis and three local Ogg tracks. The verification recorder taps that bus after a user gesture.

## Inspection

`?diagnostics=1` exposes read-only game and render measurements for the browser checks. `?benchmark=1&seed=1729` adds a local report download after 60 seconds of active play. No measurements leave the browser. The Node runner uses the ordinary game controls to follow a fixed chart. Both tools record active frame intervals. Optional GPU queries measure selected WebGL submissions where the driver supports timer queries.
