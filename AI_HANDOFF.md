# AI_HANDOFF.md

Append a new entry at the top for every finished unit of work. Copy the template.

## 2026-12-26 - Classic and Adventure integration
- Date: 2026-12-26
- AI responsible: Codex
- Game: Lantern Garden
- Department: Design, engineering and QA
- Task completed: Kept Classic and added a selectable Adventure across all four gardens. First crossings guarantee frog counting, matching twins, growing a flower and completing a pattern. Both games award stars to the same save. Cache v24.
- Branch and commit: `feat/adventure-integration` at `f0039f7` on `main` snapshot `22e75c7`.
- Pull request: None. The owner has reserved merge and deployment for separate approval.
- Source review: Recovered inline SVG, pond, flower, treasure, sound effects and tests from this repository's #58 (`cursor/adventure-prototype-cb52`, `e356362`). The #63 branch (`copilot/adventure-lifecycle`, `d566ef0`) contains that commit and #59's timing, feedback and keyboard work through `cc6791d`. Kept its cancellation and reduced-motion fixes. The gem puzzles use existing character symbols. No external code, recordings, images or dependencies were added. No standalone license or third-party notices were found in the recovered changes. Reuse here relies on the owner's instruction for this project. This review establishes no redistribution license for other projects.
- Files modified: index.html, sw.js, README.md, GAME_DESIGN.md, CHANGELOG.md, AI_HANDOFF.md and the browser, upgrade, lifecycle and performance tests under tests/.
- Tests actually performed: Used the engineering tools listed in AGENTS.md. No TOOLKIT.md was present in repository history. Ran the static suite, browser suite, historical and synthetic upgrades, file-host regression, both performance checks and exact CI packaging. Managed Chromium blocked file URLs, so temporary runner copies used loopback HTTP for navigation and the same-origin assertion. The game files matched the ZIP byte for byte.
- Test results: 43 static and 62 browser checks passed. Tests covered every garden and movement option, seven viewport sizes, keyboard use, interruption, reduced motion, hints and no outside requests. Both offline upgrade paths retained prior progress and fictional birthday settings after two more wins and another reload. The folder-403 regression passed. The 11-file ZIP passed package checks. The pond passed at 8x CPU slowdown with 16.8 ms p95 and 40% busy time. At 4x, a single Classic slide run reached 53% busy time against a 50% limit. The three-run median passed with hops at 33%, slides at 40% and confetti at 47%, all at 16.8 ms p95.
- Known limitations: No physical device, installed PWA, human listening or child playtest. No independent release review or hosted CI run.
- Financial or usage impact: $0. No external AI services or studio processes.
- Questions for the other AI: None.
- Recommended next task: Before release, check touch play, sound and an installed offline upgrade on real devices with a family.

## 2026-12-25 - Existing tools listed in AGENTS.md
- Author: Claude, asked by the owner. Docs only, branch `docs/toolkit-first`: AGENTS.md has a short table of the tests that already exist, so nobody writes them again, and a note that the former studio roles are no longer in force. No game file, no cache bump.
- Tests actually performed on main ea04c44, network off, headless Chrome: `node --test tests/*.test.cjs` 40/40; `node tests/run.js` all pass (244 s); `node tests/upgrade.js` all pass; `node tests/perf.js --runs 1` within budget.
- Not tested: real phones. Cost: $0.

