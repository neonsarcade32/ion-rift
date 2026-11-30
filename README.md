# ION RIFT
A stylized first-person orbital research arcade game. Restore the station through calibration, power-cell recovery and relay missions. V3 includes three facility layouts, original Blender-authored GLB props and robots, runtime keyframe animation, synthesized audio, and a licensed decorative station model. Quick Shift is a three-sector session; Endless Shift continues with rotating missions. Records are saved in the browser. No backend or account is required.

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
See `ART-DIRECTION.md` for asset sources and the Blender regeneration command. Run `node tests/encounters.test.js` for mission logic. With the dev server on port 4176, the V3 browser checks are `node verify-v3-quick.mjs`, `node verify-v3-feedback.mjs`, `node verify-v3-controls-audio.mjs` and `node verify-v3-quality.mjs`. `node verify-public.mjs` checks the regular Pages build. Set `ION_URL` to the Pages URL to run the Quick Shift and feedback regression scripts on the deployed build; those scripts explicitly opt into the read-only QA snapshot in their isolated browser session. Normal page visits do not enable it. See `V3-STAGE3.md` and `V3-STAGE4.md` for measured results and limitations.

## Publish updates
GitHub Pages serves `docs/` on `main`. Run `npm ci` and `npm run build`, replace the generated contents of `docs/` with `dist/`, keep `docs/.nojekyll`, and commit and push. The Pages branch deployment updates automatically. No server, account or API key is required by players.
