import { WIDTH, WORLD_WIDTH, staticSolids, movingPlatforms, movingRect, fallingPlatforms, launchPads, crushers, crusherRect, shortcuts, spikes, lava, goal, checkpoints, shards, zoneAt, type FallingPlatform, type Rect, type Spike } from './level';

export type Shape = 'square' | 'circle' | 'triangle';
export type Status = 'ready' | 'playing' | 'paused' | 'dead' | 'won';
export const forms = {
  square: { size: 40, speed: 300, jump: 900, color: '#5166f5', label: 'Square' },
  circle: { size: 24, speed: 420, jump: 720, color: '#51c9a1', label: 'Circle' },
  triangle: { size: 45, speed: 240, jump: 1200, color: '#edb94e', label: 'Triangle' },
} as const;
export const STEP = 1 / 60;
export const BOOST_DURATION = 1.5;
export const BOOST_MULTIPLIER = 1.2;
export interface Input { left: boolean; right: boolean; jump: boolean; shape?: Shape }
export const idleInput = (): Input => ({ left: false, right: false, jump: false });
export interface Player extends Rect { vy: number; grounded: boolean; shape: Shape }
export type GameEvent = 'jump' | 'shift' | 'blocked' | 'land' | 'death' | 'win' | 'checkpoint' | 'shard' | 'boost-end' | 'launch' | 'fall' | 'shortcut';
export interface GameState {
  player: Player; camera: number; time: number; status: Status;
  coyote: number; buffer: number; attempts: number; zone: number;
  reason: string; events: GameEvent[]; checkpoint: number;
  spawn: { x: number; y: number }; boost: number; collected: Set<string>;
  falling: Map<string, number>; shortcuts: Set<string>; shortcutLabel: string;
}

export function createGame(attempts = 1): GameState {
  return { player: { x: 100, y: 410, w: 40, h: 40, vy: 0, grounded: true, shape: 'square' },
    camera: 0, time: 0, status: 'ready', coyote: 0.1, buffer: 0, attempts, zone: 0, reason: '', events: [],
    checkpoint: 0, spawn: { x: 100, y: 410 }, boost: 0, collected: new Set(),
    falling: new Map(), shortcuts: new Set(), shortcutLabel: '' };
}

export function respawnGame(previous: GameState): GameState {
  const state = createGame(previous.attempts + 1);
  state.time = previous.time;
  state.checkpoint = previous.checkpoint;
  state.spawn = { ...previous.spawn };
  state.collected = new Set(previous.collected);
  state.shortcuts = new Set(previous.shortcuts);
  state.player.x = state.spawn.x;
  state.player.y = state.spawn.y;
  state.camera = Math.max(0, state.spawn.x - 120);
  state.zone = zoneAt(state.spawn.x);
  return state;
}

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w - 0.001 && a.x + a.w > b.x + 0.001 && a.y < b.y + b.h - 0.001 && a.y + a.h > b.y + 0.001;
}

export function fallingPlatformRect(state: GameState, platform: FallingPlatform): Rect {
  const triggered = state.falling.get(platform.id);
  if (triggered === undefined) return platform;
  const fallTime = Math.max(0, state.time - triggered - platform.delay);
  return { x: platform.x, y: platform.y + .5 * platform.gravity * fallTime * fallTime, w: platform.w, h: platform.h };
}
const solidsAt = (state: GameState): Rect[] => [
  ...staticSolids,
  ...movingPlatforms.map(p => movingRect(p, state.time)),
  ...fallingPlatforms.map(p => fallingPlatformRect(state, p)).filter(p => p.y < 560),
];
type Point = [number, number];
export function playerPolygon(p: Player): Point[] {
  if (p.shape === 'triangle') return [[p.x + p.w / 2, p.y], [p.x + p.w, p.y + p.h], [p.x, p.y + p.h]];
  if (p.shape === 'circle') return Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8; return [p.x + p.w / 2 + Math.cos(a) * p.w / 2, p.y + p.h / 2 + Math.sin(a) * p.h / 2];
  });
  return [[p.x, p.y], [p.x + p.w, p.y], [p.x + p.w, p.y + p.h], [p.x, p.y + p.h]];
}

