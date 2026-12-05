# ROADMAP.md

Release candidate target: Dec 28. Finished game: Dec 29.

## Milestones
| Dates | Milestone | Status |
|---|---|---|
| Dec 5-8 | Audit: QA the current build, privacy cleanup, docs, move dev to this repo | In progress (first audit done, see QA_REPORT.md) |
| Dec 9-15 | Essential gameplay and features: install/offline basics, setup layout for short screens, accessibility basics, committed test runner | Not started |
| Dec 16-21 | Polish graphics, sound, controls: icons, art consistency, sound mix, speech fallback, animation polish | Not started |
| Dec 22-25 | Testing, balancing, bug fixing: real-device passes, game-length balance, regression runs | Not started |
| Dec 26-28 | Final builds and release candidate (RC target Dec 28) | Not started |
| Dec 29 | Finished game | Not started |

## RELEASE CHECKLIST
Owner TBD on every item. Priority: P0 must ship, P1 should ship, P2 nice to have.

| # | Item | Priority | Owner |
|---|---|---|---|
| 1 | Review and merge `chore/move-dev-here` (birthday privacy change, stale-turn fix, landscape layout) | P0 | TBD |
| 2 | Real-device test on iOS Safari and Android Chrome (audio unlock, speech, safe areas, notch, both orientations): follow DEVICE_TEST_PLAN.md | P0 | Owner (device), AIs record results |
| 3 | ~~Add web app manifest, icon (original), theme-color, favicon for Add to Home Screen~~ DONE (feat/pwa-manifest; real-device install check still needed under #2) | P0 | Claude |
| 4 | ~~Offline guarantee: confirm works with no network after first load; consider a tiny service worker~~ DONE (sw.js, tested offline in headless Chrome; real-device check pending) | P1 | Claude |
| 5 | ~~Setup screen fits short landscape phones without scrolling (Play always visible)~~ DONE (PR #4, tested 568x320 to 844x390) | P1 | ChatGPT + Claude |
| 6 | ~~Allow zoom (remove `user-scalable=no`)~~ DONE in PR #4; accessibility pass (contrast, labels, screen reader basics) still open | P1 | TBD |
| 7 | Speech fallback: visible/auditory cue when no voice is available; quiet-mode toggle | P1 | TBD |
| 8 | ~~Commit headless test runner under `tests/` and run it on every PR~~ DONE (`tests/run.js`, `.github/workflows/test.yml`) | P1 | Claude |
| 9 | Balance pass: game length per level and player count; tune lantern/ghost squares if games run long | P1 | TBD |
| 10 | Playtest with young children and adults; collect notes without recording personal data | P1 | TBD |
| 11 | Birthday theme polish: ghost squares in birthday mode, cake/confetti art, confirm date dialog on real devices | P2 | TBD |
| 12 | Token start position clipping at square 0 in portrait with 3-4 players | P2 | TBD |
| 13 | Final privacy sweep: no personal data in repo, history, or screenshots | P0 | TBD |
| 14 | Release candidate build and tag (Dec 28); final tag Dec 29; owner approves any public announcement | P0 | TBD |
