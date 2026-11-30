# Hook a Duck

Turbo Man dolls, the must-have toy from Jingle All the Way, float round a
stream in a loop. Hook them as they pass.

## How to play

- Move the mouse left and right to slide the hook along the rod.
- Click to lower the hook down to where you clicked. If a doll is under the hook
  when it gets there, it's caught and reeled up.
- You have 10 casts. The round ends when the last cast is reeled in.
- Click again on the game over screen to play another round.

## Scoring

Each doll has a number on its base, hidden until you hook it. That number is
what it scores. The ten dolls carry 5, 5, 5, 10, 10, 10, 20, 20, 50 and 100,
shuffled at the start of every round. A caught doll floats back in on the far
side of the stream, so it can be caught again.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `positionOnStream`, `moveHook`,
  `cast`, `step`, `dollAt`) and the `hookADuck` entry, the default export the
  midway finds.
- `game.test.ts`: tests for the game logic.
