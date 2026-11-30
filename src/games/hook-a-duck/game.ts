import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const CASTS = 10;
export const HOOK_TOP = 60;
export const HOOK_SPEED = 400;
export const CATCH_RADIUS = 24;
export const DOLL_SPEED = 90;
/** The numbers on the dolls' bases, shuffled at the start of each round. */
export const DOLL_VALUES = [5, 5, 5, 10, 10, 10, 20, 20, 50, 100] as const;

/** The stream is a stadium-shaped loop: two straights joined by half circles. */
export const STREAM = { cx: WIDTH / 2, cy: 280, straight: 400, radius: 110, width: 70 } as const;
const ARC = Math.PI * STREAM.radius;
export const STREAM_LENGTH = 2 * STREAM.straight + 2 * ARC;

export interface Doll {
  /** How far round the stream, from 0 to 1. */
  t: number;
  value: number;
}

export interface Hook {
  x: number;
  y: number;
  /** How low this cast goes. */
  targetY: number;
  phase: 'idle' | 'lowering' | 'raising';
  caught: Doll | null;
}

export interface Popup {
  x: number;
  y: number;
  value: number;
  age: number;
}

export interface HookADuckState {
  dolls: Doll[];
  hook: Hook;
  popups: Popup[];
  casts: number;
  score: number;
  phase: 'playing' | 'over';
}

export function createState(random: () => number = Math.random): HookADuckState {
  const values: number[] = [...DOLL_VALUES];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  const dolls = values.map((value, i) => ({ t: i / values.length, value }));
  return {
    dolls,
    hook: { x: WIDTH / 2, y: HOOK_TOP, targetY: HOOK_TOP, phase: 'idle', caught: null },
    popups: [],
    casts: CASTS,
    score: 0,
    phase: 'playing',
  };
}

