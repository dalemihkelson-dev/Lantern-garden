# CLAUDE.md: notes for Claude (CTO)

Read AGENTS.md first. This file only adds Claude-specific details.

## Constraints
- The whole game is one file: `index.html` (inline CSS, SVG, JS). No build step, no dependencies, no network requests.
- Only browser storage allowed: `localStorage` keys `lg.stars`, `lg.bname`, `lg.bdate`. Everything must work if storage is unavailable.
- Phone first (portrait 360x740 and up), also landscape phone and tablet/desktop. Touch targets at least 48px; no text needed to play.
- Sound is WebAudio plus `speechSynthesis`; both are optional enhancements and must fail silently.
- Birthday theme is off by default; no dates are hard-coded. The player sets a date in the cake dialog (stored locally); theme is on for that day plus or minus 3 days. `#birthday` in the URL and a 2-second title long-press toggle it for preview.

## Headless testing (no playwright)
1. Launch `/usr/bin/google-chrome --headless=new --no-sandbox --remote-debugging-port=<port> --user-data-dir=<tmp> about:blank`.
2. Connect to the page's DevTools WebSocket from node (Node 22 has a global `WebSocket`). Use `Emulation.setDeviceMetricsOverride` for viewport (360x740, 390x800, 1024x768, 667x375), `Emulation.setEmulatedMedia` for `prefers-reduced-motion`, `Runtime.evaluate` to drive the game, `Page.captureScreenshot` for images.
3. Debug hook `window.__lg` exposes `S` (state), `startGame`, `roll`, `tapStep`, `tapSquare`, `forceBirthday`, `bday`, `bdayDate(date, month, day)`, `PT`. Set `__lg.S.fast = true` to skip animation delays.
4. Drive loop: while `S.phase !== "won"`: phase `roll` -> `__lg.roll()`; `tap` -> `__lg.tapStep()`; `self` -> `__lg.tapSquare(min(30, pos + S.value))`. Fail on a 60s timeout, an 8s stall, any `Runtime.exceptionThrown`, or horizontal/vertical overflow.
5. Check syntax cheaply: extract the `<script>` body and run `node --check`.

## Style
Small, surgical diffs. Keep kid-facing text minimal and friendly. Respect reduced motion. Avoid flashing. Note what you tested in AI_HANDOFF.md.
