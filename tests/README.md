# Tests

`node tests/run.js` drives the game in headless Chrome (Node 22+, no dependencies) and checks:

- the setup screen at 7 sizes (portrait phones, short landscape phones, tablet): every choice and Play is on screen, every target is at least 48px, nothing is under the cake button, and there's no scroll or sideways overflow
- a full game reaches the end at each size, in every counting mode, with 1 to 4 players, and with reduced motion
- mashing the die and the Step button, and going home mid-move, don't throw errors or leave stale turns
- the birthday theme is off by default, and `#birthday` turns it on
- every file in the `sw.js` `FILES` list exists

`node tests/upgrade.js` checks the offline upgrade path over local HTTP. It installs an "old" build (same files, cache version `v-old`) and plays it offline. Then it switches the server to the real build, makes one online visit, and checks three things: the new service worker takes over and deletes the old cache, the next load is the new build, and the new build plays offline. It catches a worker that never activates (for example, a missing `skipWaiting`). Offline phases drop requests at the origin too, so the worker can't quietly reach the network. It is a *synthetic* upgrade: the old build is today's files with a rewritten cache version, not real earlier assets, so the real prior-release check on a device (DEVICE_TEST_PLAN.md) still applies. CDP calls, worker takeover and the whole run have timeouts (15 s, 10 s, 120 s), so a broken registration fails instead of hanging CI.

`node --test tests/*.test.cjs` runs the static checks: `privacy.test.cjs` (no network calls or external URLs, only the three storage keys, no hard-coded dates) and `voice-free.test.cjs`.

The same run also checks the opt-in adventure prototype (`?play=adventure`): with the flag absent, mystery squares are not marked and landing on them does not open anything; with the flag, a fixed seed table picks treasure, a flower tap, a frog peek, or count-the-frogs, including a gentle miss and a reduced-motion finish.

`node tests/adventure-perf.js` is the 8x slow-phone frame check for count-the-frogs (not part of CI). `node tests/perf.js` on the `perf/slow-phone` branch is the 4x check for the ordinary board; it is not in this branch.

Set `CHROME=/path/to/chrome` if Chrome isn't found automatically. Set `SHOTS=folder` to save screenshots.
The same run happens on every pull request (`.github/workflows/test.yml`).
