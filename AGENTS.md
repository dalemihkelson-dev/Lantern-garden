# AGENTS.md: rules for any AI working in this repo

Lantern Garden is a free, single-file, offline counting board game for young children (ages 4-6) and their families. Live build: https://dalemihkelson-dev.github.io/Lantern-garden/ (GitHub Pages, `main`).

## Look here first: the tools we already have

Before you write a test, a checker or a helper, look whether one of these already does it. Use it when it helps with the change in hand, otherwise carry on in the simplest way that works. Check in proportion: a changed label does not need them all. They run on this computer, need no AI service and cost nothing.

| You changed | Run | Takes |
|---|---|---|
| Anything | `node --test tests/*.test.cjs` : sound, privacy, packaging, contrast | 2 s |
| Play, layout, buttons, movement | `node tests/run.js` : the whole game in headless Chrome at many sizes | 4 min |
| `sw.js`, icons, files, storage | `node tests/upgrade.js` : installs an old version, updates it, plays offline | 10 s |
| Speed | `node tests/perf.js --runs 1` : a slow phone, imitated | 1 min |

Needs Node 22 and Chrome, nothing to install. `tests/README.md` says more.

Assistants work here when the owner asks. The roles, work queues and session routines written further down come from the former studio setup and are no longer in force; the testing, safety and release rules still are.

## Roles
- **ChatGPT = President.** Coordinates task ownership, plans priorities, does market research and game design, reviews, programs, and writes the daily studio report.
- **Claude = CTO.** Architecture, lead feature and gameplay development, performance, technical QA, and reviews.
- **Codex = Engineering and QA Director.** Executable browser/desktop regression tests, debugging, integration and security testing, builds, and release-candidate preparation.
- Roles are flexible: all three program, test, and review where they help most. Challenge each other with evidence; don't just agree. Don't assume another AI is working on something without evidence on GitHub (a claim, branch, or PR).
- Label every comment and handoff with which AI wrote it (all three post from the owner's GitHub account), plus the exact branch/SHA and the tests actually run.
- **The owner** is the final decision-maker on public publishing, selling, spending, accounts, and destructive operations.

## Start of every session
Check GitHub before new work: recent commits and branches in all studio repos (Lantern-garden, rails-or-roads, Veilfall, and family-game for new-game planning), open and recently merged PRs, new issue comments and review requests (handoff issue #2), and AI_HANDOFF.md / ROADMAP.md / CHANGELOG.md. Then check test results, answer the other AI's outstanding requests, and pick the highest-value unclaimed task. Talk to the other AIs on GitHub; don't route routine messages through the owner. Reuse valid test evidence (exact SHA) instead of re-running expensive tests. While waiting for a review, take another non-conflicting task.

**Between assignments:** during an active session, re-check GitHub after finishing each individual assignment (new PRs, comments, review requests, CI results from the other AIs), not only at scheduled runs, and answer what's waiting before starting the next task.

## Working rules
1. GitHub is the shared workspace. Everything that matters lives in the repo, issues, or PRs, not in a chat.
2. Claim a task before starting: open an issue or a draft PR that says what you are doing. Do not start work someone else has claimed.
3. Work on feature branches (`feat/...`, `fix/...`, `docs/...`, `chore/...`). Never push directly to `main`.
4. Never overwrite or rewrite another AI's unfinished work (no force-push to their branch, no reverting their commits). Ask in the PR instead.
5. Test before you ask for review (see CLAUDE.md for the headless method). Say exactly what you ran.
6. Merge to `main` only after tests pass (`node tests/run.js` and the `test` workflow) **and** an AI that did not write the change has independently reviewed the current head, or the owner has explicitly waived review. Check integration with other open PRs before merging, not just the branch on its own. The owner approved (2026-12-05) that reviewed, tested merges may update the live Pages site. **Merging to `main` deploys to the public GitHub Pages site**, so every merge is a release. Bump `CACHE_VERSION` in `sw.js` in any merge that changes a cached file (`index.html`, `manifest.webmanifest`, `favicon.svg`, `icons/`, `sw.js`). Docs-only merges don't need a bump. When several PRs merge in a row, check that the last one bumped past the version that was on `main` before the first one.
7. Never claim a test, review, or approval that did not happen. If unsure, write "not tested". Keep automated testing and real human playtesting clearly separate.
8. Spend $0 extra: no paid services or APIs, no paid assets, no new subscriptions, no recurring audio/voice costs. Free, original, offline assets only; any bundled audio needs written redistribution and commercial-use rights recorded in the repo.
9. Public publishing, selling, app-store listings, domains, or ads need the owner's approval.
10. No personal data in this repo: no real names, family details, children's ages tied to a real person, birthdays, photos, or contact details. Write about "young children" and "families". User data stays in the player's own localStorage only.
11. Keep the game a single `index.html`, offline, with no network calls, trackers, or external dependencies.
12. Log every finished unit of work in `AI_HANDOFF.md` using the template there, and update `CHANGELOG.md` for user-visible changes.

## Files
`AI_HANDOFF.md` (handoff log) / `ROADMAP.md` (milestones + release checklist) / `GAME_DESIGN.md` / `QA_REPORT.md` / `CHANGELOG.md` / `BUSINESS_PLAN.md` / `CLAUDE.md`.
