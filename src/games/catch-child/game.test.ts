import { describe, expect, it } from 'vitest';
import { theme } from '../../carnival';
import {
  CHILD_RADIUS,
  PLAYER_HALF_WIDTH,
  PLAYER_Y,
  POINTS_PER_CATCH,
  ROUND_SECONDS,
  createState,
  dropChild,
  isCaught,
  movePlayer,
  step,
} from './game';

const { width: WIDTH } = theme.canvas;

describe('catch the child', () => {
  it('starts a full round with no score and no children', () => {
    const state = createState();
    expect(state.timeLeft).toBe(ROUND_SECONDS);
    expect(state.score).toBe(0);
    expect(state.children).toHaveLength(0);
    expect(state.phase).toBe('playing');
  });

  it('keeps Turbo Man on the screen', () => {
    const state = createState();
    movePlayer(state, -100);
    expect(state.playerX).toBe(PLAYER_HALF_WIDTH);
    movePlayer(state, WIDTH + 100);
    expect(state.playerX).toBe(WIDTH - PLAYER_HALF_WIDTH);
    movePlayer(state, 300);
    expect(state.playerX).toBe(300);
  });

  it('drops children from the top of the screen', () => {
    const state = createState();
    state.untilNextChild = 0;
    step(state, 0, () => 0.5);
    expect(state.children).toHaveLength(1);
    expect(state.children[0].y).toBeLessThan(0);
    expect(state.children[0].x).toBe(WIDTH / 2);
  });

  it('scores a child that lands in Turbo Man’s arms', () => {
    const state = createState();
    state.untilNextChild = Infinity;
    state.children = [{ x: state.playerX + 10, y: PLAYER_Y - CHILD_RADIUS - 1, speed: 100 }];
    step(state, 0.05);
    expect(state.score).toBe(POINTS_PER_CATCH);
    expect(state.caught).toBe(1);
    expect(state.children).toHaveLength(0);
  });

  it('counts a child that falls past Turbo Man as dropped, with no points', () => {
    const state = createState();
    state.untilNextChild = Infinity;
    state.children = [{ x: state.playerX + 200, y: PLAYER_Y, speed: 100 }];
    for (let i = 0; i < 20; i++) step(state, 0.05);
    expect(state.score).toBe(0);
    expect(state.dropped).toBe(1);
    expect(state.children).toHaveLength(0);
  });

  it('tells a catch from a miss', () => {
    const x = WIDTH / 2;
    expect(isCaught({ x, y: PLAYER_Y, speed: 0 }, x)).toBe(true);
    expect(isCaught({ x: x + PLAYER_HALF_WIDTH + CHILD_RADIUS, y: PLAYER_Y, speed: 0 }, x)).toBe(
      false,
    );
    expect(isCaught({ x, y: 100, speed: 0 }, x)).toBe(false);
  });

  it('drops children faster later in the round', () => {
    const state = createState();
    const early = dropChild(state, () => 0);
    state.timeLeft = 1;
    const late = dropChild(state, () => 0);
    expect(late.speed).toBeGreaterThan(early.speed);
  });

  it('ends the round when time runs out', () => {
    const state = createState();
    state.timeLeft = 0.04;
    step(state, 0.05);
    expect(state.timeLeft).toBe(0);
    expect(state.phase).toBe('over');
    expect(state.children).toHaveLength(0);
  });

  it('stops moving and scoring once the round is over', () => {
    const state = createState();
    state.phase = 'over';
    state.children = [{ x: state.playerX, y: PLAYER_Y, speed: 0 }];
    step(state, 0.05);
    movePlayer(state, 100);
    expect(state.score).toBe(0);
    expect(state.playerX).toBe(WIDTH / 2);
  });
});
