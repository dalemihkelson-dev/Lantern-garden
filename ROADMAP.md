# ROADMAP.md

Release candidate target: Dec 28. Finished game: Dec 29.

The gameplay expansion in #57 is an opt-in prototype on its own branch. It is not part of the Dec 28 RC. #52 is the only release test branch; #55 joins that branch after review.

## Milestones
| Dates | Milestone | Status |
|---|---|---|
| Dec 5-8 | Audit: QA the current build, privacy cleanup, docs, move dev to this repo | Done (QA_REPORT.md, privacy audit #15) |
| Dec 9-15 | Essential gameplay and features: install/offline basics, setup layout for short screens, accessibility basics, committed test runner | Done early (Dec 5): PWA + offline, short-landscape layout, accessibility slices, tests in CI, restart isolation, first-player rotation |
| Dec 16-21 | Polish graphics, sound, controls: icons, art consistency, sound mix, speech fallback, animation polish | Started: character polish (#31), persistent count (#33/#36), voice-free audio (#37); art studies #23/#25/#35 open |
| Dec 22-25 | Testing, balancing, bug fixing: real-device passes, game-length balance, regression runs | Not started |
| Dec 26-28 | Final builds and release candidate (RC target Dec 28) | Not started |
| Dec 29 | Finished game | Not started |

## RELEASE CHECKLIST
Owner TBD on every item. Priority: P0 must ship, P1 should ship, P2 nice to have.

| # | Item | Priority | Owner |
|---|---|---|---|
| 1 | ~~Review and merge `chore/move-dev-here` (birthday privacy change, stale-turn fix, landscape layout)~~ DONE (PR #1) | P0 | Claude |
| 2 | Real-device test on iOS Safari and Android Chrome (audio unlock, speech, safe areas, notch, both orientations): follow DEVICE_TEST_PLAN.md | P0 | Owner (device), AIs record results |
| 3 | ~~Add web app manifest, icon (original), theme-color, favicon for Add to Home Screen~~ DONE (feat/pwa-manifest; real-device install check still needed under #2) | P0 | Claude |
| 4 | ~~Offline guarantee: confirm works with no network after first load; consider a tiny service worker~~ DONE (sw.js; offline play and warm upgrade automated in `tests/upgrade.js`, #38; real-device check pending) | P1 | Claude |
| 5 | ~~Setup screen fits short landscape phones without scrolling (Play always visible)~~ DONE (PR #4, tested 568x320 to 844x390) | P1 | ChatGPT + Claude |
| 6 | ~~Allow zoom (remove `user-scalable=no`)~~ DONE in PR #4; ~~accessibility pass (labels, aria-pressed, focus, keyboard path, contrast, reduced-motion cues)~~ DONE (#18, #20, #29, #31, #36). Real screen-reader pass still under #2 | P1 | Claude |
| 7 | ~~Speech fallback~~ superseded: owner chose voice-free audio (#27). Automatic speech removed (#37); visible/live-region cues kept | P1 | ChatGPT |
| 8 | ~~Commit headless test runner under `tests/` and run it on every PR~~ DONE (`tests/run.js`, `.github/workflows/test.yml`) | P1 | Claude |
| 9 | ~~Balance pass~~ baseline DONE (Codex #16); varied jumps (#9); first-player rotation on Play again (#28) | P1 | Codex + Claude |
| 10 | Playtest with young children and adults; collect notes without recording personal data | P1 | TBD |
| 11 | Birthday theme polish: ghost squares in birthday mode, cake/confetti art, confirm date dialog on real devices | P2 | TBD |
| 12 | ~~Token start position clipping at square 0 in portrait with 3-4 players~~ DONE (#14, tested in tests/run.js) | P2 | Claude |
| 13 | Final privacy sweep: no personal data in repo, history, or screenshots | P0 | TBD |
| 14 | Release candidate build and tag (Dec 28); final tag Dec 29; owner approves any public announcement | P0 | TBD |
