import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const ROUND_SECONDS = 30;
export const POINTS_PER_CATCH = 10;
export const PLAYER_Y = HEIGHT - 70;
export const PLAYER_HALF_WIDTH = 36;
export const PLAYER_SPEED = 420;
export const CHILD_RADIUS = 14;
/** Seconds between children at the start and at the end of a round. */
const SPAWN_START = 1.1;
const SPAWN_END = 0.45;
const FALL_START = 120;
const FALL_END = 260;
const GROUND_Y = HEIGHT - 40;

export interface Child {
  x: number;
  y: number;
  /** Pixels per second, downwards. */
  speed: number;
}

export interface Pop {
  x: number;
  y: number;
  age: number;
  caught: boolean;
}

export interface CatchChildState {
  /** Turbo Man's centre. */
  playerX: number;
  children: Child[];
  pops: Pop[];
  timeLeft: number;
  untilNextChild: number;
  score: number;
  caught: number;
  dropped: number;
  phase: 'playing' | 'over';
}

export function createState(): CatchChildState {
  return {
    playerX: WIDTH / 2,
    children: [],
    pops: [],
    timeLeft: ROUND_SECONDS,
    untilNextChild: 0.5,
    score: 0,
    caught: 0,
    dropped: 0,
    phase: 'playing',
  };
}

/** How far through the round we are, from 0 at the start to 1 at the end. */
function progress(state: CatchChildState): number {
  return 1 - state.timeLeft / ROUND_SECONDS;
}

/** Puts Turbo Man at `x`, kept on the screen. */
export function movePlayer(state: CatchChildState, x: number): void {
  if (state.phase !== 'playing') return;
  state.playerX = Math.min(Math.max(x, PLAYER_HALF_WIDTH), WIDTH - PLAYER_HALF_WIDTH);
}

/** A child is caught when it reaches Turbo Man's arms while above them. */
export function isCaught(child: Child, playerX: number): boolean {
  return (
    child.y + CHILD_RADIUS >= PLAYER_Y &&
    child.y - CHILD_RADIUS <= PLAYER_Y &&
    Math.abs(child.x - playerX) <= PLAYER_HALF_WIDTH + CHILD_RADIUS / 2
  );
}

/** Drops a new child at the top, at a random spot, falling faster as the round goes on. */
export function dropChild(state: CatchChildState, random: () => number = Math.random): Child {
  const t = progress(state);
  const child = {
    x: CHILD_RADIUS + random() * (WIDTH - CHILD_RADIUS * 2),
    y: -CHILD_RADIUS,
    speed: FALL_START + (FALL_END - FALL_START) * t,
  };
  state.children.push(child);
  return child;
}

/** Advances the game by `dt` seconds. `random` picks where each child drops. */
export function step(state: CatchChildState, dt: number, random: () => number = Math.random): void {
  for (const pop of state.pops) pop.age += dt;
  state.pops = state.pops.filter((p) => p.age < 0.5);
  if (state.phase !== 'playing') return;

  state.timeLeft = Math.max(state.timeLeft - dt, 0);

  state.untilNextChild -= dt;
  if (state.untilNextChild <= 0 && state.timeLeft > 0) {
    dropChild(state, random);
    state.untilNextChild = SPAWN_START + (SPAWN_END - SPAWN_START) * progress(state);
  }

  const falling: Child[] = [];
  for (const child of state.children) {
    child.y += child.speed * dt;
    if (isCaught(child, state.playerX)) {
      state.score += POINTS_PER_CATCH;
      state.caught += 1;
      state.pops.push({ x: child.x, y: child.y, age: 0, caught: true });
    } else if (child.y - CHILD_RADIUS > GROUND_Y) {
      state.dropped += 1;
      state.pops.push({ x: child.x, y: GROUND_Y, age: 0, caught: false });
    } else {
      falling.push(child);
    }
  }
  state.children = falling;

  if (state.timeLeft === 0) {
    state.phase = 'over';
    state.children = [];
  }
}

