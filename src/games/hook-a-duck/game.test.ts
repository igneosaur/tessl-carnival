import { describe, expect, it } from 'vitest';
import {
  CASTS,
  DOLL_VALUES,
  HOOK_TOP,
  STREAM,
  cast,
  createState,
  dollAt,
  moveHook,
  positionOnStream,
  step,
} from './game';

const TOP_OF_STREAM = { x: STREAM.cx, y: STREAM.cy - STREAM.radius };

describe('hook a duck', () => {
  it('starts with every cast, no score and one doll per number', () => {
    const state = createState();
    expect(state.casts).toBe(CASTS);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.dolls.map((d) => d.value).sort((a, b) => a - b)).toEqual(
      [...DOLL_VALUES].sort((a, b) => a - b),
    );
  });

  it('loops the stream back to where it started', () => {
    const start = positionOnStream(0);
    const end = positionOnStream(1);
    expect(end.x).toBeCloseTo(start.x);
    expect(end.y).toBeCloseTo(start.y);
    expect(positionOnStream(0.5).y).toBeCloseTo(STREAM.cy + STREAM.radius);
  });

  it('uses one cast per cast and cannot cast while the hook is down', () => {
    const state = createState();
    expect(cast(state, 400, 300)).toBe(true);
    expect(state.casts).toBe(CASTS - 1);
    expect(cast(state, 400, 300)).toBe(false);
    expect(state.casts).toBe(CASTS - 1);
  });

  it('cannot cast once the casts run out', () => {
    const state = createState();
    state.casts = 0;
    expect(cast(state, 400, 300)).toBe(false);
  });

  it('only moves the hook along the rod while it is idle', () => {
    const state = createState();
    moveHook(state, 200);
    expect(state.hook.x).toBe(200);
    cast(state, 300, 300);
    moveHook(state, 600);
    expect(state.hook.x).toBe(300);
  });

  it('scores the number on the base of a hooked doll', () => {
    const state = createState();
    state.dolls = [{ t: 0.25, value: 50 }];
    const p = positionOnStream(0.25);
    cast(state, p.x, p.y);
    state.hook.y = state.hook.targetY - 1;
    step(state, 0.01);
    expect(state.score).toBe(50);
    expect(state.hook.caught?.value).toBe(50);
    expect(state.dolls).toHaveLength(0);
    expect(state.hook.phase).toBe('raising');
  });

  it('scores nothing when the hook lands on open water', () => {
    const state = createState();
    state.dolls = [];
    cast(state, TOP_OF_STREAM.x, TOP_OF_STREAM.y);
    step(state, 1);
    expect(state.score).toBe(0);
    expect(state.hook.phase).toBe('raising');
  });

  it('floats a caught doll back onto the stream once the hook is up', () => {
    const state = createState();
    state.dolls = [];
    state.hook = {
      x: 400,
      y: HOOK_TOP + 1,
      targetY: 300,
      phase: 'raising',
      caught: { t: 0, value: 10 },
    };
    step(state, 0.1);
    expect(state.hook.phase).toBe('idle');
    expect(state.hook.caught).toBeNull();
    expect(state.dolls).toEqual([{ t: 0.5, value: 10 }]);
  });

  it('ends the round when the last cast is reeled in', () => {
    const state = createState();
    state.dolls = [];
    state.casts = 1;
    cast(state, TOP_OF_STREAM.x, TOP_OF_STREAM.y);
    step(state, 1);
    expect(state.phase).toBe('playing');
    step(state, 1);
    expect(state.phase).toBe('over');
    expect(cast(state, 400, 300)).toBe(false);
  });

  it('reaches a doll near the hook tip and misses one out of reach', () => {
    const dolls = [{ t: 0, value: 5 }];
    const p = positionOnStream(0);
    expect(dollAt(dolls, p.x + 10, p.y + 10)).toBe(dolls[0]);
    expect(dollAt(dolls, p.x + 60, p.y)).toBeUndefined();
  });
});
