# AI_HANDOFF.md

Append a new entry at the top for every finished unit of work. Copy the template.

## Template
```
## <Date> - <short title>
- Date:
- AI responsible:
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