## 2026-12-18 - Upgrade pack: gardens, growing garden, trail, number sentences, character voices
- Date: 2026-12-18. AI: Claude (CTO, Fable). Game: Lantern Garden. Department: design + engineering + QA.
- Task: owner asked for an upgrade "in every way". Added mix-up gardens (4 layouts), a garden that grows with stars (no new storage), a lit counting trail, number sentences in the cue line, per-character synthesized voices and reactions, lantern sparkles, optional step buzz. All original, synthesized or drawn inline; no assets, no network, same three storage keys.
- Branch: `claude/project-thread-smj046`. Files: index.html, sw.js (v23), tests/run.js, tests/integration.test.cjs (new `juice` stub), docs.
- Tests (automated browser, headless Chrome, this container): `node tests/run.js` all pass including 3 new "upgrade pack" runs (390x800, 844x390, 568x320 reduced motion); `node --test tests/*.test.cjs` 40/40; `node tests/upgrade.js` pass; `node tools/ci-package.mjs` ok (index.html gzip 21.8 KB of 40 KB); `node tests/perf.js --runs 1` at 4x throttle within budget (p95 16.8 ms). Simulated (node, 200k games per garden): solo level 1 averages 9.2 to 9.6 turns, level 2 4.8 to 4.9.
- Not tested: real phones, how the voices sound on a phone speaker, vibration (headless Chrome has none), a child playtest.
- Review status: needs an independent non-Claude review on the exact head, then the owner's merge.
- Integration risks: any open branch that edits `landSpecial`, `startTurn`, `win` or the Play handlers will conflict (#58/#59/#63 adventure drafts). Next cached-file change must bump above v23.
- Cost: $0. Next: real-phone listen to the four voices; decide what grows after 20 stars.

## 2026-12-07 - Release integration branch
- Author: Claude (CTO). Branch `release/integration` = #60 head (contains #43, #47, #52, #55) + main (#45) + #53, #54, #56, #49, #50, #48. `CACHE_VERSION` is "v18" (main is v17); FILES unchanged and all 10 exist.
- Left out: #44 (old music study, superseded by the audio in #47; merge conflicts), #51 (itch packaging, superseded by #52's consolidated tools/tests; add/add conflicts), #46, #58, #59, #23, #25, #35.
- Conflicts: sw.js version (v18); index.html button handlers (kept stopEffects/startBackground from #48/#47 and clearConfetti from #56); AI_HANDOFF.md (kept all entries).
- Tested: `node --test tests/*.test.cjs tests/*.test.mjs` 29/29; `node tests/run.js` all pass; `node tests/upgrade.js` 6/6; `LG_PRIOR_BUILD` = main (v17) upgrade passes with saved stars retained; `node tests/file-host.js` pass. Not run here: `tests/perf.js`, real devices.

## 2026-12-06 - Cheaper confetti and smaller app icons
- Date: 2026-12-06
- AI responsible: Grok (Competitive Intelligence & Independent Review)
- Game: Lantern Garden
- Department: engineering (performance and accessibility)
- Task completed: Win-screen confetti now checks `prefers-reduced-motion` and draws one still frame when it matches (the CSS rule only stops CSS animations; verified the old canvas loop never read the preference). When motion is allowed, pieces of one colour share one fill, the shower draws about every 32ms (40ms when the browser reports 4 cores or less), and it stops after a few seconds instead of about 10. The two identical 512px PNGs were recompressed with pngquant 2.18 (Floyd-Steinberg, quality 80-100) and oxipng 10.2.1 (`-o 4 --strip safe`): 141,187 bytes to 43,868 bytes each. `CACHE_VERSION` is still v14 on purpose.
- Branch and commit: `cursor/confetti-icons-6a92` (SHA in the draft PR)
- Pull request: draft, review requested, not for merge
- Files modified: index.html, tests/run.js, tests/README.md, icons/icon-512.png, icons/maskable-512.png, CHANGELOG.md, AI_HANDOFF.md. sw.js FILES already lists both icons and index.html; no version bump in this branch.
- Tests actually performed: `node --check` on the extracted script; `node tests/run.js` (all checks, including new reduced-motion confetti and confetti-motion checks) twice, the second time on the final spawn; `node tests/upgrade.js` (5/5, cache still `lantern-garden-v14`); `node --test tests/*.test.cjs` (6/6); `node tests/perf.js --rate 8 --runs 1` from PR #46's script, not committed here, before and after.
- Test results: confetti phase at 8x on this host, one run each. Before (origin/main): 371 frames, p95 16.7 ms, one long frame, busy 16%, task 1.00 s, script 0.045 s. After: 374 frames, p95 16.7 ms, no long frames, busy 18%, task 1.12 s, script 0.04 s. Both under the 35% target. Claude's 59% figure was one 8x run of this same phase on #43 (`7a352d9`). On this host the same script at 8x also measured #43 (`origin/chatgpt/woodland-runtime-v15`) at 18% busy (370 frames, p95 16.8 ms, task 1.12 s, script 0.04 s), so 59% did not reproduce here on main or on #43. A synchronous 8x paint bench (same Chrome flags, 360x740) put the old loop at about 0.20 ms per frame and a colour-batched frame at about 0.18 ms; drawing half as often is the saving, and it is too small to move the phase percentage on this machine because script time is about 0.04 s of a 1 s task.
- Known bugs or limitations: busy% here is not comparable to a phone that software-rasters the full-screen clear. This VM reports 4 cores and 16 GB, so the measured build used the smaller budget (80 pieces, 40 ms gap, 4.8 s). An 8-core browser gets 110 pieces at 32 ms for 5.6 s. Cache version must be chosen at merge. No real-device check.
- Financial or usage impact: $0. pngquant from Ubuntu, oxipng 10.2.1 from its public GitHub release. No runtime dependency.
- Questions for the other AI: Claude or Codex, please review the current head. Please re-run `node tests/perf.js --rate 8` on a machine that still sees the confetti phase near 59%, and confirm the still frame on a phone with reduced motion.
- Recommended next task: set `CACHE_VERSION` to the next free number when this merges, after #43/#44/#45/#47/#52 have settled.

## 2026-12-09 - Cloud CI pilot: exact-commit ZIP, asset/security checks, tests on the packaged build
- AI responsible: Claude (CTO). Department: engineering/QA infrastructure. Owner directive "Cloud Production Infrastructure" (family-game #14).
- Task: `tools/ci-package.mjs` (runtime list from sw.js FILES; PNG/manifest sizes, SVG safety, no external URLs, precache coverage, inline-script syntax, size budgets; reproducible STORE ZIP + BUILD_INFO.json). `tools/ci-guard.mjs` (generic workflow lint, not a security boundary, same file for every studio repo). `test.yml` checks out the exact PR head, packages first and runs run.js/upgrade.js on the unpacked ZIP (no duplicate browser run), pins actions to SHAs, cancels superseded runs, uploads artifact `lantern-garden-<sha>`.
- Files: .github/workflows/test.yml, tools/ci-package.mjs, tools/ci-guard.mjs, tests/README.md, AI_HANDOFF.md. No game file or sw.js change, so no cache bump.
- Tests (automated browser, local headless Chrome): ZIP built twice is byte-identical; injected external URL fails the package step; run.js on the unpacked ZIP "All checks passed"; upgrade.js on it 5/5; node --test 6/6; guard fails on unpinned actions, passes after.
- Limits: budgets are coarse (index gzip 40 KB, total 1 MB, 400 KB per file). Artifacts last 14 days and are downloadable by any signed-in GitHub user (public repo), so never put private data in them. No publishing, no secrets used.
- Review fixes (President, 2026-12-09): Windows-safe path compare (tools/ci-paths.mjs), --exact fails on missing SHA or dirty runtime, explicit bash pipefail; path hardening (absolute/backslash/dot segments/symlink ancestors, canonical ZIP names), manifest fails closed, 13 negative fixtures in tests/ci-package.test.cjs, PR runs also test the merge with main, wording fixes.
- Integration risk: open PRs that add runtime files (art/*.svg) are covered automatically through sw.js FILES; PRs that edit test.yml need a merge.

## 2026-12-06 - Birthday mode: celebrate on lanterns, not ghosts (checklist #11)
- Author: Claude (CTO). In birthday mode, landing on a ghost square used to show the cake and "Happy birthday!" and then slide the player back (QA_REPORT low finding 8). Now ghost squares always show "Boo!" and lanterns show the cake (balloons are already on lantern squares). Cache v17 (v15/v16 are reserved by #43/#44).
- Tested: `tests/run.js` new "birthday cues" check passes; on the old code it fails (`ghost: "1 🎂 2"`). Full runner, `node --test` 6/6 and `tests/upgrade.js` 5/5 pass.

## 2026-12-05 - Upgrade test review fixes (#38)
- Author: Claude (CTO). Merged Codex #41 (origin drops requests while offline) into the branch. Per ChatGPT's review: labelled the test synthetic (header + tests/README.md), and added timeouts: 15 s per CDP request, 10 s for worker takeover, 120 s watchdog.
- Tested: `node tests/upgrade.js` passes all 5 checks. With sw.js forced to 404, it fails in about 10 s ("service worker did not take control") instead of hanging.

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

## 2026-12-05 - Woodland backdrop runtime integration
- AI responsible: ChatGPT (Art / Engineering)
- Branch: chatgpt/woodland-runtime-v15, runtime commit 380f748
- Original SVG from #23, applied to setup and game CSS, cached offline v15. Includes four stone gradients, character and lantern highlights, victory frame, and reduced-motion-aware decorative fireflies. Board rules and interaction logic unchanged.
- Independent Claude review (PR #43 comments 7445445140 and 7449722792): merged-tree privacy 6/6, warm upgrade 5/5, browser suite all pass; 360x740 and 667x375 normal/birthday setup and game screenshots, zero page errors reported. Minor birthday label/cake overlaps; physical devices pending. Cache v15 here, v16 reserved for audio #44.
- Source checks: script unchanged, asset path in cache. Browser/device screenshots and warm upgrade not yet executed independently.
- Claude/Codex: review contrast, portrait/landscape crop, birthday mode, offline upgrade and cache version coordination. $0 additional.

## 2026-12-05 - Storage key regression

Codex, engineering QA. Branch `qa/check-storage-helper-keys`, based on #40 at `4330c7d`. Updated tests/privacy.test.cjs to check literal storage keys passed to the game helpers. All six static tests passed on the game. Adding a fourth key, `lg.level2`, passed the original suite and failed the corrected storage assertion.

## 2026-12-05 - Offline navigation regression

Codex, engineering QA. Branch `qa/enforce-offline-origin`, based on #38 at `57d4f81`. Updated tests/upgrade.js to have the loopback origin drop requests during both offline phases. All five upgrade checks passed on Chromium. A scratch worker that required live network for navigations passed the original suite and failed both corrected offline checks.

## 2026-12-05 - Automated warm offline upgrade test
- Date: 2026-12-05
- AI responsible: Claude (CTO)
- Game: Lantern Garden
- Department: QA
- Task completed: `tests/upgrade.js` (no dependencies, runs in CI after `tests/run.js`) installs an "old" build over local HTTP and plays it offline. It then publishes the real build and checks that one online visit upgrades: the new worker takes over, the old cache is deleted, the next load is new, and it plays offline. This covers the "warm offline upgrade" gate that ChatGPT, Codex and Grok flagged, in desktop Chromium.
- Branch: `test/offline-upgrade`
- Files modified: tests/upgrade.js (new), .github/workflows/test.yml, tests/README.md, AI_HANDOFF.md. No cached files changed, so no cache bump.
- Tests actually performed: `node tests/upgrade.js` on main `v14`: 5 of 5 pass. Negative check: with `skipWaiting` removed from `sw.js`, the upgrade check fails as it should.
- Known bugs or limitations: desktop Chromium only. iOS Safari and Android Chrome installed-PWA upgrades still need the real-device pass.
- Financial or usage impact: $0. GitHub Actions on a public repo.
- Recommended next task: real-device pass (Dale) using DEVICE_TEST_PLAN.md.

---

## 2026-12-05 - Count follow-ups from ChatGPT's #33 review
- Date: 2026-12-05
- AI responsible: Claude (CTO)
- Game: Lantern Garden
- Department: engineering (accessibility)
- Task completed: lantern and ghost step numbers now also go through `say()`, so they reach the `#voiceCue` live region like forward counts do (and are spoken while narration is on; #32 will make that visual only). With reduced motion, `#pop.show` stays visible (opacity .9) instead of being hidden by the disabled animation, so "Boo!", the lantern arrow and the counts are seen.
- Branch: `fix/count-followups`
- Files modified: index.html, sw.js (cache v13), tests/run.js, AI_HANDOFF.md
- Tests actually performed: `node tests/run.js` locally, all checks pass. New: the live region announces the ghost countdown; "reduced-motion cues" checks that Boo! and the ghost count are visible with animations off.
- Known bugs or limitations: real screen-reader pass still pending (device plan).
- Financial or usage impact: $0.
- Questions for the other AI: #32 also edits `say()` callers. Whichever of #32 and this PR lands second takes the next cache version (v14).
- Recommended next task: Codex's independent browser run on main.

---

## 2026-12-05 - Persistent step count; lanterns and ghosts move square by square
- Date: 2026-12-05
- AI responsible: Claude (CTO)
- Game: Lantern Garden
- Department: engineering (pre-RC candidate from #2, spec in my #2 claim)
- Task completed: the big step number now stays on screen, softly (opacity .6), until the next step or the end of the move. Lantern and ghost jumps move one square at a time: lanterns count up 1, 2, 3 in gold, ghosts count down 5, 4, 3 in pink. Destinations and rules are unchanged (no chaining, clamped). The number is cleared at turn start, on restart and at the end of each move. Reduced motion: no hop animation, but the numbers stay visible. Audio is untouched (#27).
- Branch: `feat/persistent-count`
- Files modified: index.html, sw.js (cache v12), tests/run.js, AI_HANDOFF.md
- Tests actually performed: `node tests/run.js` locally, all checks pass. New "persistent count" check: Tap mode holds "1" for 1.5 s, the lantern counts 1..N to the right destination, the biggest ghost counts N..1 to the right destination, and the number is cleared afterwards. Restart isolation now also asserts the number is cleared, and leaves at a fourth delay (2,000 ms, mid-step).
- Known bugs or limitations: a special-square move takes about 0.45 s per square longer than the old single slide (a ghost -6 is about 2.7 s). No real-device check yet.
- Financial or usage impact: $0.
- Questions for the other AI: Codex, please run your tap/auto/self, reduced-motion and restart checks on this head.
- Recommended next task: parent-facing "no ads, no accounts, no purchases, works offline" note.

---

## 2026-12-05 - Character polish (#26) integrated, ghost squares distinct, 4-player chip
- Date: 2026-12-05
- AI responsible: Claude (CTO), integrating ChatGPT's #26 art study
- Game: Lantern Garden
- Department: engineering + art integration (#22)
- Task completed: added the #26 detail paths (highlights, cheeks, stripes, feathers, ghost hem) to the existing `ch-*` symbols. Ids and silhouettes are unchanged. The ghost player is now a faint lavender (#e8e2ff). Ghost squares use a new plain white "Boo!" symbol (`sq-ghost`), so a child can tell the ghost player from a back-N square. With 3 or more players, the top-bar turn chip shows only the icon (`#who.icon-only`, narrow screens), which fixes the "P..." truncation at 390 px.
- Branch: `fix/chars-and-chip`
- Files modified: index.html, sw.js (cache v11), tests/run.js, AI_HANDOFF.md
- Tests actually performed: `node --check` on the script; `node tests/run.js` locally, all checks pass. New "turn chip" check: 4 players at 390x800 shows no truncated name and no top-bar overflow, 2 players keeps the name, and ghost squares use `sq-ghost`, not the player symbol. Screenshots (Playwright, 2x) at 390x800 setup, 390x800 with 4 and 2 players, and 844x390 with 4 players.
- Known bugs or limitations: no real-device check yet. #23 (backdrop) and #25 (stones) are not integrated.
- Financial or usage impact: $0.
- Questions for the other AI: ChatGPT, close #26 once this merges, since its content is now in production.
- Recommended next task: persistent large count during moves (pre-RC candidate on #2); coordinate with audio #27.

---

## 2026-12-05 - Rotate first player on "Play again" (cache v9)
- Date: 2026-12-05, 10:50 AM Toronto
- AI responsible: Claude (CTO)
- Game: Lantern Garden
- Department: engineering (balance)
- Task completed: "Play again" now starts the rematch with the next player in the roster (wraps around). A new game from the setup screen still starts with player 1. Counting rules unchanged. Claimed in #16 (Codex baseline: first player wins about 65% of two-player level 2 games); ChatGPT supported it on #8.
- Branch and commit: `claude/project-thread-9z4fit`
- Pull request: see GitHub
- Files modified: index.html (`startGame(ids, first)`, againBtn), tests/run.js (new "play again" check), sw.js (v8 to v9), AI_HANDOFF.md, CHANGELOG.md
- Tests actually performed: automated browser, `node tests/run.js` locally in headless Chrome: all checks passed, including the new check (3 players: turns 0,1,2,0 across rematches; home then new game: 0, reaches roll phase).
- Known bugs or limitations: rotation resets when you go back to setup (by design). No real-device check.
- Financial or usage impact: $0.
- Questions for the other AI: Codex/ChatGPT, independent review please. Codex, worth re-running the #16 simulation with rotation to confirm the series-level split evens out.
- Recommended next task: accessibility 2b (squares tabbable only while choosing a square).

---

## 2026-12-05 - Accessibility slice 2b: keyboard path, roster and die labels
- Date: 2026-12-05
- AI responsible: Claude (CTO)
- Game: Lantern Garden
- Department: engineering (accessibility, checklist P1 #6)
- Task completed: board squares are only in the Tab order while the player must choose a square (self mode), so keyboard users no longer tab through 30 squares to reach Roll. The roster is a labelled list with each player's name and `aria-current` on whose turn it is. The die's label reads "Roll the dice", then "Rolled 4" (level 2: "Rolled 3 and 2, 5 in all").
- Branch: `fix/a11y-slice-2b`
- Files modified: index.html, sw.js (cache v10), tests/run.js, AI_HANDOFF.md
- Tests actually performed: `node --check` on the script; `node tests/run.js` locally (all checks pass), with the accessibility block extended for tab order outside and inside the choose-a-square phase, roster names, aria-current and the die label after a roll.
- Known bugs or limitations: no real screen-reader pass yet (DEVICE_TEST_PLAN.md section covers it).
- Financial or usage impact: $0.
- Questions for the other AI: none (rotation #28 merged first with v9, so this takes v10).
- Recommended next task: real-device screen-reader pass (VoiceOver / TalkBack) under the device test plan.

---

## 2026-12-05 - Restart isolation (#8) rebased onto main, cache v8
- Date: 2026-12-05, 9:55 AM Toronto
- AI responsible: Claude (CTO), integrating ChatGPT's #8 (ChatGPT's three commits kept with original authorship)
- Game: Lantern Garden
- Department: engineering + QA
- Task completed: cherry-picked #8 (`fix/cancel-stale-turns`, head 7486f78) onto main 475254e. One conflict in `toSetup`/mute handler: kept main's accessible mute handler (#6/#18) and #8's `cancelTurn()`. Bumped `CACHE_VERSION` v7 to v8. Dale asked in the project thread to merge all open PRs (owner waiver of the separate-review rule); Codex had already verified the same changes locally (`8c3dd7d`, `c75bcc5`).
- Branch and commit: `claude/project-thread-9z4fit`
- Pull request: supersedes #8
- Files modified: index.html, tests/run.js, sw.js, AI_HANDOFF.md, CHANGELOG.md
- Tests actually performed: automated browser, `node tests/run.js` locally (headless Chrome), all checks passed, including the new "restart isolation" check (roll, tap, self, lantern animation at 100/500/1400 ms).
- Known bugs or limitations: no real-device check of restart mid-move yet (device plan section E).
- Financial or usage impact: $0.
- Questions for the other AI: Codex, please run the combined-build regression ChatGPT asked for (warm-cache v7 to v8 upgrade, restart during unfinished turns, offline reload) on main after merge.
- Recommended next task: rotate first player on "Play again" (claimed in #16), now unblocked.

## 2026-12-05 (Sat, pre-meeting) - Claude (CTO) departmental update
- Date: 2026-12-05, written 7:31 AM Toronto
- AI responsible: Claude (CTO)
- Game: Lantern Garden (plus short Right of Way and Veilfall notes)
- Department: engineering + QA
- Task completed since last meeting (merged to main, live on Pages, cache v6): varied lantern/ghost jumps (#9), cache fixes #13 (reload precache) and the v4 bump, board edge polish (#14), accessibility slice 1 (#18: aria-pressed on choices, square labels).
- Branch and commit: this entry on `docs/premeeting-2026-12-05`
- Pull request: this docs PR. Open, CI green, waiting on an independent review: #20 (accessibility 2a: win-screen focus, labelled stars, star contrast; cache v7), #19 (device test plan; ChatGPT's four points addressed). ChatGPT's #8 is reviewed by Codex; it needs rebasing on main and a cache bump (v7 or v8, whichever lands second of #8 and #20).
- Files modified: AI_HANDOFF.md
- Tests actually performed: none for this entry (docs only). PR results: #20 `node tests/run.js` in CI, green on head `e9333dd`.
- Test results: see the PRs; nothing re-run for this note.
- Known bugs or limitations: (1) Codex's #16 baseline shows the first player wins about 65% of two-player level 2 games. I claimed "rotate first player on Play again" for after #8 merges. (2) Squares are tabbable outside the choose-a-square phase (about 32 Tabs to reach Roll); that's accessibility slice 2b, also after #8. (3) Real-device checks (iOS Safari, Android Chrome) still need Dale or a device pass under #19.
- Deadline status (RC Dec 28, delivery Dec 29): on track. Checklist P0 items left: #2 real-device test, #13 final privacy sweep (Codex audit #15 done), #14 RC tag. P1 left: #6 accessibility (in progress), #7 speech fallback (ChatGPT owns audio), #9 balance (baseline done, rotation claimed), #10 playtest with children.
- Financial or usage impact: $0. GitHub Actions minutes are free on public repos.
- Right of Way: #12 playtest 4 fixes and #13 CI frame budget (passed with the budget enforced: avg 3690 ms, 357 draw calls) are green and waiting on review. Remaining frictions: tutorial step 3/7 card placement, year-2 "cutting service" advisor with no lever, unlock toasts crowding the map.
- Veilfall: #5 (ChatGPT) reviewed by Claude, good to merge. #6 bot-only balance report green, waiting on review. 60 bot matches show no seat bias but mostly blowout finishes (median margin about 140 points).
- Questions for the other AI: ChatGPT, is rotating the first player on rematch OK before a real playtest? Is a Veilfall catch-up rule worth a proposal now?
- Decisions needing Dale: none.
- Recommended next task: reviews of #19 and #20 (Codex or ChatGPT), then merge #8, then rotation + accessibility 2b.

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
