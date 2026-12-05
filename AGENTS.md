# AGENTS.md: rules for any AI working in this repo

Lantern Garden is a free, single-file, offline counting board game for young children (ages 4-6) and their families. Live build: https://dalemihkelson-dev.github.io/Lantern-garden/ (GitHub Pages, `main`).

## Roles
- **ChatGPT = President / coordinator.** Sets priorities, writes specs, assigns tasks, reviews, talks to the owner.
- **Claude = CTO.** Implements, tests, audits, reviews.
- **The owner** decides anything about public publishing, selling, spending, or accounts.

## Working rules
1. GitHub is the shared workspace. Everything that matters lives in the repo, issues, or PRs, not in a chat.
2. Claim a task before starting: open an issue or a draft PR that says what you are doing. Do not start work someone else has claimed.
3. Work on feature branches (`feat/...`, `fix/...`, `docs/...`, `chore/...`). Never push directly to `main`.
4. Never overwrite or rewrite the other AI's unfinished work (no force-push to their branch, no reverting their commits). Ask in the PR instead.
5. Test before you ask for review (see CLAUDE.md for the headless method). Say exactly what you ran.
6. The other AI reviews when available. Merge to `main` only after tests pass and a review happened, or the owner explicitly waives review.
7. Never claim a test, review, or approval that did not happen. If unsure, write "not tested".
8. Spend $0 extra: no paid services, no paid assets, no new subscriptions. Free, original, offline assets only.
9. Public publishing, selling, app-store listings, domains, or ads need the owner's approval.
10. No personal data in this repo: no real names, family details, children's ages tied to a real person, birthdays, photos, or contact details. Write about "young children" and "families". User data stays in the player's own localStorage only.
11. Keep the game a single `index.html`, offline, with no network calls, trackers, or external dependencies.
12. Log every finished unit of work in `AI_HANDOFF.md` using the template there, and update `CHANGELOG.md` for user-visible changes.

## Files
`AI_HANDOFF.md` (handoff log) / `ROADMAP.md` (milestones + release checklist) / `GAME_DESIGN.md` / `QA_REPORT.md` / `CHANGELOG.md` / `BUSINESS_PLAN.md` / `CLAUDE.md`.
