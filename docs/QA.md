# Verification record

Baseline inspected. No playable build or assets existed at the start. Record the browser, graphics driver, frame sizes and input method with each verification pass.

## First visual review

The initial gameplay and portrait frames are recorded under docs/media/target-*.jpg. The keeper's cap and the rust shell separate by silhouette. The first low camera exposed a sparse skyline, identical pillar caps and too many equally strong concentric foam bands. Compared with the layered architecture in Death's Door and the pools of colour in TUNIC, the quay lacked evidence of its former function. The next revision added a copper-roofed chart house, working dock, moored sail and seed heads. Foam breaks according to raster wave noise.

## Gameplay review

A separate desktop playthrough using ordinary controls reached Salt Archive via the western bridge. Its player learned casting and recall, tuned the Quay, chose Pearl suture, read the chart and lost to a skitter at 0:52. The first pair could overlap the keeper and inflict damage while the player was reading. Sideways movement was explained too late for a new player. The first pair now waits for the first active input; the second crab delays its approach. Separation and the introductory gold-thread cue were revised. This was an autonomous subjective playtest.

The deterministic player could previously stand still during combat and win 30/30 sampled charts. Bell and Regent armour now respond to lateral returns or an opening after an attack. A crossed cast turns gold and breaks the shell. At half strength the Regent calls a ray and a skitter. A subsequent real-input Chromium recording on seed 1729 visited Quay, Orchard, Archive and Crown, made 24 casts and 12 cross-bearing returns and won at 45/90 vitality. Film timings and later measurements are recorded separately.

## Second visual review

A separate image-only review judged composition and depth to meet the intended direction, citing the bell arch, boat, distant islands and exposed cliff. Materials, silhouettes, action clarity and UI needed improvement. In the Crown frame the boss concealed the keeper, the open core lacked a distinct form, and the gold line crossed gold floor spokes. These findings prompted a depth-tested keeper silhouette, articulated pearlescent shell halves and an exposed heart, a dark keyline on the cord, four segmented mark brackets and larger active-control labels. The Archive acquired etched tide tables; the Crown acquired an organ and a slate mechanical inlay. New screenshots are made with the same legal simulation seed.

## Crown and onboarding acceptance passes

An image and motion review sampled the original voyage through the last encounter. The slate floor, title and maritime palette read at gameplay size. Closed and open shell frames looked alike, and the incoming strip could be confused with the string over a floor spoke. The Regent was rebuilt as two hinged, ribbed valves around a raised pearl. Coral-edged chevrons now mark incoming lanes while the thread stays mint or gold. The Crown acquired a wider, square-shouldered spillway, working sluices and a different silhouette from the Quay.

The next review could distinguish the domed shell from the open valves at fit-to-screen size. It also found that the final fight could continue under two arches for several seconds. The cyan outline preserved position while hiding the keeper’s facing and the strike itself. The revised court now opens the obstructing portion of an arch around a combatant, preserving the plinth and the visible costume. A repeatable walk from the first Crown encounter reaches the middle arch with the guardian active. The gallery exercises it in both graphics paths. [Performance view](media/arch-combat.jpg) · [Fine view](media/arch-combat-fine.jpg)

A second fresh-player review used the chart and normal mouse and keyboard on seed 1729. The Archive route lasted 0:54 and ended at a bell warden with four shells silenced. The Orchard route lasted 0:36 and ended at a sail ray with two. Both earned two resonant returns. The reviewer understood the two branches and chose Pearl suture in response to lost vitality. They could not tell which individual recalls had succeeded. The Quay now keeps the lateral-return hint through the first gold hit, including after an ordinary marked return. A short localized label appears at the struck shell, and different notes distinguish straight, gold and reflected returns. The smoke suite checks the Russian acknowledgement on a real return. These were assisted new-player sessions. Human preferences and long-term retention remain unmeasured.

The arch retest inspected both source-size stills and the 1280 × 800 motion capture. Through the 4.5–7 second section, the keeper’s helmet and mantle remain visible, the keeper turns towards the closed shell, and the threat ring crosses the player before the pearl becomes exposed. The brass instrument can briefly overlap the line while both endpoints stay visible. The reviewer found the reported arch issue resolved on this route. Three separate frames now show the mint anchored string, the angled gold string, and the landed return. [Arch sequence](media/arch-combat.mp4) · [Gold contact](media/gold-return.jpg)

## Release measurements

At playable commit `33ae18e`, two Linux production builds produced the same ZIP, containing 37 files and 4,648,485 uncompressed bytes. GitHub Actions exercised Chromium 143.0.7499.4 on Ubuntu 24.04, Chrome 158.0.8127.89 and Edge 158.0.4370.45 on Windows Server 2025. All twelve browser scenarios passed in each. The independent local capture and measurements used Chromium 156.0.8078.79 on Debian with ANGLE SwiftShader. [Hosted run](https://github.com/whil3true/game_b/actions/runs/47609202356) · [Release measurements and raw data](RELEASE.md)

Two isolated tests at a 1920 × 1080 viewport completed 60.05 and 180.01 seconds of active gameplay. The longer run reached four victories and all four courts. Its 5,942 measured frame intervals and the one-minute sample's 1,920 intervals reconcile to the recorded durations. Both benchmark runs also downloaded the in-browser report. Physical Windows gaming hardware and unassisted human play sessions are the remaining acceptance checks.
