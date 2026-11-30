# V3 Stage 3 acceptance notes

## Verified
- Existing Stage 2 failure/retry suite exited 0: settings, mouse look, sprint, shield loss, failure and restart; zero errors.
- Updated Quick Shift browser suite exited 0: all three sectors, 4951 points, 59.726 seconds of simulation time, restart, separate Endless record, persisted Quick Shift time and completion count, mobile start; zero errors.
- Hardware-accelerated Edge compatibility suite exited 0. 120-frame samples: 1366x768 60 FPS / p95 17 ms, 1920x1080 60 FPS / p95 17 ms, emulated mobile 390x664 60 FPS / p95 17 ms. Menu-ready timings 1157/599/362 ms respectively (local, sequential; not cold-cache controlled). Touch movement, look, jump, recharge and pause passed. Zero errors.
- Build and encounter unit tests exited 0.

## Changes
Separate replay records, preserve legacy records, record best completed Quick Shift time, show sector time, rotate arena order after each six-sector Endless cycle, return menu to the Cargo scene.

## Unresolved
No human enjoyment rating, no physical phone or sustained GPU benchmark. Later Endless cycles were not played through in this checkpoint; rotation is implemented but not end-to-end verified. No new optimization was justified by the short hardware samples, which do not exclude later bottlenecks. Arenas still share structural assets; independent hands-on review and audible sound evaluation remain pending. Current V3 changes are local.
