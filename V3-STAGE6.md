# V3 Stage 6 — final product acceptance

Verdict: technical release passed; complete product-quality acceptance remains conditional. No critical runtime defect was reproduced in the documented regression suites. This does not establish that the game is sufficiently entertaining for repeated play.

- Play: https://neonsarcade32.github.io/ion-rift/
- Repository: https://github.com/neonsarcade32/ion-rift
- Gameplay release: `2666630915acf72ac700646bfe1fb70a52c7cd63`; Pages run 46342446949 succeeded. The subsequent evidence-only commit 3f47338 also deployed successfully (run 46342853308). Stage 6 fetched HTTP 200 and confirmed unchanged V3 asset names. Mission unit tests passed.

## Implemented and tested

First-person fictional energy gadgets, three robot silhouettes, shield feedback with red edges, direction and exact loss, accessible flash controls, three arena layouts and mission types, upgrades, Quick Shift and Endless Shift, persistent scores and completion records, desktop and touch inputs, settings, synthesized audio, and runtime animation clips. Nine original Blender GLBs have editable source files; the tenth model is a licensed decorative station. Four authored Three.js keyframe clips (idle, warning, response, shutdown) are integrated; they are not Blender skeletal animation tracks.

Stage 5 public regression: all four scripts exited zero. Quick Shift completed all three arenas with 4738 points in 55.8002 simulation seconds; restart, record persistence, legacy saves, damage feedback and no-flash settings, warning state, audio startup and mute, gadget selection, pointer lock, mobile emulation and pause/resume passed. No collected console/network/page errors. Normal visitors do not enable the opt-in QA snapshot. Earlier local Quick Shift completed repeatedly (Stage 3: 4951 points). Independent worker executed the existing Quick Shift and controls/audio tests successfully, but did not conduct a manual playtest or independent test design.

## Stage 6 additional checks

Public `verify-v3-quality.mjs`, adapted to accept ION_URL and enable read-only QA, exited zero. Edge hardware-accelerated, 120-frame samples:

| Viewport | Menu-ready ms | FPS | p95 frame ms |
| --- | ---: | ---: | ---: |
| 1366x768 | 3096 | 60 | 17 |
| 1920x1080 | 1236 | 60 | 17 |
| Emulated mobile 390x664 | 741 | 60 | 17 |

Mobile joystick, aim, jump, action/recharge, pause and layout passed. No collected errors. Timings are sequential short samples, not controlled cold-cache, sustained-session, or physical-device benchmarks.

Visual inspection of the recorded public arena screenshots confirms different prop arrangements, mission indicators and palette accents, but substantial shared architecture and skyline. The recorded damage screenshot clearly shows red edge tint and SHIELD −9 · FRONT. Visual variety is partial, not a pass on the requested quality bar.

## Outstanding acceptance gaps, in priority order

1. Independent manual enjoyment and repeat-session evaluation; no human playtest or subjective entertainment result exists. Improve actual arena structure, landmarks and moment-to-moment variety rather than simply recoloring.
2. Extended Endless cycles, longer sessions, progression/reward balance, and sustained performance. Three-sector Quick Shift is verified; unbounded progression is not.
3. Audible mix, cue clarity and full visual animation transitions. Browser audio initialization and controls are verified, but no human listening or comprehensive animation inspection occurred.
4. Physical-phone and additional browser testing, accessibility labels and crowded mobile HUD. Edge desktop and emulated touch are not physical iOS/Safari verification.
5. Advisory build size: 643 kB minified JS, 172.28 kB gzip; no performance blocker demonstrated by the short tests.

No new gameplay code was changed during Stage 6. The public performance harness and this evidence document are the only new changes. No claim of full quality acceptance is made.
