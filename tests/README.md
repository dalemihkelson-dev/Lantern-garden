# Tests

`node tests/run.js` drives the game in headless Chrome (Node 22+, no dependencies) and checks:

- the setup screen at 7 sizes (portrait phones, short landscape phones, tablet): every choice and Play is on screen, every target is at least 48px, nothing is under the cake button, and there's no scroll or sideways overflow
- a full game reaches the end at each size, in every counting mode, with 1 to 4 players, and with reduced motion
- win confetti is one still frame when reduced motion is on, and keeps falling when it is off
- mashing the die and the Step button, and going home mid-move, don't throw errors or leave stale turns
- the birthday theme is off by default, and `#birthday` turns it on
- every file in the `sw.js` `FILES` list exists

`node tests/upgrade.js` checks the offline upgrade path over local HTTP. It installs an "old" build (same files, cache version `v-old`) and plays it offline. Then it switches the server to the real build, makes one online visit, and checks three things: the new service worker takes over and deletes the old cache, the next load is the new build, and the new build plays offline. It catches a worker that never activates (for example, a missing `skipWaiting`). Offline phases drop requests at the origin too, so the worker can't quietly reach the network. It is a *synthetic* upgrade: the old build is today's files with a rewritten cache version, not real earlier assets, so the real prior-release check on a device (DEVICE_TEST_PLAN.md) still applies. CDP calls, worker takeover and the whole run have timeouts (15 s, 10 s, 120 s), so a broken registration fails instead of hanging CI.

For a historical upgrade check, extract the exact previous release snapshot to a separate directory and run `LG_PRIOR_BUILD=/absolute/path/to/previous/build node tests/upgrade.js` from the candidate checkout. Record both commit SHAs and cache versions. The older and candidate builds must have distinct cache versions; the runner verifies earned stars survive at the same loopback origin. This is desktop browser evidence, not an installed phone test. Without `LG_PRIOR_BUILD`, CI keeps using the synthetic old cache fixture.

`node tests/perf.js [--runs 3] [--rate 4]` is a slow-phone check: 360x740 mobile, CPU throttled 4x, a 2-player tap game at normal speed (8 turns, a lantern slide, a ghost slide, the win screen and 3 s of confetti). It records requestAnimationFrame deltas and `Performance.getMetrics` per phase and fails only if p95 frame time, the share of >50 ms frames, or main-thread busy time passes a generous budget. Headless Chrome rasterises in software, so compare runs, not absolutes. It is not part of CI (it takes about a minute per run).

`node --test tests/*.test.cjs` runs the static checks: `privacy.test.cjs` (no network calls or external URLs, only the three storage keys, no hard-coded dates) and `voice-free.test.cjs`.

Set `CHROME=/path/to/chrome` if Chrome isn't found automatically. Set `SHOTS=folder` to save screenshots.
The same run happens on every pull request (`.github/workflows/test.yml`).

`node --test tests/integration.test.cjs` exercises extracted runtime functions with deterministic Web Audio, timer and UI stubs: opt-in audio, hidden/pagehide cancellation, duplicate loop prevention, pending resume invalidation and birthday/ordinary landing cue parity. These complement, not replace, real browser and listening tests.

Shared performance helper: `tests/studio-performance.mjs` is vendored from the private studio toolkit at the source blob documented in the module. The slow-phone check now reports p99 in addition to p95, rejects empty/invalid samples and adopts the improved Chrome startup diagnostics. Existing budget thresholds and busy-time approximation unchanged for comparability. Run `node --test tests/studio-performance.test.cjs`; actual slow-phone timings still require Chrome execution.
