# ION RIFT
A stylized first-person orbital research arcade game. Restore the station through calibration, power-cell recovery and relay missions. The V2 facility uses original Blender-authored GLB props and robots, procedural textures and a licensed decorative station model. No backend or account is required.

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
See `ART-DIRECTION.md` for the asset sources, Blender regeneration command and upstream references. Run `node tests/encounters.test.js` for mission logic checks. With the dev server on port 4176, run `node verify-quality.mjs` for desktop/mobile compatibility and `node verify-v2.mjs` for mission progression. With `npm run preview -- --port 4177`, run `node verify-production.mjs` for the production browser checks. Run `node verify-public.mjs` to verify the Pages release.

## Publish updates
GitHub Pages serves `docs/` on `main`. Run `npm ci` and `npm run build`, replace the generated contents of `docs/` with `dist/`, keep `docs/.nojekyll`, and commit and push. The Pages branch deployment updates automatically. No server, account or API key is required by players.
