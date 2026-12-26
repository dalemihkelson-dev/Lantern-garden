# GAME_DESIGN.md

## Pillars
1. Calm and kind: soft colours, no timers, no losing, setbacks are silly (a ghost slides you back a few squares).
2. Counting is the game: each step shows a number and plays a rising tone when sound is on.
3. No reading needed: icons, audio cues, big buttons (48px or larger, mostly 72px+).
4. Phone first, one device passed around, works offline.
5. Private by design: no network, only optional local storage.

## Classic and Adventure

Classic keeps the original race. Adventure adds four discoveries to the same race, with the same players, dice, movement options and win condition. Everyone shares the discoveries for one game. Each win grows the same saved garden. Play again keeps the selected game and rotates the starting player.

The pond, gem, flower and second gem begin at stones 6, 12, 16 and 24. A lantern or ghost moves a discovery to the next free stone. Crossing a marker for the first time, including on a lantern ride, triggers its scene after movement. This lets children using two dice find everything too. Landing directly on a marker can repeat the scene without duplicating the reward.

On the first pond visit, count three to five frogs and pick the matching dots. Two misses light up the answer. No timer or penalty applies. Later visits can bring a short frog greeting. Tap the bud to open the flower. Earn the first gem by matching a character to its twin. Earn the second by completing an alternating pattern. Both puzzles highlight the correct friend after two misses. Revisiting a gem plays a chime. Home exits any scene.

## Rules
- Board: 30 numbered squares on a winding garden path. Everyone starts off the board (square 0); first to reach square 30 wins (exact roll not required; overshoot lands on 30).
- Lanterns: squares 3 (+5), 9 (+2), 13 (+6), 22 (+3). Ghosts: squares 7 (-2), 15 (-5), 20 (-3), 27 (-6). Jumps vary from 2 to 6 (owner feedback 2026-12-05: all +3/+4 felt samey); no landing square is itself special. Specials apply once per landing; no chains.
- Mix-up gardens: the Play and Play again buttons pick one of four gardens (the layout above is garden 0), based on stars won so far. Classic also adds the number of Classic games started this visit. Every garden has 4 lanterns and 4 ghosts, jumps of 2 to 6, no special landing square, a lantern within the first roll and no ghost before square 4. Average game length is within half a turn across gardens (simulated: 9.2 to 9.6 turns solo at level 1).
- Growing garden: every star won on any level plants one decoration on the board (flower, mushroom or firefly; up to 20), derived from the saved stars, so no new storage. The win screen shows the new one.
- 1-4 players, each a character (Pumpkin, Cat, Owl, Little Ghost). Turns rotate; a 1-player game is solo practice.
- Winning awards a star for the chosen level (shown up to 3 stars; 3 stars on a level highlights the next level as "ready"). Stars are saved locally.

## Levels
1. One dot die (1-6): count the dots.
2. Two dot dice (2-12): the second die is pink, so the child counts on from the first.
3. Numeral die: read the number, then move that many.

## Movement options
- Tap each step: child taps the foot button once per square.
- Auto count: the token hops and the count appears on screen.
- Count it yourself: child counts and taps the destination square; wrong taps get a gentle retry; after two misses the correct square glows.

## Birthday theme
Off by default. A player (or adult) sets month + day in the cake dialog (stored only in localStorage). Theme turns on for that day plus or minus 3 days: pink accent, bunting, balloons, cake at the finish, "Happy birthday" call-outs, and the saved name on the win screen. `#birthday` in the URL and a 2-second long-press on the title preview it.

## Open design questions
- After 20 stars the garden is full: what grows next?
- Should "Count it yourself" at level 3 offer a spoken-number hint after repeated misses?
- Which languages beyond English (voice depends on the device's speech engine)?
- Do we want a quiet mode (no voice) toggle separate from mute?
