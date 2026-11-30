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

Authorized destination: https://neonsarcade32.github.io/ion-rift/ (neonsarcade32/ion-rift, main /docs). Release and live-test evidence will be recorded after the actual deployment and browser checks, not inferred from this local checkpoint.

## Outstanding limits

Later Endless sectors have unit coverage and source integration checks, but no confirmed complete later-sector browser session. Extended session stability, physical phones/Safari, actual assistive technology use, human listening, full animation visual review and independent manual enjoyment assessment remain unverified. Visual differentiation improved, but common architecture remains. No claim of subjective quality acceptance. Prioritize later objective runtime verification and independent human playtesting, then polish based on observations. No critical defect reproduced in the verified local scope.
