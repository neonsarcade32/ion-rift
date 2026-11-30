# ION RIFT
A stylized first-person orbital research arcade game. V8 builds on the three-sector restoration campaign with four variants, six expedition time trials, upper-deck terminals, an exploration-only map, sector ambience, research credits and cosmetic beacon appearances. It adds optional field observations and interpretation, separately recorded distinctions, restoration machinery states, and six original Blender landmarks and foreground instruments. Quick Shift and Endless Shift remain available. Records and settings are saved in the browser. No backend or account is required.

## Controls
WASD or arrow keys: move. Mouse: look. Click/hold: energy pulse. Space: jump. Shift: sprint. R: recharge. 1–3 or Q: select unlocked gadget. Escape: pause. Touch: left joystick, right drag, action buttons.

## Build
```sh
npm ci
npm run dev
npm run build
```
The relative-path production build is in `dist/`, suitable for GitHub Pages. Saves are local to the browser.

## Art and verification
See `ART-DIRECTION.md` for asset provenance. `tools/create-v6-environments.py`, `tools/create-v7-architecture.py`, `tools/create-v8-landmarks.py`, and `tools/create-v8-foreground.py` regenerate original GLBs with Blender 5.3 in background mode; editable `.blend` sources are retained. Run `node --test` for unit checks. With production preview on port 4176, run `verify-v8-height-campaign.mjs` with `ION_VARIANTS=0,1,2,3` to exercise all restoration variants, `verify-v8-expeditions.mjs` for six circuits, `verify-v8-analysis.mjs` for field interpretation, and `verify-v8-ecc-states.mjs` for rendered loading, error recovery, keyboard settings and mobile layouts. Set `ION_URL` for the production URL. Diagnostics are opt-in and read-only; normal visitors do not enable them. Earlier campaign scripts are historical. See `V8-ECC-RESULTS.md` and `V8-ECC-EVIDENCE.json` for measured evidence and limitations.

## Publish updates
GitHub Pages serves `docs/` on `main`. Run `npm ci` and `npm run build`, replace the generated contents of `docs/` with `dist/`, keep `docs/.nojekyll`, and commit and push. The Pages branch deployment updates automatically. No server, account or API key is required by players.
