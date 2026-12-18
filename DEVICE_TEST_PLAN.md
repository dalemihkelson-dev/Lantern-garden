# Real-device test plan (release checklist P0 #2)

Automated headless Chrome tests (`tests/run.js`) can't check real touch, audible sound effects/music, home-screen install, notches, or screen readers. This pass covers those on a real phone. Allow about 30 minutes per phone plus time to switch preview builds. Record results in `QA_REPORT.md` with: date, device model, OS version, browser, the **build tested** (exact commit SHA, `CACHE_VERSION` from `sw.js`, and approved preview origin), and pass, fail or **not run** for each step, plus a screenshot for any failure. Use only made-up names, don't record anything about who played, and crop or redact screenshots that show anything personal.

Test the candidate via an approved, access-restricted HTTPS preview on the exact commit under review. For Android-only QA, a private USB-forwarded loopback preview is also acceptable if Chrome offers genuine app installation and the game opens offline after disconnecting USB. Do not count an ordinary home-screen shortcut as an install. Record the preview URL and verify the commit and cache against the build record. Do not assume reloading the public site selects the draft. Steps E–F are **required before RC**.

## A. Install, offline, and same-origin upgrade
1. Add to Home Screen: in Safari, use Share > Add to Home Screen; in Chrome, use the menu > Install app. The icon should be the lantern. Open from the icon once while online and let setup finish loading before switching offline. **Pass** if the icon looks right and the game opens full-screen with no browser bar.
2. Close the app. Turn on airplane mode. Open it from the home screen. **Pass** if the game loads and plays offline.
3. Turn airplane mode off.
3b. **Same-origin upgrade (separate from the fresh-install check above):** Use a clean test device/browser profile or separate approved test origin with no prior candidate install. First serve the production baseline at the preview’s origin and app path. At the time of writing this is `6a4192a` (v17); confirm the deployed SHA and cache at test time. If devices may still have the historical v14 app (`a9ba23e`), repeat with that baseline in a separate clean profile or approved test origin and record each result separately. Install it, then open **from the home-screen icon** while online and earn a star inside that installed app. Record the star total for the chosen level. Then replace the baseline with the candidate at the same origin and app path without clearing site data or reinstalling. Open from the existing home-screen icon online, allow the update to load, then close and reopen. **Pass** if the ♪ Sound settings button now appears, the earlier star total is unchanged, and reopening from that same icon in airplane mode lets you play. If available, confirm the recorded cache name with a remote inspector; it is not required to check on the phone. Record the actual cache version and verify the hosted manifest keeps the baseline’s directory launch identity. The reviewed #55/#60 stack uses `./` for the hosted manifest and rewrites only the itch ZIP manifest to `./index.html`. Verify the actual candidate and packaged artifact separately; the intermediate #55 manifest is not the hosted expectation. If the existing icon fails or prompts for a new install, record that result without reinstalling. If the host cannot swap both versions in place, mark the upgrade **not run**.

## B. Portrait play (5 min)
4. Setup: pick 2 players, level 1, "Tap each step". **Pass** if every button, including ♪ Sound settings and Play, is reachable without scrolling or overlap and not hidden by the notch or home bar. On the smallest phone available, open ♪, move the sliders, close it, and confirm focus returns to ♪.
5. With media volume up, Sound effects enabled, the game unmuted and (on iPhone) Silent Mode off, tap the die. **Pass** if the roll sound is audible. On iPhone repeat with Silent Mode on, record whether the sound plays, and restore the original setting; silence with Silent Mode on alone is not a failure.
6. Tap the footsteps button to step. **Pass** if each step shows the correct visual count and plays a short tone with Sound effects enabled. Automatic game narration should not speak. Assistive technology is checked separately in F.
7. Land on a lantern (up) and a ghost (back) at least once. **Pass** if the token floats or slides and the sound plays.
8. Play to the end. **Pass** if the win screen shows, stars appear, and both buttons work.
9. Tap fast and repeatedly on the die and the footsteps button. **Pass** if the page doesn't zoom or freeze.

## C. Landscape play (3 min)
10. Rotate to landscape on the setup screen. **Pass** if choices, Play and ♪ remain visible without overlap, and the sound dialog, sliders, Done and return focus work in landscape.
11. Start level 2 (two dice) with 4 players and play a few turns. **Pass** if the board, both dice, the counting circles and the footsteps button are all on screen and nothing overlaps the top bar.
12. Rotate back to portrait mid-game. **Pass** if the board redraws correctly and the tokens are in the right squares.

## D. Other modes and settings (2 min)
13. "Count it yourself": tap the wrong square twice, then the right one. **Pass** if a gentle hint ring appears after two wrong tries and the right square moves the token.
14. On a fresh session, verify Music and Woodland ambience default to off. In Sound settings, enable each separately and check that it plays when a game starts. Tap Mute during a multi-note effect: **pass** if all audio stops while visual counting cues continue. Unmute, then background and reopen the game; audio should not resume until the next game interaction. Back to start must not carry over old effects or music.
15. Cake button: set today's date as the birthday and enter a made-up test name such as "Sam". **Pass** if the birthday theme shows, the win screen says "Happy birthday, Sam!", and there is no automatic spoken message. With birthday mode on, land on a lantern (cake/celebration cue) and a ghost ("Boo!" and ghost cue, not a birthday cue). Check audible cues with Sound effects on. Then tap the clear (✕) button and check the theme is off.
15b. **Reduce Motion:** enable iOS Reduce Motion or Android Remove animations and play to a win. Firefly drift should stop. Record win confetti separately: on #52 at `f3a4eb9` it still animates; a single still shower is expected only if a later reviewed confetti change is included and recorded in the exact build. Restore the device’s prior setting.

## E. Restart in the middle of a move (5 min, release-critical)
16. During the dice shuffle, tap Home (⌂), then start a new game right away. **Pass** if every token is back at the start, the die shows a fresh face, and the first player takes the first turn, still correct 3 seconds later, after the old animation would have finished.
17. Land on a lantern or ghost square. While the token is floating or sliding, tap Home and start again. **Pass** if the same holds as in step 16.
18. Repeat step 17, rotating the phone right after starting the new game.

## F. Screen reader (5 min, required on at least one device)
19. Turn on VoiceOver (iOS) or TalkBack (Android). Swipe through setup. **Pass** if each button reads a name, plus "selected" for chosen options. Open ♪ and check the dialog and each slider are announced, Done is reachable, and focus returns to ♪. On the board, ghost and lantern squares should read, e.g., "Square 7, ghost, back 2" (PR #18, merged).

## Not covered by this pass
Long random games, every special square, and level 3 numerals are covered by the automated runner (`tests/run.js`). Note any step you skipped as **not run**, not as passed.

## Devices wanted before RC (Dec 28)
- At least one iPhone (Safari) and one Android phone (Chrome), both in portrait and landscape.
- A tablet if available.
