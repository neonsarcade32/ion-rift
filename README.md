# ION RIFT
A first-person neon arcade arena game. Clear malfunctioning energy drones, collect upgrades, and chase a personal record. All assets are procedural; no backend or account is required.

## Controls
WASD or arrow keys: move. Mouse: look. Click/hold: energy pulse. Space: jump. Shift: sprint. R: recharge. 1–3 or Q: select unlocked gadget. Escape: pause. Touch: left joystick, right drag, action buttons.

## Build
```sh
npm ci
npm run dev
npm run build
```
The relative-path production build is in `dist/`, suitable for GitHub Pages. Saves are local to the browser.

## Publish updates
GitHub Pages serves `docs/` on `main`. Run `npm ci` and `npm run build`, replace the generated contents of `docs/` with `dist/`, keep `docs/.nojekyll`, and commit and push. The Pages branch deployment updates automatically. No server, account or API key is required by players.