/** Where a doll `t` of the way round the stream is, going clockwise from the top left. */
export function positionOnStream(t: number): { x: number; y: number } {
  const { cx, cy, straight, radius } = STREAM;
  const left = cx - straight / 2;
  const right = cx + straight / 2;
  let d = (((t % 1) + 1) % 1) * STREAM_LENGTH;
  if (d < straight) return { x: left + d, y: cy - radius };
  d -= straight;
  if (d < ARC) {
    const angle = -Math.PI / 2 + d / radius;
    return { x: right + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
  }
  d -= ARC;
  if (d < straight) return { x: right - d, y: cy + radius };
  d -= straight;
  const angle = Math.PI / 2 + d / radius;
  return { x: left + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
}

/** The doll within reach of the hook's tip, if there is one. */
export function dollAt(dolls: Doll[], x: number, y: number): Doll | undefined {
  return dolls.find((doll) => {
    const p = positionOnStream(doll.t);
    return Math.hypot(p.x - x, p.y - y) <= CATCH_RADIUS;
  });
}

/** Moves the idle hook along the rod. */
export function moveHook(state: HookADuckState, x: number): void {
  if (state.hook.phase === 'idle') state.hook.x = Math.max(0, Math.min(WIDTH, x));
}

/** Lowers the hook at `x` down to `y`. Returns false if no cast was made. */
export function cast(state: HookADuckState, x: number, y: number): boolean {
  if (state.phase !== 'playing' || state.casts === 0 || state.hook.phase !== 'idle') return false;
  moveHook(state, x);
  state.hook.targetY = Math.max(HOOK_TOP, Math.min(HEIGHT - 40, y));
  state.hook.phase = 'lowering';
  state.casts -= 1;
  return true;
}

/** Advances the game by `dt` seconds. */
export function step(state: HookADuckState, dt: number): void {
  const turn = (DOLL_SPEED * dt) / STREAM_LENGTH;
  for (const doll of state.dolls) doll.t = (doll.t + turn) % 1;

  const { hook } = state;
  if (hook.phase === 'lowering') {
    hook.y = Math.min(hook.y + HOOK_SPEED * dt, hook.targetY);
    if (hook.y === hook.targetY) {
      const doll = dollAt(state.dolls, hook.x, hook.y);
      if (doll) {
        state.dolls = state.dolls.filter((d) => d !== doll);
        hook.caught = doll;
        state.score += doll.value;
        state.popups.push({ x: hook.x, y: hook.y, value: doll.value, age: 0 });
      }
      hook.phase = 'raising';
    }
  } else if (hook.phase === 'raising') {
    hook.y = Math.max(hook.y - HOOK_SPEED * dt, HOOK_TOP);
    if (hook.y === HOOK_TOP) {
      // Float the caught doll back in on the far side of the stream.
      if (hook.caught) {
        state.dolls.push({ ...hook.caught, t: (hook.caught.t + 0.5) % 1 });
        hook.caught = null;
      }
      hook.phase = 'idle';
    }
  }

  for (const popup of state.popups) popup.age += dt;
  state.popups = state.popups.filter((p) => p.age < 1);

  if (state.casts === 0 && hook.phase === 'idle') state.phase = 'over';
}

function streamPath(ctx: CanvasRenderingContext2D) {
  const { cx, cy, straight, radius } = STREAM;
  ctx.beginPath();
  ctx.arc(cx + straight / 2, cy, radius, -Math.PI / 2, Math.PI / 2);
  ctx.arc(cx - straight / 2, cy, radius, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.closePath();
}

/** A floating Turbo Man doll, standing on its numbered base. */
function drawDoll(ctx: CanvasRenderingContext2D, x: number, y: number, value?: number) {
  const { colors } = theme;
  // Base, with the number showing once the doll is hooked.
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Red suit with a gold belt.
  ctx.fillStyle = colors.stripeA;
  ctx.fillRect(x - 8, y - 14, 16, 22);
  ctx.fillRect(x - 13, y - 12, 5, 12);
  ctx.fillRect(x + 8, y - 12, 5, 12);
  ctx.fillStyle = colors.accent;
  ctx.fillRect(x - 8, y - 2, 16, 3);
  // Helmet and visor.
  ctx.beginPath();
  ctx.arc(x, y - 21, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.water;
  ctx.fillRect(x - 6, y - 23, 12, 4);
  if (value !== undefined) {
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('small', 'bold');
    ctx.textAlign = 'center';
    ctx.fillText(String(value), x, y + 30);
  }
}

function draw(ctx: CanvasRenderingContext2D, state: HookADuckState) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  // The stream, with a wooden edge.
  streamPath(ctx);
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = STREAM.width + 12;
  ctx.stroke();
  ctx.strokeStyle = colors.water;
  ctx.lineWidth = STREAM.width;
  ctx.stroke();

  for (const doll of state.dolls) {
    const p = positionOnStream(doll.t);
    drawDoll(ctx, p.x, p.y);
  }

  // Rod, line and hook.
  const { hook } = state;
  ctx.fillStyle = colors.wood;
  ctx.fillRect(hook.x - 30, HOOK_TOP - 18, 60, 8);
  ctx.strokeStyle = colors.text;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hook.x, HOOK_TOP - 10);
  ctx.lineTo(hook.x, hook.y);
  ctx.stroke();
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(hook.x + 5, hook.y, 5, 0, Math.PI);
  ctx.stroke();
  if (hook.caught) drawDoll(ctx, hook.x, hook.y + 30, hook.caught.value);

  ctx.font = canvasFont('title', 'bold');
  ctx.textAlign = 'center';
  for (const popup of state.popups) {
    ctx.globalAlpha = 1 - popup.age;
    ctx.fillStyle = colors.accent;
    ctx.fillText(`+${popup.value}`, popup.x, popup.y - 40 - popup.age * 40);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Casts ${state.casts}/${CASTS}`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Out of casts! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const hookADuck: CarnivalGame = {
  id: 'hook-a-duck',
  name: 'Hook a Duck',
  description: 'Hook the Turbo Man dolls as they float by. The number on the base is your score.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;

    const toCanvas = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * WIDTH,
        y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
      };
    };
    const onMove = (event: PointerEvent) => moveHook(state, toCanvas(event).x);
    const onDown = (event: PointerEvent) => {
      const { x, y } = toCanvas(event);
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
        moveHook(state, x);
      } else {
        cast(state, x, y);
      }
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't teleport everything.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(hookADuck.id, state.score);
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
    };
  },
};

export default hookADuck;
