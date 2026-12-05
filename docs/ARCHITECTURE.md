# Architecture

The browser loads static HTML, a locally bundled Three.js WebGL 2 renderer, fonts and owned raster assets. TypeScript simulation advances at 60 fixed steps per simulated second. The renderer projects the mouse ray onto the local walk surface. Ground, blockers, bridges and gate state have one spatial definition for rendering and movement. Deterministic encounter generation runs separately from visual randomness.

The interface owns menus and pause state. A versioned local save stores the seed and complete simulation between sessions. Audio runs behind a user gesture. Release tools build and inspect the same distribution that Pages receives.
