# GAME_DESIGN.md

## Pillars
1. Calm and kind: soft colours, no timers, no losing, setbacks are silly (a ghost slides you back a few squares).
2. Counting is the game: every move is counted aloud, one number per step.
3. No reading needed: icons, voice, big buttons (48px or larger, mostly 72px+).
4. Phone first, one device passed around, works offline.
5. Private by design: no network, only optional local storage.

## Rules
- Board: 30 numbered squares on a winding garden path. Everyone starts off the board (square 0); first to reach square 30 wins (exact roll not required; overshoot lands on 30).
- Lanterns: squares 3 (+5), 9 (+2), 13 (+6), 22 (+3). Ghosts: squares 7 (-2), 15 (-5), 20 (-3), 27 (-6). Jumps vary from 2 to 6 (owner feedback 2026-12-05: all +3/+4 felt samey); no landing square is itself special. Specials apply once per landing; no chains.
- 1-4 players, each a character (Pumpkin, Cat, Owl, Little Ghost). Turns rotate; a 1-player game is solo practice.
- Winning awards a star for the chosen level (shown up to 3 stars; 3 stars on a level highlights the next level as "ready"). Stars are saved locally.

## Levels
1. One dot die (1-6): count the dots.
2. Two dot dice (2-12): the second die is pink, so the child counts on from the first.
3. Numeral die: read the number, then move that many.

## Modes
- Tap each step: child taps the foot button once per square.
- Auto count: the token hops and the voice counts.
- Count it yourself: child counts and taps the destination square; wrong taps get a gentle retry; after two misses the correct square glows.

## Birthday theme
Off by default. A player (or adult) sets month + day in the cake dialog (stored only in localStorage). Theme turns on for that day plus or minus 3 days: pink accent, bunting, balloons, cake at the finish, "Happy birthday" call-outs, and the saved name on the win screen. `#birthday` in the URL and a 2-second long-press on the title preview it.

## Adventure prototype (opt-in, not in the Dec 28 release)
Off unless the page is opened with `?play=adventure`. Optional `&seed=` (default 1) makes the surprises repeatable. No new saved data.

Mystery squares, none of them lanterns or ghosts: 6 pond, 12 and 24 a shiny stone, 16 a flower. Landing on the pond is count-the-frogs about one visit in three, otherwise the frogs only peek. The stone and the flower always do their small surprise. Lantern and ghost slides still do not chain onto a mystery square.

Count the frogs: frogs appear on lily pads one at a time, with the same rising count tone as a step. The child taps the die face with that many dots. A miss only asks them to look again; after two misses the right face glows, the same hint as "count it yourself". There is no timer, no lost star, and the moment ends on the happy chime. It pauses while the tab is hidden, and with reduced motion the frogs stay still and the sparkles stay off. One animation loop runs only while the pond is open, with at most eight sparkles.

## Open design questions
- Should lantern/ghost squares differ per level, or is one fixed board fine?
- Is a 3-star cap per level the right goal, or should there be collectibles (e.g. lantern garden that grows with stars)?
- Should "Count it yourself" at level 3 offer a spoken-number hint after repeated misses?
- Which languages beyond English (voice depends on the device's speech engine)?
- Do we want a quiet mode (no voice) toggle separate from mute?
