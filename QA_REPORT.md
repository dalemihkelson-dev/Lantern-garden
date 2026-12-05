# QA_REPORT.md

Date: 2026-12-05. Tester: Claude (CTO). Build: `chore/move-dev-here`. Method: headless Chrome via DevTools protocol (see CLAUDE.md). Not tested on real devices or with a real speech voice.

## Test matrix and results
| Area | Coverage | Result |
|---|---|---|
| Full games | 3 viewports (360x740, 390x800, 1024x768) x levels 1-3 x modes tap/auto/self x 1-4 players (rotated) x birthday on/off = 54 games; reduced motion on level 2 non-birthday runs | 54/54 reached the win screen; 0 JS errors; 0 horizontal or vertical page overflow; win text correct ("Everyone played great!" / "Happy birthday, <name>!") |
| Birthday date logic | same day, +3, +4, -3, -4, year wrap (Dec/Jan both ways), Feb 29 in non-leap year, no date set | all correct; default is OFF |
| Birthday dialog | open, save via UI, theme turns on, survives reload, prefilled on reopen, clear removes both, Feb 31 clamps to Feb 29 | pass |
| Dialog layout | 360x740, 390x800, 1024x768, 640x360 | fits; inputs 72px high, buttons 84px; fits at 640x360 |
| Robustness | double-clicking die and step 250+ times in tap mode | game still finishes, no errors |
| Robustness | home then restart mid-move | FAILED before fix (see finding 1), passes after |
| Tap targets | all setup and game buttons at 4 viewports | all at least 48px after fix (home/sound were 46px in compact mode) |
| Syntax | `node --check` on script | pass |

## Findings (ranked)
1. HIGH, fixed: Leaving to the menu or restarting during a move/roll let the old async turn continue and advance `S.turn`, so the next game started with the wrong player (evidence: after restart state read `turn 1` at positions 0,0). Fixed with a turn token checked after every await.
2. MEDIUM, fixed: Landscape phones 560-699px wide (e.g. 667x375) used the stacked layout; board was about 230px wide with large empty space. Now uses the side-by-side layout (board 413x278 at 667x375, 590x397 at 844x390). Still small on very short phones.
3. MEDIUM, fixed on feat/pwa-manifest: manifest, original icons, theme-color, favicon and a tiny service worker added (see PWA test below).
4. MEDIUM, open: Short landscape phones (height under about 450px): the setup screen scrolls (scroll height 553 vs 375 at 667x375), so the Play button is below the fold.
5. MEDIUM, open: Viewport disables zoom (`user-scalable=no`, `maximum-scale=1`), an accessibility concern for adults.
6. MEDIUM, open: Speech depends on `speechSynthesis`; if a device has no voice, numbers are silent (only the on-screen pop number remains). No fallback and no visible indicator.
7. LOW, open: Start tokens sit at the board's left edge (about 3px clipped in portrait with 3-4 players; fine in landscape).
8. LOW, open: In birthday mode ghost squares still slide the player back but show a cake and "Happy birthday!", which is slightly confusing about the setback.
9. LOW, open: Dialog month/day pickers are native selects (large, but the picker UI varies by device). Add real-device check.
10. LOW, favicon fixed; open:  no keyboard hints; tap on board squares in tap mode advances (intended) but is undiscoverable.
11. LOW, open: Test scripts are not yet committed to the repo.

## Not covered
Real iOS Safari and Android Chrome behaviour (audio unlock, speech voices, safe areas, notches), long-session memory, screen-reader pass, colour-contrast measurement, playtesting with actual 4-6 year olds, game-balance statistics (average game length: single player games above took about 7-16 turns in 1-2 player runs).

## Screenshots
Kept outside the repo (shared project folder) to keep the repo small: setup, birthday dialog at 390x800, 360x740, 1024x768, 640x360, theme on, landscape phone and tablet.

## PWA / offline test (feat/pwa-manifest)
Headless Chrome, repo served by `python3 -m http.server` under `/Lantern-garden/`.
- Manifest loads, `Page.getAppManifest` reports 0 errors; all 3 manifest icons and 3 head icon links return 200.
- Service worker reaches `activated`; cache `lantern-garden-v1` holds 9 files (page, manifest, icons).
- Network set offline then reload: page loads from the SW, `__lg` present, one full 2-player game finished (12 turns), 0 console/JS errors.
- Opened as `file://`: game starts, no SW registered, 0 errors. `node --check` on the script passes.
- Icon visual check: icons-preview.png (512, maskable in a circle, 192, 180 rounded, favicon 32 and SVG). Lantern sits inside the maskable safe zone.
- Not tested: real iOS/Android install, Lighthouse, update flow after a version bump on a live host.

## Privacy sweep (2026-12-05, Claude)
Current tree at `origin/main` (cache v14) checked by hand and now guarded in CI by `tests/privacy.test.cjs`:
- `index.html` has no `fetch`, XHR, beacons, sockets, cookies, IndexedDB, sessionStorage, iframes or external URLs; `sw.js` only handles same-origin GETs; the manifest has only relative paths.
- Storage goes through one helper and uses exactly `lg.stars`, `lg.bname`, `lg.bdate`.
- No hard-coded birthday dates. The birthday name is never passed to speech.
- Docs: no personal details beyond the public account name. Screenshots are not committed.
- Real requests: `tests/run.js` now records every request the browser makes (Network.requestWillBeSent) during the birthday dialog, a full game, Play again, home and clearing the birthday, and fails on anything outside the game's own files. Mutation check: a test beacon to an outside URL on Play again was caught.
- Still to do at RC: re-run this sweep on the RC commit, and the owner reviews git history (handled privately).
