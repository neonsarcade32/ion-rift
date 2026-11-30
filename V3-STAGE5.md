# V3 Stage 5 — public release verification

Game release: `2666630915acf72ac700646bfe1fb70a52c7cd63` (main, docs).
Pages workflow: https://github.com/neonsarcade32/ion-rift/actions/runs/46342446949 (success).
Live URL: https://neonsarcade32.github.io/ion-rift/.

Clean npm installation and two reproducible builds passed. The docs and dist HTML and bundled assets matched SHA-256 hashes. The staged source whitespace check passed; generated Three.js shader whitespace was retained to preserve the reproducible build. Vite uses relative base `./`. The station asset license is included alongside the model. The 643 kB JS chunk exceeds Vite's advisory 500 kB threshold.

The live HTML served V3's `index-B5VZmGU1.js` and `index-plJkQfH6.css`. Four Edge/Playwright regressions ran against the actual public URL with `ION_URL` set:

| Script | Exit | Observations |
| --- | --- | --- |
| verify-public.mjs | 0 | HTTP 200, ten GLB requests, normal production diagnostics absent, pointer lock, gadget use, recharge, audio initiation, pause/resume, damage feedback, game over/restart, mobile portrait and landscape; no collected errors. |
| verify-v3-quick.mjs | 0 | Completed Cargo Exchange, Hydroponics Gallery and Starlight Observatory; score 4738; 55.8002 simulation seconds; restart, persisted completion and best time, separate Endless record, mobile start; no collected errors. |
| verify-v3-feedback.mjs | 0 | Warning animation state, reduced-motion damage feedback (shield 91, SHIELD −9 · FRONT, red opacity 0.32, direction opacity 1), no-flash accessibility, mobile Quick Shift and controls; no collected errors. |
| verify-v3-controls-audio.mjs | 0 | Legacy save, audio start, desktop movement/look, gadget switching, mute with music enabled, settings reload, mobile movement/look/jump/pause; no collected errors. |

The QA snapshot is opt-in via an isolated browser init script; the normal production smoke test confirms it is absent by default. The controls/audio test was adapted to accept the public URL and explicitly enable QA, without altering gameplay files.

Limitations: automated browser inputs and assertions are not manual playtesting. Mobile was emulated, audio was instrumented rather than heard, and not all animation transitions were visually inspected. All three Quick Shift missions are verified on the public build; later Endless cycles and sustained performance are not. Arena architecture remains partly shared, and enjoyment/replay quality remains unproven. Stage 4's independent reviewer executed existing tests rather than a separate manual playtest. These limits prevent unconditional final product acceptance.
