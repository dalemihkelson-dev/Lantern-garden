# Real-device test plan (release checklist P0 #2)

Automated headless Chrome tests (`tests/run.js`) can't check real touch, real audio, speech voices, home-screen install, notches, or screen readers. This 15-minute pass covers those on a real phone. Record results in `QA_REPORT.md` with: date, device model, OS version, browser, and pass/fail per step, plus a photo or screenshot for any failure. Don't record anything about who played.

Open https://dalemihkelson-dev.github.io/Lantern-garden/ (online for the first visit).

## A. Install and offline (5 min)
1. Add to Home Screen: in Safari, use Share > Add to Home Screen; in Chrome, use the menu > Install app. The icon should be the lantern. **Pass** if the icon looks right and the game opens full-screen with no browser bar.
2. Close the app. Turn on airplane mode. Open it from the home screen. **Pass** if the game loads and plays offline.
3. Turn airplane mode off.

## B. Portrait play (5 min)
4. Setup: pick 2 players, level 1, "Tap each step". **Pass** if every button and Play are visible without scrolling, and nothing is hidden by the notch or the home bar.
5. Tap the die. **Pass** if you hear the roll sound. On iPhone, also check with the side mute switch both on and off, and write down what you hear.
6. Tap the footsteps button to step. **Pass** if each step says the number out loud and the voice sounds OK (note how natural it sounds, 1–5).
7. Land on a lantern (up) and a ghost (back) at least once. **Pass** if the token floats or slides and the sound plays.
8. Play to the end. **Pass** if the win screen shows, stars appear, and both buttons work.
9. Tap fast and repeatedly on the die and the footsteps button. **Pass** if the page doesn't zoom or freeze.

## C. Landscape play (3 min)
10. Rotate to landscape on the setup screen. **Pass** if every choice and Play are visible.
11. Start level 2 (two dice) with 4 players and play a few turns. **Pass** if the board, both dice, the counting circles and the footsteps button are all on screen and nothing overlaps the top bar.
12. Rotate back to portrait mid-game. **Pass** if the board redraws correctly and the tokens are in the right squares.

## D. Other modes and settings (2 min)
13. "Count it yourself": tap the wrong square twice, then the right one. **Pass** if a gentle hint ring appears after two wrong tries and the right square moves the token.
14. Tap the speaker button. **Pass** if all sound and voice stop, and the text cue still shows the words.
15. Cake button: set today's date as the birthday and enter a test name such as "Sam". **Pass** if the birthday theme shows, the win screen says "Happy birthday, Sam!", and the voice says only "Happy birthday!" Then tap the clear (✕) button and check the theme is off.

## E. Optional: screen reader (5 min)
16. Turn on VoiceOver (iOS) or TalkBack (Android). Swipe through setup. **Pass** if each button reads a name, plus "selected" for chosen options. On the board, ghost and lantern squares should read, e.g., "Square 7, ghost, back 2" (needs PR #18).

## Devices wanted before RC (Dec 28)
- At least one iPhone (Safari) and one Android phone (Chrome), both in portrait and landscape.
- A tablet if available.
