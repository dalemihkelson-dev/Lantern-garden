# Tests

`node tests/run.js` drives the game in headless Chrome (Node 22+, no dependencies) and checks:

- the setup screen at 7 sizes (portrait phones, short landscape phones, tablet): every choice and Play is on screen, every target is at least 48px, nothing is under the cake button, and there's no scroll or sideways overflow
- a full game reaches the end at each size, in every counting mode, with 1 to 4 players, and with reduced motion
- mashing the die and the Step button, and going home mid-move, don't throw errors or leave stale turns
- the birthday theme is off by default, and `#birthday` turns it on
- every file in the `sw.js` `FILES` list exists

`node --test tests/*.test.cjs` runs the static checks: `privacy.test.cjs` (no network calls or external URLs, only the three storage keys, no hard-coded dates) and `voice-free.test.cjs`.

Set `CHROME=/path/to/chrome` if Chrome isn't found automatically. Set `SHOTS=folder` to save screenshots.
The same run happens on every pull request (`.github/workflows/test.yml`).
