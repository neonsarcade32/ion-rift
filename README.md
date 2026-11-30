# ION RIFT
A stylized first-person orbital research arcade game. Restore the station through calibration, power-cell recovery and relay missions. V4 adds distinct facility layouts and landmarks, ordered recovery and uninterrupted relay alignment, research milestones, accessible controls and validated legacy save migration. Original Blender-authored GLB props and robots, runtime keyframe animation, synthesized audio, and the licensed decorative station model are retained. Quick Shift is a three-sector session; Endless Shift continues with rotating missions. Records are saved in the browser. No backend or account is required.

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
See `ART-DIRECTION.md` for asset sources and the Blender regeneration command. Run `node --test` for unit checks. With the production preview on port 4176, run `node verify-v4-ui.mjs`, `node verify-v4-storage-access.mjs`, `node verify-v4-repair.mjs`, and the existing `verify-v3-quick.mjs`, `verify-v3-feedback.mjs`, `verify-v3-controls-audio.mjs` and `verify-v3-quality.mjs` browser scripts. `node verify-public.mjs` checks the regular Pages build. Set `ION_URL` to the Pages URL to run the browser checks on the deployed build. Tests that require diagnostics explicitly opt into the read-only QA snapshot in their isolated browser session. Normal page visits do not enable it. See `V4-STAGE1.md` and `V4-ACCEPTANCE.md` for implementation evidence and limits.

## Publish updates
GitHub Pages serves `docs/` on `main`. Run `npm ci` and `npm run build`, replace the generated contents of `docs/` with `dist/`, keep `docs/.nojekyll`, and commit and push. The Pages branch deployment updates automatically. No server, account or API key is required by players.