function polygonsOverlap(a: Point[], b: Point[]): boolean {
  for (const poly of [a, b]) for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], axis = [-(q[1] - p[1]), q[0] - p[0]];
    const pa = a.map(v => v[0] * axis[0] + v[1] * axis[1]), pb = b.map(v => v[0] * axis[0] + v[1] * axis[1]);
    if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false;
  }
  return true;
}

export function spikeTriangles(s: Spike): Point[][] {
  const count = Math.ceil(s.w / 18), w = s.w / count;
  return Array.from({ length: count }, (_, i) => {
    const x = s.x + i * w;
    return s.direction === 'up' ? [[x, s.y + s.h], [x + w / 2, s.y], [x + w, s.y + s.h]]
      : [[x, s.y], [x + w / 2, s.y + s.h], [x + w, s.y]];
  });
}

export function hitsSpike(p: Player): boolean {
  return spikes.some(s => overlaps(p, s) && spikeTriangles(s).some(t => polygonsOverlap(playerPolygon(p), t)));
}

export function switchShape(state: GameState, shape: Shape): boolean {
  const p = state.player;
  if (p.shape === shape) return true;
  const size = forms[shape].size;
  const next = { ...p, x: p.x + (p.w - size) / 2, y: p.y + p.h - size, w: size, h: size, shape };
  if (next.x < 0 || next.x + next.w > WORLD_WIDTH || solidsAt(state).some(s => overlaps(next, s)) || hitsSpike(next)) {
    state.events.push('blocked'); return false;
  }
  Object.assign(p, next); state.events.push('shift'); return true;
}

function die(state: GameState, reason: string) { state.status = 'dead'; state.reason = reason; state.events.push('death'); }

function move(state: GameState, dx: number, dy: number, solids: Rect[], activeCrushers: Rect[]) {
  const p = state.player;
  p.x += dx;
  for (const s of solids) if (overlaps(p, s)) {
    if (dx > 0) p.x = s.x - p.w; else if (dx < 0) p.x = s.x + s.w;
  }
  p.x = Math.max(0, Math.min(p.x, WORLD_WIDTH - p.w));
  p.y += dy;
  for (const s of solids) if (overlaps(p, s)) {
    if (dy > 0) { p.y = s.y - p.h; p.vy = 0; p.grounded = true; }
    else if (dy < 0) { p.y = s.y + s.h; p.vy = 0; }
  }
  if (hitsSpike(p) || activeCrushers.some(crusher => overlaps(p, crusher))) die(state, 'The machinery got you. Read the timing and go again.');
  else if (overlaps(p, lava) || p.y > 500) die(state, 'The floor is lava. Line up the next landing.');
}

