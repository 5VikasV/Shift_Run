import { describe, expect, it } from 'vitest';
import { BOOST_DURATION, BOOST_MULTIPLIER, createGame, fallingPlatformRect, formatTime, hitsSpike, idleInput, respawnGame, step, switchShape } from '../src/game';
import { checkpoints, crusherRect, crushers, fallingPlatforms, goal, launchPads, movingPlatforms, movingRect, shards, shortcuts, solids, spikes, tunnels, zoneAt } from '../src/level';

const playing = () => { const state = createGame(); state.status = 'playing' as const; return state; };

describe('expanded campaign simulation', () => {
  it('freezes outside active play and starts grounded', () => {
    const state = createGame();
    for (const status of ['ready', 'paused', 'dead', 'won'] as const) {
      state.status = status; step(state, { ...idleInput(), right: true, jump: true });
      expect(state.player.x).toBe(100); expect(state.time).toBe(0);
    }
  });

  it('moves, jumps once, and preserves foot position when shifting', () => {
    const state = playing(); step(state, { ...idleInput(), right: true, jump: true });
    expect(state.player.x).toBeCloseTo(105); expect(state.player.y).toBeLessThan(410);
    const velocity = state.player.vy; step(state, { ...idleInput(), jump: true });
    expect(state.player.vy).toBeGreaterThan(velocity);
    const feet = state.player.y + state.player.h;
    expect(switchShape(state, 'circle')).toBe(true);
    expect(state.player.y + state.player.h).toBeCloseTo(feet);
  });

  it('rejects expansion inside a circle tunnel', () => {
    const tunnel = tunnels[0], state = playing();
    Object.assign(state.player, { x: tunnel.x + 20, y: tunnel.y + 4, w: 24, h: 24, shape: 'circle' });
    expect(switchShape(state, 'square')).toBe(false);
    expect(state.events).toContain('blocked');
  });

  it('uses deterministic moving platform paths', () => {
    const platform = movingPlatforms[0];
    expect(movingRect(platform, 0).x).toBeCloseTo(movingRect(platform, platform.period).x);
    expect(movingRect(platform, 0).y).toBeCloseTo(movingRect(platform, platform.period).y);
    expect(movingRect(platform, platform.period / 4)).not.toEqual(movingRect(platform, 0));
  });

  it('uses the visible spike polygons for collision', () => {
    const spike = spikes[0], state = playing();
    Object.assign(state.player, { shape: 'circle', x: spike.x + spike.w / 2 - 12, y: spike.y - 8, w: 24, h: 24 });
    expect(hitsSpike(state.player)).toBe(true);
    state.player.y = spike.y - 30; expect(hitsSpike(state.player)).toBe(false);
  });

  it('collects each shard once and applies a 20% temporary boost', () => {
    const shard = shards[0], state = playing();
    Object.assign(state.player, { x: shard.x - 10, y: shard.y - 10, w: 24, h: 24, shape: 'circle', grounded: false });
    step(state, idleInput());
    expect(state.events).toContain('shard'); expect(state.boost).toBeCloseTo(BOOST_DURATION);
    expect(state.collected.has(shard.id)).toBe(true); expect(BOOST_MULTIPLIER).toBe(1.2);
    step(state, idleInput()); expect(state.events).not.toContain('shard');
  });

  it('activates checkpoints and preserves time and progress on respawn', () => {
    const checkpoint = checkpoints[0], state = playing(); state.time = 31;
    Object.assign(state.player, { x: checkpoint.x + 5, y: checkpoint.y + 20 });
    step(state, idleInput());
    expect(state.checkpoint).toBe(1); expect(state.events).toContain('checkpoint');
    state.status = 'dead'; state.collected.add(shards[0].id);
    const next = respawnGame(state);
    expect(next.time).toBeGreaterThan(31); expect(next.checkpoint).toBe(1);
    expect(next.player.x).toBe(checkpoint.spawnX); expect(next.collected.has(shards[0].id)).toBe(true);
    expect(next.boost).toBe(0); expect(next.status).toBe('ready');
  });

  it('manual restart creates a clean run', () => {
    const state = createGame(4);
    expect(state.attempts).toBe(4); expect(state.checkpoint).toBe(0);
    expect(state.collected.size).toBe(0); expect(state.time).toBe(0);
  });

  it('loses to lava and to the pressure edge with distinct messages', () => {
    const lava = playing(); Object.assign(lava.player, { x: 850, y: 430, vy: 200 });
    step(lava, idleInput()); expect(lava.status).toBe('dead'); expect(lava.reason).toContain('lava');
    const edge = playing(); edge.camera = 170; step(edge, idleInput());
    expect(edge.status).toBe('dead'); expect(edge.reason).toContain('edge');
  });

  it('finishes only at the physical gate and freezes final time', () => {
    const state = playing(); Object.assign(state.player, { x: goal.x + 5, y: goal.y + 10 }); state.camera = goal.x - 500;
    step(state, { ...idleInput(), right: true }); expect(state.status).toBe('won');
    const final = state.time; step(state, idleInput()); expect(state.time).toBe(final);
  });

  it('maps all five sector boundaries and formats long times', () => {
    expect([0, 6_000, 12_000, 18_000, 24_000].map(zoneAt)).toEqual([0, 1, 2, 3, 4]);
    expect(formatTime(301.239)).toBe('05:01.23'); expect(solids.length).toBeGreaterThan(75);
  });

  it('launches from pads and drops triggered platforms', () => {
    const pad = launchPads[0], state = playing();
    Object.assign(state.player, { x: pad.x + 10, y: pad.y - 12, w: 24, h: 24, shape: 'circle', grounded: true, vy: 0 });
    step(state, idleInput());
    expect(state.events).toContain('launch'); expect(state.player.vy).toBeLessThan(-1000);
    const falling = fallingPlatforms[0];
    const drop = playing();
    Object.assign(drop.player, { x: falling.x + 20, y: falling.y - 24, w: 24, h: 24, shape: 'circle', grounded: true, vy: 0 });
    step(drop, idleInput());
    expect(drop.events).toContain('fall'); expect(drop.falling.has(falling.id)).toBe(true);
    drop.time += falling.delay + 1;
    expect(fallingPlatformRect(drop, falling).y).toBeGreaterThan(falling.y);
    drop.status = 'dead'; expect(respawnGame(drop).falling.size).toBe(0);
  });

  it('animates crushers deterministically', () => {
    const crusher = crushers[0];
    expect(crusherRect(crusher, 0).x).toBeCloseTo(crusherRect(crusher, crusher.period).x);
    expect(crusherRect(crusher, 0).y).toBeCloseTo(crusherRect(crusher, crusher.period).y);
    expect(crusherRect(crusher, crusher.period / 4)).not.toEqual(crusherRect(crusher, 0));
  });

  it('discovers shortcuts only in the required form', () => {
    const route = shortcuts[0], wrong = playing();
    Object.assign(wrong.player, { x: route.x, y: route.y - 40, w: 40, h: 40, shape: 'square', grounded: false });
    step(wrong, idleInput()); expect(wrong.events).not.toContain('shortcut');
    const right = playing();
    Object.assign(right.player, { x: route.x, y: route.y - 45, w: 45, h: 45, shape: 'triangle', grounded: false });
    step(right, idleInput()); expect(right.events).toContain('shortcut'); expect(right.shortcuts.has(route.label)).toBe(true);
  });
});
