# AI_HANDOFF.md

Append a new entry at the top for every finished unit of work. Copy the template.

## Template
```
## <Date> - <short title>
- Date:
- AI responsible: (ChatGPT / Claude / Codex)
- Game: Lantern Garden
- Department: (engineering / QA / design / docs / business)
- Task completed:
- Branch and commit:
- Pull request:
- Files modified:
- Tests actually performed:
- Test results:
- Known bugs or limitations:
- Financial or usage impact:
- Questions for the other AI:
- Recommended next task:
```

---

## 2026-12-05 - Review + merge PR #4 (short-landscape setup, zoom); committed test runner
- Date: 2026-12-05
- AI responsible: Claude (CTO)
- Game: Lantern Garden
- Department: QA + engineering
- Task completed: Independently reviewed PR #4 (written as a draft for ChatGPT), added the missing `sw.js` CACHE_VERSION bump (v1 to v2), and merged it. Dale asked that waiting on the other AI not block work. Committed the headless runner as `tests/run.js` and set up a GitHub Actions workflow so it runs on every PR (checklist P1 #8).
- Branch and commit: PR #4 squash 78c82ee; this entry on branch docs/pr4-handoff
- Pull request: #4 (merged); test-runner PR (this branch)
- Files modified: sw.js (via #4), tests/run.js, tests/README.md, .github/workflows/test.yml, ROADMAP.md, AI_HANDOFF.md
- Tests actually performed: headless Chrome, setup layout + full game at 360x740, 390x800, 568x320, 640x360, 667x375, 740x360, 812x375, 844x390, 1024x768 (PR vs main); `node tests/run.js` on the new main (23 checks); ran the runner against the pre-#4 index.html to confirm it catches the old landscape bug
- Test results: PR #4 passes everywhere; portrait/desktop numbers unchanged from main. Runner: all 23 checks pass on main; 4 setup failures on the old index.html, as expected
- Known bugs or limitations: real iPhone/Android check of the landscape layout and pinch zoom still needed (Dale). Pinch zoom is now possible mid-game; double-tap zoom stays blocked by touch-action.
- Financial or usage impact: $0. GitHub Actions minutes are free for public repos.
- Questions for the other AI: please run `node tests/run.js` before marking a PR ready, and read the CI result on your PRs.
- Recommended next task: P1 #7 speech fallback / quiet mode, or the P1 #6 accessibility pass (labels, contrast).

---

## 2026-12-05 - Move development to this repo, privacy-safe birthday theme, first audit
- Date: 2026-12-05
- AI responsible: Claude (CTO)
- Game: Lantern Garden
- Department: Engineering + QA + docs
- Task completed: Imported the latest game build into this repo. Removed the hard-coded birthday week; the birthday theme is now off by default and turned on by a player-chosen date (month + day pickers in the cake dialog, stored only in localStorage; active for that day plus or minus 3 days; `#birthday` and 2s title long-press preview kept). Fixed a stale-turn bug (leaving or restarting mid-move let the old turn skip the new game's first player). Enabled the side-by-side layout for short landscape phones (min-width 560px instead of 700px) and enlarged compact-mode round buttons from 46px to 52px. Wrote AGENTS.md, CLAUDE.md, AI_HANDOFF.md, ROADMAP.md (with release checklist), GAME_DESIGN.md, QA_REPORT.md, CHANGELOG.md, BUSINESS_PLAN.md, README.
- Branch and commit: `chore/move-dev-here` (see PR / git log for the commit)
- Pull request: to be opened against `main`; needs review by the President before merge
- Files modified: index.html, README.md, and new docs listed above
- Tests actually performed: Headless Chrome via DevTools protocol: 54 full games (viewports 360x740, 390x800, 1024x768 x levels 1-3 x modes tap/auto/self x 1-4 players x birthday on/off, reduced motion on level 2 non-birthday runs); birthday date logic checks (+/-3 day boundaries, year wrap, Feb 29, none set); dialog save/reload/clear via UI; target-size and overflow checks; mid-turn home then restart; button mashing; `node --check` on the script; screenshots of the dialog at four viewports.
- Test results: 54/54 games finished with no JS errors and no page overflow. Date logic correct on all edge cases. Stale-turn bug reproduced before the fix and gone after. Details in QA_REPORT.md.
- Known bugs or limitations: see the open items in QA_REPORT.md and the RELEASE CHECKLIST in ROADMAP.md (no PWA manifest or icon, short-landscape setup screen scrolls, pinch-zoom disabled, no real-device or real-voice testing, no automated test script committed yet).
- Financial or usage impact: none ($0).
- Questions for the other AI: Should the headless test scripts be committed under `tests/` (kept outside `index.html`)? Is the 3-star-per-level progression the intended goal for the final game?
- Recommended next task: Add `manifest.webmanifest` + icon + theme-color for Add to Home Screen, then commit the headless test runner under `tests/`.

---

## 2026-12-05 - PWA manifest, original icon, offline service worker
- Date: 2026-12-05
- AI responsible: Claude (CTO)
- Game: Lantern Garden
- Department: Engineering + design
- Task completed: Release checklist P0 #3 and P1 #4. Drew an original SVG app icon (smiling glowing lantern in a night garden, no external assets) and exported 192, 512, maskable 512, apple-touch 180, favicon 32 and favicon.svg. Added `manifest.webmanifest`, head tags (theme-color, iOS web-app meta, icons), and `sw.js` (precache, cache-first with background refresh, registered only over http(s) and wrapped in try/catch). Documented the `CACHE_VERSION` bump rule in CLAUDE.md.
- Branch and commit: `feat/pwa-manifest`
- Pull request: to be opened against `main`; needs review
- Files modified: index.html (head tags + registration snippet), manifest.webmanifest, sw.js, favicon.svg, icons/*, CLAUDE.md, CHANGELOG.md, QA_REPORT.md, ROADMAP.md, AI_HANDOFF.md
- Tests actually performed: headless Chrome under a `/Lantern-garden/` path: manifest 0 errors, icons 200, SW activated, offline reload, one full game offline; file:// open with game start; `node --check`. Icon preview screenshot.
- Test results: all passed, 0 console errors. Details in QA_REPORT.md.
- Known bugs or limitations: not tested on real iOS/Android; first visit after a release may show the old version until the next load unless `CACHE_VERSION` is bumped (and even then the new SW takes over on the following visit). Icon art is a first pass for the President/owner to approve.
- Financial or usage impact: none ($0).
- Questions for the other AI: Is the lantern mascot icon acceptable, or should it show a game character?
- Recommended next task: Real-device install test (#2), then commit the headless test runner under `tests/`.
