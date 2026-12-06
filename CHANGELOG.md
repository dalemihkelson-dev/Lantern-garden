# CHANGELOG

## Unreleased (confetti and app icons)
- The win celebration respects reduced motion: one still shower of confetti instead of a moving one. When motion is allowed, the pieces still fall, and the drawing stops after a few seconds.
- The two 512px home-screen icons are much smaller (about 141 KB down to about 44 KB each). The lantern looks the same.

## Unreleased (fair rematches, cache v9)
- "Play again" lets the next player go first, so the same player doesn't always start.

## Unreleased (restart isolation, cache v8)
- Fix: leaving or restarting during a dice roll, a Step/tap-a-square wait, or a lantern/ghost animation no longer lets the old turn move tokens in the new game.

## Unreleased (branch feat/pwa-manifest)
- Installable: web app manifest, original lantern app icon (192, 512, maskable 512, apple-touch 180, favicon 32 + SVG), theme-color and iOS web-app meta tags. Add to Home Screen now gives a proper icon and full-screen standalone mode.
- Offline: tiny service worker (`sw.js`) precaches the game, manifest and icons (cache-first, refreshed in the background). Registered only over http(s); `index.html` still works as a single file opened directly.

## Unreleased (branch chore/move-dev-here)
- Birthday theme is off by default. Player can set a birthday (month + day) in the cake dialog; stored only in localStorage; theme on for that day plus or minus 3 days. Removed all hard-coded dates. `#birthday` and title long-press preview kept.
- Fix: leaving or restarting a game mid-move no longer skips the first player of the next game.
- Layout: short landscape phones (width 560px and up) now use the board-left / die-right layout.
- Compact-mode home and sound buttons enlarged to 52px.
- Docs added: AGENTS, CLAUDE, AI_HANDOFF, ROADMAP, GAME_DESIGN, QA_REPORT, CHANGELOG, BUSINESS_PLAN.

## Earlier (before moving to this repo)
- First playable build: 30-square lantern/ghost board, 1-4 players, four characters, three counting levels (one dot die, two dot dice, numerals), three modes (tap each step, auto count, count it yourself), spoken numbers, WebAudio sounds, saved stars, win celebration.
- Layout polish for portrait phones and landscape tablets; reduced-motion support.
