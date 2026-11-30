# ION RIFT
A stylized first-person orbital research arcade game. V7 includes a three-sector restoration campaign with four variants, six expedition time trials, upper-deck terminals, an exploration-only map, restored facility effects, sector ambience, research credits and cosmetic beacon appearances. Quick Shift and Endless Shift remain available. Six new original Blender landmarks and architectural modules augment the retained V2 assets. Records and settings are saved in the browser. No backend or account is required.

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
See `ART-DIRECTION.md` for the earlier asset sources. `tools/create-v6-environments.py` and `tools/create-v7-architecture.py` regenerate the six new original GLBs in Blender 5.3 headless; the editable `.blend` sources are retained. Run `node --test` for unit checks. With production preview on port 4176, the new browser suites are `node verify-v7-restoration.mjs`, `node verify-v7-height-campaign.mjs`, and `node verify-v7-expeditions.mjs`. The first tests ground variants, the second upper-deck variants, and the third all six exploration circuits. `verify-v4-ui.mjs`, `verify-v5-elevation.mjs`, and the adapted regular Pages smoke test cover previous UI and control paths. Set `ION_URL` for the production URL. Diagnostics are opt-in and read-only; normal visitors do not enable them. Older V5/V6 campaign scripts are historical, superseded by the V7 suites. See `V7-ACCEPTANCE.md` for evidence and limitations.

## Publish updates
GitHub Pages serves `docs/` on `main`. Run `npm ci` and `npm run build`, replace the generated contents of `docs/` with `dist/`, keep `docs/.nojekyll`, and commit and push. The Pages branch deployment updates automatically. No server, account or API key is required by players.
