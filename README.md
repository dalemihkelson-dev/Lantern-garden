# Lantern Garden

A gentle counting board game for little kids and their families. Roll a big dot die, count the steps, and race through a friendly night-time garden: lanterns float you ahead, silly ghosts slide you back.

Choose **Classic** for the original race or **Adventure** to count frogs, match twins, grow a flower and finish a picture pattern. Everyone shares the discoveries. Both games add stars to the same garden.

- 1 to 4 players on one phone or tablet, taking turns
- Three counting levels: one dot die, two dot dice, then numerals
- Visual counting cues, soft sound effects, optional woodland music and ambience, big buttons
- Supports offline play on the standalone site after caching; saves stars and optional birthday settings locally when browser storage is available
- Optional birthday theme: set a date in the cake dialog and the garden gets party decorations for that day and 3 days either side

**Play:** https://dalemihkelson-dev.github.io/Lantern-garden/

Tip: open the link on your phone and choose "Add to Home Screen" to play it like an app.

## For grown-ups
- **No ads, no accounts, no sign-in, no purchases.** There is nothing to buy and nothing to sign up for.
- **Offline play is supported on the standalone site after caching.** The game uses files from this same site, and its offline helper may refresh those files when connected. No third-party requests are needed by the game itself.
- **Game progress and birthday settings are stored locally.** The game saves only three things, in the browser's own storage on your device: stars earned per level, and, if you set them, a birthday name and date. Clearing the browser's site data removes them.
- **No tracking or analytics in the game itself.** Hosting platforms may have their own privacy practices.

(Checked against the code on 2026-12-05: no third-party requests in the game page; the offline helper fetches same-origin assets. Game storage is limited to the keys `lg.stars`, `lg.bname` and `lg.bdate`.)

## Project docs
AGENTS.md (team rules), CLAUDE.md (testing notes), GAME_DESIGN.md, QA_REPORT.md, ROADMAP.md (release checklist), AI_HANDOFF.md, CHANGELOG.md, BUSINESS_PLAN.md.