export function step(state: GameState, input: Input, dt = STEP): void {
  state.events = [];
  if (state.status !== 'playing') return;
  state.time += dt;
  const p = state.player, wasGrounded = p.grounded;
  const previousMoving = movingPlatforms.map(platform => movingRect(platform, state.time - dt));
  const currentMoving = movingPlatforms.map(platform => movingRect(platform, state.time));
  for (let i = 0; i < previousMoving.length; i++) {
    const previous = previousMoving[i], current = currentMoving[i];
    if (p.grounded && Math.abs(p.y + p.h - previous.y) < 1 && p.x + p.w > previous.x && p.x < previous.x + previous.w) {
      p.x += current.x - previous.x; p.y += current.y - previous.y;
    }
  }
  const currentFalling = fallingPlatforms.map(platform => fallingPlatformRect(state, platform));
  const solids = [...staticSolids, ...currentMoving, ...currentFalling.filter(platform => platform.y < 560)];
  const activeCrushers = crushers.map(crusher => crusherRect(crusher, state.time));
  state.coyote = p.grounded ? 0.1 : Math.max(0, state.coyote - dt);
  state.buffer = input.jump ? 0.12 : Math.max(0, state.buffer - dt);
  if (input.shape) switchShape(state, input.shape);
  if (state.buffer > 0 && state.coyote > 0) {
    p.vy = -forms[p.shape].jump; p.grounded = false; state.buffer = 0; state.coyote = 0; state.events.push('jump');
  }
  const wasBoosted = state.boost > 0;
  state.boost = Math.max(0, state.boost - dt);
  if (wasBoosted && state.boost === 0) state.events.push('boost-end');
  const boost = state.boost > 0 ? BOOST_MULTIPLIER : 1;
  const vx = (Number(input.right) - Number(input.left)) * forms[p.shape].speed * boost;
  p.vy = Math.min(p.vy + 3600 * dt, 1400);
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(vx), Math.abs(p.vy)) * dt / 4));
  p.grounded = false;
  for (let i = 0; i < steps && state.status === 'playing'; i++) move(state, vx * dt / steps, p.vy * dt / steps, solids, activeCrushers);
  p.grounded = p.grounded && solids.some(s => Math.abs(p.y + p.h - s.y) < 0.01 && p.x + p.w > s.x && p.x < s.x + s.w);
  if (p.grounded && !wasGrounded) state.events.push('land');

  for (let i = 0; i < fallingPlatforms.length; i++) {
    const platform = currentFalling[i];
    if (platform && p.grounded && !state.falling.has(fallingPlatforms[i].id) && Math.abs(p.y + p.h - platform.y) < 1 && p.x + p.w > platform.x && p.x < platform.x + platform.w) {
      state.falling.set(fallingPlatforms[i].id, state.time); state.events.push('fall');
    }
  }
  for (const pad of launchPads) if (p.grounded && p.vy === 0 && overlaps(p, pad)) {
    p.vy = -pad.power; p.grounded = false; state.coyote = 0; state.events.push('launch'); break;
  }

  for (const shard of shards) {
    const hitbox = { x: shard.x - shard.radius, y: shard.y - shard.radius, w: shard.radius * 2, h: shard.radius * 2 };
    if (!state.collected.has(shard.id) && overlaps(p, hitbox)) {
      state.collected.add(shard.id); state.boost = BOOST_DURATION; state.events.push('shard');
    }
  }
  for (const checkpoint of checkpoints) if (checkpoint.id > state.checkpoint && overlaps(p, checkpoint)) {
    state.checkpoint = checkpoint.id; state.spawn = { x: checkpoint.spawnX, y: checkpoint.spawnY }; state.events.push('checkpoint');
  }
  for (const marker of shortcuts) {
    const usingRoute = marker.shape === 'boost' ? state.boost > 0 : p.shape === marker.shape;
    const atRouteHeight = Math.abs(p.y + p.h - marker.y) < 85;
    if (!state.shortcuts.has(marker.label) && usingRoute && atRouteHeight && Math.abs(p.x - marker.x) < 70) {
      state.shortcuts.add(marker.label); state.shortcutLabel = marker.label; state.events.push('shortcut');
    }
  }

  state.camera += 58 * dt;
  const target = p.x - WIDTH * 0.42;
  if (target > state.camera) state.camera += (target - state.camera) * (1 - Math.exp(-6.32 * dt));
  state.camera = Math.max(0, Math.min(state.camera, WORLD_WIDTH - WIDTH));
  state.zone = zoneAt(p.x);
  if (state.status !== 'playing') return;
  if (p.x + p.w < state.camera + 8) die(state, 'The edge caught up. Keep moving forward.');
  else if (overlaps(p, goal)) { state.status = 'won'; state.events.push('win'); }
}

export const progress = (state: GameState) => Math.max(0, Math.min(1, (state.player.x - 100) / (goal.x - 100)));
export function formatTime(seconds: number): string {
  const centiseconds = Math.floor(seconds * 100 + 0.00001);
  return `${Math.floor(centiseconds / 6000).toString().padStart(2, '0')}:${((centiseconds % 6000) / 100).toFixed(2).padStart(5, '0')}`;
}
