# V8 ECC development contract

Baseline: public V7 gameplay release `fac9266`, evidence commit `7521c64`. The prior release passed technical checks but the reviewer reported sparse open floors, and human enjoyment and professional art quality were not established. Keep V7 public while this candidate is evaluated.

## Product direction

An orbital field expedition, not a generic dashboard. The player should recognize the sector from its silhouette, infrastructure and research activity before reading the HUD. Primary action: explore, locate research stations, and complete a sector's work. Secondary optional field commissioning should occur in the scene, not in another menu. Preserve the existing restoration/expedition modes, compatible saves, lift/deck geometry, reduced motion, and low-quality mode. No new combat behavior.

## Evidence contract

- Compare baseline and candidate at 1280x720 desktop and 390x664 emulated phone; also inspect 844x390 landscape. Capture actual rendered views in all three sectors, not asset previews only.
- Freeze the independent baseline evaluator's four qualitative criteria before candidate review: sector identity (recognizable silhouette and purpose), depth/detail (focal landmark, composition and materials), navigation/readability (legible objectives and controls), feedback (visible response and orientation). Score each 0–4: 0 absent/broken, 1 poor, 2 functional, 3 polished, 4 exceptional. Three sectors, maximum 48. V7 baseline: cargo 2/2/3/2, garden 3/2/3/2, observatory 3/3/3/2, total 30/48. Keep observations alongside scores; scores are agent judgments, not human enjoyment or professional certification.
- Verify that optional field tasks are reachable through normal inputs, height-aware, reversible by restarting, do not block old terminal progression, and that first-clear evidence survives reload. Existing puzzle, exploration, save and control regressions remain hard constraints.
- Inspect loading, failure/retry, success and returning-player states. No authentication, external account or payment states are part of this game. Unknown accessibility and physical-device results remain untested rather than passed.
- Compare short frame pacing with V7 using the same browser and viewport; record sample counts, p95, assets, errors and limitations. No costly services, native ECC hook installation, or changes to the ECC checkout.

## Workflow references

Local ECC `frontend-design-direction`, `browser-qa`, `benchmark-optimization-loop`, `verification-loop`, and `blender-motion-state-inspection` were inspected. The applicable steps are implemented using existing Chat on Steroids workers, Blender, Playwright, and Node; this is not a claim that native Claude Code hooks are running. Keep one integration coordinator and one reviewer who did not implement the candidate systems. Record incomplete evidence and reject visual regressions before deployment.
