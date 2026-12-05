# Lantern Garden

A gentle counting board game for little kids and their families. Roll a big dot die, count the steps, and race through a friendly night-time garden: lanterns float you ahead, silly ghosts slide you back.

- 1 to 4 players on one phone or tablet, taking turns
- Three counting levels: one dot die, two dot dice, then numerals
- Spoken numbers, soft sounds, big buttons, no reading needed
- Works offline; stores nothing except stars and an optional birthday name and date on your own device (never sent anywhere)
- Optional birthday theme: set a date in the cake dialog and the garden gets party decorations for that day and 3 days either side

**Play:** https://dalemihkelson-dev.github.io/Lantern-garden/

Tip: open the link on your phone and choose "Add to Home Screen" to play it like an app.

## For grown-ups
- **No ads, no accounts, no sign-in, no purchases.** There is nothing to buy and nothing to sign up for.
- **No internet needed after the first visit.** The whole game is one page that makes no network requests. The only extra files are the icon, the install manifest and a small offline helper, all from this same site.
- **Nothing leaves the device.** The game saves only three things, in the browser's own storage on your device: stars earned per level, and, if you set them, a birthday name and date. Clearing the browser's site data removes them.
- **No tracking or analytics** of any kind.

(Checked against the code on 2026-12-05: no external URLs, no `fetch` or other network calls, and storage limited to the keys `lg.stars`, `lg.bname` and `lg.bdate`.)

## Project docs
AGENTS.md (team rules), CLAUDE.md (testing notes), GAME_DESIGN.md, QA_REPORT.md, ROADMAP.md (release checklist), AI_HANDOFF.md, CHANGELOG.md, BUSINESS_PLAN.md.
