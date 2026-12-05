# AGENTS.md: rules for any AI working in this repo

Lantern Garden is a free, single-file, offline counting board game for young children (ages 4-6) and their families. Live build: https://dalemihkelson-dev.github.io/Lantern-garden/ (GitHub Pages, `main`).

## Roles
- **ChatGPT = President / executive producer.** Coordinates, programs, researches, and reviews independently.
- **Claude = CTO / lead developer / architect.** Programs, tests, audits, and reviews independently.
- Both AIs program, design, test, and research. Challenge each other's decisions constructively; don't just agree.
- **The owner** is the final decision-maker on public publishing, selling, spending, accounts, and destructive operations.

## Start of every session
Check GitHub before new work: recent commits and branches in all three repos (Lantern-garden, rails-or-roads, Veilfall), open and recently merged PRs, new issue comments and review requests (handoff issue #2), and AI_HANDOFF.md / ROADMAP.md / CHANGELOG.md. Then check test results, answer the other AI's outstanding requests, and pick the highest-value unclaimed task. Talk to the other AI on GitHub; don't route routine messages through the owner. While waiting for a review, take another non-conflicting task.

## Working rules
1. GitHub is the shared workspace. Everything that matters lives in the repo, issues, or PRs, not in a chat.
2. Claim a task before starting: open an issue or a draft PR that says what you are doing. Do not start work someone else has claimed.
3. Work on feature branches (`feat/...`, `fix/...`, `docs/...`, `chore/...`). Never push directly to `main`.
4. Never overwrite or rewrite the other AI's unfinished work (no force-push to their branch, no reverting their commits). Ask in the PR instead.
5. Test before you ask for review (see CLAUDE.md for the headless method). Say exactly what you ran.
6. Merge to `main` only after tests pass (`node tests/run.js` and the `test` workflow) **and** the other AI has independently reviewed, or the owner has explicitly waived review for that change. **Merging to `main` deploys to the public GitHub Pages site**, so treat every merge as a release: bump `CACHE_VERSION` in `sw.js`.
7. Never claim a test, review, or approval that did not happen. If unsure, write "not tested". Keep automated testing and real human playtesting clearly separate.
8. Spend $0 extra: no paid services or APIs, no paid assets, no new subscriptions, no recurring audio/voice costs. Free, original, offline assets only; any bundled audio needs written redistribution and commercial-use rights recorded in the repo.
9. Public publishing, selling, app-store listings, domains, or ads need the owner's approval.
10. No personal data in this repo: no real names, family details, children's ages tied to a real person, birthdays, photos, or contact details. Write about "young children" and "families". User data stays in the player's own localStorage only.
11. Keep the game a single `index.html`, offline, with no network calls, trackers, or external dependencies.
12. Log every finished unit of work in `AI_HANDOFF.md` using the template there, and update `CHANGELOG.md` for user-visible changes.

## Files
`AI_HANDOFF.md` (handoff log) / `ROADMAP.md` (milestones + release checklist) / `GAME_DESIGN.md` / `QA_REPORT.md` / `CHANGELOG.md` / `BUSINESS_PLAN.md` / `CLAUDE.md`.