function drawChild(ctx: CanvasRenderingContext2D, child: Child) {
  const { colors } = theme;
  // Arms up, as if waving for a Turbo Man doll.
  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(child.x - 6, child.y + 4);
  ctx.lineTo(child.x - 14, child.y - 12);
  ctx.moveTo(child.x + 6, child.y + 4);
  ctx.lineTo(child.x + 14, child.y - 12);
  ctx.stroke();
  ctx.fillStyle = colors.stripeA;
  ctx.fillRect(child.x - 8, child.y, 16, 16);
  ctx.fillStyle = colors.stripeB;
  ctx.beginPath();
  ctx.arc(child.x, child.y - 6, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawTurboMan(ctx: CanvasRenderingContext2D, x: number) {
  const { colors } = theme;
  const y = PLAYER_Y;
  // Jet pack.
  ctx.fillStyle = colors.surface;
  ctx.fillRect(x - 24, y + 6, 48, 30);
  // Arms out to catch.
  ctx.fillStyle = colors.water;
  ctx.fillRect(x - PLAYER_HALF_WIDTH, y, PLAYER_HALF_WIDTH * 2, 8);
  // Body, belt and legs.
  ctx.fillRect(x - 14, y, 28, 30);
  ctx.fillStyle = colors.accent;
  ctx.fillRect(x - 14, y + 22, 28, 6);
  ctx.fillStyle = colors.stripeA;
  ctx.fillRect(x - 14, y + 30, 11, 26);
  ctx.fillRect(x + 3, y + 30, 11, 26);
  // Helmet with its gold crest.
  ctx.fillStyle = colors.water;
  ctx.beginPath();
  ctx.arc(x, y - 12, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.accent;
  ctx.fillRect(x - 3, y - 30, 6, 14);
  ctx.fillStyle = colors.stripeB;
  ctx.fillRect(x - 8, y - 14, 16, 5);
}

function draw(ctx: CanvasRenderingContext2D, state: CatchChildState) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Parade bunting.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.beginPath();
    ctx.moveTo(i * stripe, 0);
    ctx.lineTo((i + 1) * stripe, 0);
    ctx.lineTo((i + 0.5) * stripe, 28);
    ctx.fill();
  }

  // Christmas lights along the parade route.
  ctx.fillStyle = colors.accent;
  for (let x = 20; x < WIDTH; x += 40) {
    ctx.beginPath();
    ctx.arc(x, 44 + (x % 80 === 20 ? 4 : 0), 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = colors.wood;
  ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);

  for (const child of state.children) drawChild(ctx, child);
  drawTurboMan(ctx, state.playerX);

  ctx.textAlign = 'center';
  ctx.font = canvasFont('small', 'bold');
  for (const pop of state.pops) {
    ctx.globalAlpha = 1 - pop.age / 0.5;
    ctx.fillStyle = pop.caught ? colors.accent : colors.danger;
    const text = pop.caught ? `+${POINTS_PER_CATCH}` : 'Oops!';
    ctx.fillText(text, pop.x, pop.y - 20 - pop.age * 40);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 14);
  ctx.textAlign = 'right';
  ctx.fillText(`Time ${Math.ceil(state.timeLeft)}s`, WIDTH - 16, HEIGHT - 14);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`It's Turbo Time! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText(
      `${state.caught} caught, ${state.dropped} dropped. Click to play again`,
      WIDTH / 2,
      HEIGHT / 2 + 40,
    );
  }
}

export const catchChild: CarnivalGame = {
  id: 'catch-child',
  name: 'Catch the Child',
  description:
    'Fly as Turbo Man and catch the children falling from the parade before time runs out.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    const keys = { left: false, right: false };

    const toCanvasX = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return ((event.clientX - rect.left) / rect.width) * WIDTH;
    };
    const onMove = (event: PointerEvent) => movePlayer(state, toCanvasX(event));
    const onDown = (event: PointerEvent) => {
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
      }
      movePlayer(state, toCanvasX(event));
    };
    const onKey = (event: KeyboardEvent) => {
      const down = event.type === 'keydown';
      if (event.key === 'ArrowLeft' || event.key === 'a') keys.left = down;
      else if (event.key === 'ArrowRight' || event.key === 'd') keys.right = down;
      else return;
      event.preventDefault();
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't teleport everything.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      const direction = Number(keys.right) - Number(keys.left);
      if (direction !== 0) movePlayer(state, state.playerX + direction * PLAYER_SPEED * dt);
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(catchChild.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  },
};

export default catchChild;
