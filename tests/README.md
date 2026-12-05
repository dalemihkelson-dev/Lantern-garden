# Tests

`node tests/run.js` drives the game in headless Chrome (Node 22+, no dependencies) and checks:

- the setup screen at 7 sizes (portrait phones, short landscape phones, tablet): every choice and Play is on screen, every target is at least 48px, nothing is under the cake button, and there's no scroll or sideways overflow
- a full game reaches the end at each size, in every counting mode, with 1 to 4 players, and with reduced motion
- mashing the die and the Step button, and going home mid-move, don't throw errors or leave stale turns
- the birthday theme is off by default, and `#birthday` turns it on
- every file in the `sw.js` `FILES` list exists

`node tests/upgrade.js` checks the offline upgrade path over local HTTP. It installs an "old" build (same files, cache version `v-old`) and plays it offline. Then it switches the server to the real build, makes one online visit, and checks three things: the new service worker takes over and deletes the old cache, the next load is the new build, and the new build plays offline. It catches a worker that never activates (for example, a missing `skipWaiting`).

Set `CHROME=/path/to/chrome` if Chrome isn't found automatically. Set `SHOTS=folder` to save screenshots.
The same run happens on every pull request (`.github/workflows/test.yml`).
