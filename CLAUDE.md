# CLAUDE.md: notes for Claude (CTO)

Read AGENTS.md first. This file only adds Claude-specific details. Codex runs executable regression tests too; check its results on the PR (by SHA) before repeating a run.

## Constraints
- The whole game is one file: `index.html` (inline CSS, SVG, JS). No build step, no dependencies, no network requests.
- Only browser storage allowed: `localStorage` keys `lg.stars`, `lg.bname`, `lg.bdate`. Everything must work if storage is unavailable.
- Phone first (portrait 360x740 and up), also landscape phone and tablet/desktop. Touch targets at least 48px; no text needed to play.
- Sound is WebAudio plus `speechSynthesis`; both are optional enhancements and must fail silently.
- Birthday theme is off by default; no dates are hard-coded. The player sets a date in the cake dialog (stored locally); theme is on for that day plus or minus 3 days. `#birthday` in the URL and a 2-second title long-press toggle it for preview.

## Files, icons and releasing (PWA)
- The game is still self-contained in `index.html`; `manifest.webmanifest`, `sw.js`, `favicon.svg` and `icons/` only add install and offline support. All paths are relative (the site lives under `/Lantern-garden/`).
- **Every release that changes any cached file must bump `CACHE_VERSION` in `sw.js`** (e.g. "v1" to "v2"). Otherwise players with the old cache keep seeing the old game until the background refresh lands (one extra visit). Bumping deletes old caches on activate. If you add a new file or icon, also add it to `FILES` in `sw.js`.
- Icons: `icons/icon.svg` is the source (content inside the maskable safe zone). Regenerate PNGs by rendering it in headless Chrome at exact size (img at NxN in a blank page, `--screenshot --window-size=N,N`).
- SW test: serve the repo's parent dir with a `Lantern-garden` symlink via `python3 -m http.server`, check `navigator.serviceWorker.ready`, then `Network.emulateNetworkConditions` offline, reload, and play.

## Headless testing (no playwright)
The committed runner is `node tests/run.js` (see tests/README.md); CI runs it on every PR. Add a check there for every bug you fix. The steps below describe how it works.
1. Launch `/usr/bin/google-chrome --headless=new --no-sandbox --remote-debugging-port=<port> --user-data-dir=<tmp> about:blank`.
2. Connect to the page's DevTools WebSocket from node (Node 22 has a global `WebSocket`). Use `Emulation.setDeviceMetricsOverride` for viewport (360x740, 390x800, 1024x768, 667x375), `Emulation.setEmulatedMedia` for `prefers-reduced-motion`, `Runtime.evaluate` to drive the game, `Page.captureScreenshot` for images.
3. Debug hook `window.__lg` exposes `S` (state), `startGame`, `roll`, `tapStep`, `tapSquare`, `forceBirthday`, `bday`, `bdayDate(date, month, day)`, `PT`, `GARDENS`, `setGarden(n)` (only the Play buttons change garden; `startGame` keeps the current one), `gardenSpots`, `grown`, `VOICE`. Set `__lg.S.fast = true` to skip animation delays.
4. Drive loop: while `S.phase !== "won"`: phase `roll` -> `__lg.roll()`; `tap` -> `__lg.tapStep()`; `self` -> `__lg.tapSquare(min(30, pos + S.value))`. Fail on a 60s timeout, an 8s stall, any `Runtime.exceptionThrown`, or horizontal/vertical overflow.
5. Check syntax cheaply: extract the `<script>` body and run `node --check`.

## Style
Small, surgical diffs. Keep kid-facing text minimal and friendly. Respect reduced motion. Avoid flashing. Note what you tested in AI_HANDOFF.md.
