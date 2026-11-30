# Catch the Child

It's the end of the Christmas parade, and the children are falling from the
float. Fly as Turbo Man and catch as many as you can before time runs out.

## How to play

- Move the mouse (or press the left and right arrow keys, or `A` and `D`) to move
  Turbo Man along the bottom of the screen.
- Children drop from the top at random spots. Get under one so it lands in
  Turbo Man's arms.
- Children fall faster, and more often, as the round goes on.
- The round lasts 30 seconds. Click on the game over screen to play again.

## Scoring

Each child you catch scores 10 points. A child that reaches the ground is
dropped and scores nothing, but it doesn't cost you points either.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `movePlayer`, `dropChild`,
  `isCaught`, `step`) and the `catchChild` entry, the default export the
  midway finds.
- `game.test.ts`: tests for the game logic.
