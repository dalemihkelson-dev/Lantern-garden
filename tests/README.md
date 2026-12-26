# Tests

`node tests/run.js` drives the game in headless Chrome (Node 22+, no dependencies) and checks:

- the setup screen at 7 sizes (portrait phones, short landscape phones, tablet): every choice and Play is on screen, every target is at least 48px, nothing is under the cake button, and there's no scroll or sideways overflow
- a full game reaches the end at each size, in every counting mode, with 1 to 4 players, and with reduced motion
- win confetti is one still frame when reduced motion is on, and keeps falling when it is off
- mashing the die and the Step button, and going home mid-move, don't throw errors or leave stale turns
- the upgrade pack (two phone sizes, plus a short landscape phone with reduced motion): every garden keeps the rules and plays to the end, the Play buttons change garden, the garden grows with stars without touching the stones and stops at 20, the counting trail lights and clears, number sentences appear (and stay hidden in "Count it yourself"), each character has a voice and reactions, and sparkles are skipped with reduced motion
- the birthday theme is off by default, and `#birthday` turns it on
- every file in the `sw.js` `FILES` list exists

`node tests/upgrade.js` checks the offline upgrade path over local HTTP. It installs an "old" build (same files, cache version `v-old`) and plays it offline. Then it switches the server to the real build, makes one online visit, and checks three things: the new service worker takes over and deletes the old cache, the next load is the new build, and the new build plays offline. It catches a worker that never activates (for example, a missing `skipWaiting`). Offline phases drop requests at the origin too, so the worker can't quietly reach the network. It is a *synthetic* upgrade: the old build is today's files with a rewritten cache version, not real earlier assets, so the real prior-release check on a device (DEVICE_TEST_PLAN.md) still applies. CDP calls, worker takeover and the whole run have timeouts (15 s, 10 s, 120 s), so a broken registration fails instead of hanging CI.

For a historical upgrade check, extract the exact previous release snapshot to a separate directory and run `LG_PRIOR_BUILD=/absolute/path/to/previous/build node tests/upgrade.js` from the candidate checkout. Record both commit SHAs and cache versions. The older and candidate builds must have distinct cache versions; the runner verifies earned stars survive at the same loopback origin. This is desktop browser evidence, not an installed phone test. Without `LG_PRIOR_BUILD`, CI keeps using the synthetic old cache fixture.

`node tests/perf.js [--runs 3] [--rate 4]` is a slow-phone check: 360x740 mobile, CPU throttled 4x, a 2-player tap game at normal speed (8 turns, a lantern slide, a ghost slide, the win screen and 3 s of confetti). It records requestAnimationFrame deltas and `Performance.getMetrics` per phase and fails only if p95 frame time, the share of >50 ms frames, or main-thread busy time passes a generous budget. Headless Chrome rasterises in software, so compare runs, not absolutes. It is not part of CI (it takes about a minute per run).

`node --test tests/*.test.cjs` runs the static checks: `privacy.test.cjs` (no network calls or external URLs, only the three storage keys, no hard-coded dates) and `voice-free.test.cjs`.

The browser suite also plays Adventure from the main menu across all four gardens, checks the return to Classic and exercises seeded encounters, hints, keyboard play, timing and reduced motion. For repeatable pond tests, open `?play=adventure&seed=1` and choose Adventure. The first garden gives four frogs at stone 6. The upgrade suite finishes both games offline on the new build, then checks the saved stars and fictional birthday after another offline reload.

`node tests/adventure-perf.js` checks the pond at 8x CPU slowdown. `node tests/perf.js --runs 1` checks the regular board at 4x slowdown.

Set `CHROME=/path/to/chrome` if Chrome isn't found automatically. Set `SHOTS=folder` to save screenshots.
The same run happens on every pull request (`.github/workflows/test.yml`).

`node --test tests/integration.test.cjs` exercises extracted runtime functions with deterministic Web Audio, timer and UI stubs: opt-in audio, hidden/pagehide cancellation, duplicate loop prevention, pending resume invalidation and birthday/ordinary landing cue parity. These complement, not replace, real browser and listening tests.

Shared performance helper: `tests/studio-performance.mjs` is vendored from the private studio toolkit at the source blob documented in the module. The slow-phone check now reports p99 in addition to p95, rejects empty/invalid samples and adopts the improved Chrome startup diagnostics. Existing budget thresholds and busy-time approximation unchanged for comparability. Run `node --test tests/studio-performance.test.cjs`; actual slow-phone timings still require Chrome execution.

## Cloud CI and the portable ZIP

Every pull request, every push to `main` and every manual run (Actions > test > Run workflow) does one job on a free GitHub-hosted runner:

1. `node tools/ci-guard.mjs`: workflow lint (catches common mistakes; not a security boundary) (actions pinned to commit SHAs, top-level `permissions:`, no `pull_request_target`/`workflow_run`, no untrusted text in `run:`, no publishing commands unless the workflow is listed in `.github/publishing-allowlist.txt`, which doesn't exist here).
2. Syntax and static tests.
3. `node tools/ci-package.mjs dist`: takes the runtime file list from `sw.js` `FILES`, checks every file (exists, not empty, valid PNG with the size its name and the manifest claim, SVG has no script, no external URLs, everything `index.html` links to is precached, inline script parses), checks size budgets (index.html gzip, total, per file), then writes a reproducible ZIP (same commit, same bytes) plus `BUILD_INFO.json` (commit, cache version, sha256 of every file and of the ZIP).
4. The ZIP is unpacked and `run.js` and `upgrade.js` run against the unpacked copy, so the tests cover the exact bytes a player gets.

On a pull request the job runs twice in parallel: `head` (the exact PR commit, which makes the artifact) and `merge` (GitHub's merge of the PR into current main, to catch incompatibility with main). `tests/ci-package.test.cjs` feeds the packager broken copies (external URL, absolute/backslash/dot-segment paths, symlinks, missing or invalid manifest, wrong icon size, missing file) and checks each one fails without writing a ZIP.

Where to read results (no laptop needed): the run's job summary, and the artifact `lantern-garden-<full commit sha>` (14 days). This repo is public, so any signed-in GitHub user can download the artifact: it must never contain private data. It is not a release. You can run step 3 locally too; it says "dirty" if the runtime files don't match the commit.
