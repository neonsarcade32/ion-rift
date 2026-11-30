# V4 acceptance and release evidence

## Implementation

Four workers contributed: worker-7 core mission/replay logic and migration; worker-8 arena geometry, scenery and responsive CSS; worker-9 regression tests and independent storage/accessibility browser checks; worker-10 independent source and unit review. Coordinator integrated main.js, facility-art.js, index.html, save-profile.js, migration tests, final accessibility and failure-recovery fixes, and release preparation. See V4-STAGE1.md for file ownership.

V4 retains the original stylized orbital research arcade, Quick Shift, Endless Shift, prior Blender models, animation, audio, browser-only saves and desktop/mobile controls. It adds differentiated arena landmarks and layouts, later ordered cell recovery and uninterrupted relay alignment, six research milestones, safe legacy-save migration, accessible control labels, progress semantics, focus containment and asset-reload recovery. Existing records and settings are retained; legacy attempted wave numbers are not treated as completed expeditions.

## Local acceptance

- `node --test`: 13 passed, 0 failed; includes layout geometry, conservative ground reachability, objective variants and persistence, legacy and malformed saves.
- `verify-v3-quick.mjs` on integrated production preview: three sectors complete, score 4739, simulation time 40.3804 seconds, restart and saved record checks; no collected errors. This run predates final focus/reload fixes.
- `verify-v3-quality.mjs`: 59 FPS at 1366x768 and 1920x1080; 60 FPS at emulated mobile 390x664; p95 17 ms; short samples, not sustained or physical-phone measurements. Touch navigation and pause passed.
- `verify-public.mjs` on local production preview: initial load, ten models, audio start, controls, damage feedback, pause/resume, game over/restart and emulated portrait/landscape passed; no collected errors.
- Final rebuilt preview: `verify-v4-ui.mjs`, `verify-v4-storage-access.mjs`, `verify-v4-repair.mjs` passed. Includes seeded malformed-save recovery, inert markup, legacy milestone migration persisted after settings input and reload, labeled 44px mobile controls, keyboard Space pause, inert underlying HUD, tab wrap, accessible mission text and simulated model-load failure followed by successful retry.
- Independent reviewer found save robustness, layout and accessibility issues; integration corrected them. Independent source/unit review is not manual gameplay. A separate worker executed the six storage/accessibility browser scenarios successfully before the final targeted repair checks.
- `npm run build`: passed; repeated build output hashes identical across 14 files, dist/docs matching. Vite 6.4.1 emitted a 650.74 kB minified JS (174.97 kB gzip) chunk-size advisory; not a build failure. Relative base and model paths, `.nojekyll` and retained station license checked.

## Release and verification

Authorized destination: https://neonsarcade32.github.io/ion-rift/ (neonsarcade32/ion-rift, main /docs). Gameplay release `e49f3d28b62ff528147545274a761cfdb7b393a7` pushed successfully. Pages run https://github.com/neonsarcade32/ion-rift/actions/runs/46346612498 completed successfully. Live HTTP 200 served `index-BMXoUQix.js` and `index-Bnoua6MV.css`.

All seven browser scripts below executed separately from local testing, with `ION_URL=https://neonsarcade32.github.io/ion-rift/`, and exited 0:

- `verify-public.mjs`: ten models, desktop load, pointer lock, gadget activation/recharge, audio start, pause, damage, restart, mobile portrait/landscape; no collected errors.
- `verify-v4-repair.mjs`: keyboard pause, inert HUD, focus cycle, mission text and simulated asset failure followed by successful reload.
- `verify-v4-storage-access.mjs`: six scenarios, malformed JSON/fields, inert markup, legacy milestone migration/persistence, keyboard navigation and both mobile orientations.
- `verify-v3-quick.mjs`: all three arenas and missions, score 4888, best time 39.1253 simulation seconds, restart, returning-player persistence and mobile start; no collected errors.
- `verify-v4-ui.mjs`: legacy save, modes, settings accessibility, audio scheduling/mute, reload and mobile navigation.
- `verify-v3-quality.mjs`: short Edge samples at 1366x768, 1920x1080 and emulated mobile 390x664 all measured 60 FPS, p95 17 ms; menu-ready loading 1098/625/421 ms respectively. Touch movement, aim, jump, action/recharge and pause passed; no collected errors. Not a controlled cold-cache or sustained test.
- `verify-v3-feedback.mjs`: warning animation, reduced-motion damage indication (shield 91, SHIELD −9 · LEFT), no-flash accessibility, mobile Quick Shift and controls; no collected errors.

GitHub Pages reported a Node.js 20 deprecation advisory for its generated upload-artifact action; build and deployment still succeeded. Technical release accepted within tested scope; full product-quality acceptance remains conditional on the limits below.

## Outstanding limits

Later Endless sectors have unit coverage and source integration checks, but no confirmed complete later-sector browser session. Extended session stability, physical phones/Safari, actual assistive technology use, human listening, full animation visual review and independent manual enjoyment assessment remain unverified. Visual differentiation improved, but common architecture remains. No claim of subjective quality acceptance. Prioritize later objective runtime verification and independent human playtesting, then polish based on observations. No critical defect reproduced in the verified local scope.
