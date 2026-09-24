export interface Rect { x: number; y: number; w: number; h: number }
export interface Spike extends Rect { direction: 'up' | 'down' }
export interface Zone { start: number; name: string; subtitle: string; color: string; background: string; accent: string; difficulty: number; motif: 'yard' | 'switch' | 'kinetic' | 'vertical' | 'final' }
export interface MovingPlatform extends Rect { id: string; axis: 'x' | 'y'; range: number; period: number; phase: number }
export interface FallingPlatform extends Rect { id: string; delay: number; gravity: number }
export interface LaunchPad extends Rect { id: string; power: number }
export interface Crusher extends Rect { id: string; axis: 'x' | 'y'; range: number; period: number; phase: number }
export interface Checkpoint extends Rect { id: number; spawnX: number; spawnY: number }
export interface Shard { id: string; x: number; y: number; radius: number }
export interface ShortcutMarker { x: number; y: number; label: string; shape: 'circle' | 'triangle' | 'boost' }
export interface Landmark { x: number; y: number; type: 'tower' | 'crane' | 'gear' | 'lift' | 'arena'; label: string }

export const WIDTH = 900;
export const HEIGHT = 500;
export const WORLD_WIDTH = 30_000;

export const zones: Zone[] = [
  { start: 0, name: 'LAUNCH YARD', subtitle: 'Learn the rhythm.', color: '#86a7ff', background: '#dce7ff', accent: '#5166f5', difficulty: 1, motif: 'yard' },
  { start: 6_000, name: 'SWITCHWORKS', subtitle: 'The course starts lying.', color: '#75d5ad', background: '#d9f3e6', accent: '#1b9c73', difficulty: 2, motif: 'switch' },
  { start: 12_000, name: 'KINETIC CANYON', subtitle: 'Nothing stays put.', color: '#b79ae6', background: '#e9def7', accent: '#7551b8', difficulty: 3, motif: 'kinetic' },
  { start: 18_000, name: 'VERTICAL DISTRICT', subtitle: 'Climb fast or fall far.', color: '#f0bc5f', background: '#f7e8c9', accent: '#c77a20', difficulty: 4, motif: 'vertical' },
  { start: 24_000, name: 'FINAL CIRCUIT', subtitle: 'Every trick. No mercy.', color: '#ff8c76', background: '#f8d9d2', accent: '#cf4938', difficulty: 5, motif: 'final' },
];

export const zoneAt = (x: number) => {
  for (let i = zones.length - 1; i >= 0; i--) if (x >= zones[i].start) return i;
  return 0;
};

// Every platform is placed deliberately. Wide lower platforms form the readable
// route; narrow upper platforms create faster form-specific shortcuts.
export const platforms: Rect[] = [
  // 01 — Launch Yard: the original opening, expanded into a complete introduction.
  { x: 0, y: 450, w: 520, h: 50 }, { x: 480, y: 385, w: 360, h: 115 },
  { x: 900, y: 315, w: 320, h: 20 }, { x: 1280, y: 380, w: 380, h: 120 },
  { x: 1720, y: 300, w: 420, h: 20 }, { x: 2200, y: 235, w: 300, h: 20 },
  { x: 2560, y: 350, w: 420, h: 150 }, { x: 3040, y: 400, w: 500, h: 100 },
  { x: 3600, y: 330, w: 340, h: 20 }, { x: 4000, y: 260, w: 320, h: 20 },
  { x: 4380, y: 340, w: 400, h: 160 }, { x: 4840, y: 290, w: 460, h: 20 },
  { x: 5360, y: 380, w: 640, h: 120 },
  // Launch Yard shortcut: triangle can hold the upper line.
  { x: 2690, y: 205, w: 120, h: 14 }, { x: 2920, y: 145, w: 130, h: 14 },
  { x: 3200, y: 190, w: 150, h: 14 },

  // 02 — Switchworks: a deliberate sequence of shape-change decisions.
  { x: 6000, y: 390, w: 500, h: 110 }, { x: 6560, y: 320, w: 340, h: 20 },
  { x: 6960, y: 230, w: 300, h: 20 }, { x: 7320, y: 370, w: 440, h: 130 },
  { x: 7820, y: 300, w: 350, h: 20 }, { x: 8230, y: 210, w: 300, h: 20 },
  { x: 8590, y: 350, w: 420, h: 150 }, { x: 9070, y: 285, w: 300, h: 20 },
  { x: 9430, y: 400, w: 500, h: 100 }, { x: 9990, y: 320, w: 360, h: 20 },
  { x: 10410, y: 250, w: 320, h: 20 }, { x: 10790, y: 350, w: 450, h: 150 },
  { x: 11300, y: 290, w: 520, h: 20 }, { x: 11880, y: 385, w: 620, h: 115 },
  // Circle-only lower shortcut beneath the shape chain.
  { x: 7440, y: 438, w: 210, h: 12 }, { x: 7700, y: 438, w: 210, h: 12 },

  // 03 — Kinetic Canyon: solid rests between moving and falling beats.
  { x: 12000, y: 390, w: 450, h: 110 }, { x: 12520, y: 330, w: 360, h: 20 },
  { x: 12940, y: 400, w: 420, h: 100 }, { x: 13420, y: 280, w: 330, h: 20 },
  { x: 13810, y: 350, w: 450, h: 150 }, { x: 14320, y: 230, w: 320, h: 20 },
  { x: 14690, y: 390, w: 470, h: 110 }, { x: 15220, y: 310, w: 360, h: 20 },
  { x: 15640, y: 380, w: 430, h: 120 }, { x: 16130, y: 260, w: 320, h: 20 },
  { x: 16510, y: 340, w: 460, h: 160 }, { x: 17030, y: 210, w: 330, h: 20 },
  { x: 17420, y: 360, w: 500, h: 140 }, { x: 17980, y: 300, w: 520, h: 20 },
  // Boost shortcut through the canyon roofline.
  { x: 14920, y: 155, w: 105, h: 12 }, { x: 15120, y: 120, w: 105, h: 12 },
  { x: 15340, y: 150, w: 105, h: 12 },

  // 04 — Vertical District: alternating climbs and controlled drops.
  { x: 18000, y: 400, w: 500, h: 100 }, { x: 18560, y: 340, w: 380, h: 20 },
  { x: 19000, y: 280, w: 300, h: 20 }, { x: 19360, y: 210, w: 280, h: 20 },
  { x: 19700, y: 320, w: 420, h: 180 }, { x: 20180, y: 250, w: 350, h: 20 },
  { x: 20590, y: 180, w: 320, h: 20 }, { x: 20970, y: 320, w: 450, h: 180 },
  { x: 21480, y: 380, w: 480, h: 120 }, { x: 22020, y: 300, w: 340, h: 20 },
  { x: 22420, y: 220, w: 320, h: 20 }, { x: 22800, y: 340, w: 460, h: 160 },
  { x: 23320, y: 270, w: 400, h: 20 }, { x: 23780, y: 390, w: 720, h: 110 },
  // Triangle elevator bypass.
  { x: 21630, y: 205, w: 115, h: 12 }, { x: 21860, y: 145, w: 115, h: 12 },
  { x: 22100, y: 115, w: 150, h: 12 },

  // 05 — Final Circuit: recognizable pieces return in faster combinations.
  { x: 24000, y: 390, w: 500, h: 110 }, { x: 24560, y: 320, w: 350, h: 20 },
  { x: 24970, y: 240, w: 330, h: 20 }, { x: 25360, y: 360, w: 450, h: 140 },
  { x: 25870, y: 290, w: 320, h: 20 }, { x: 26250, y: 210, w: 300, h: 20 },
  { x: 26610, y: 340, w: 420, h: 160 }, { x: 27090, y: 270, w: 300, h: 20 },
  { x: 27450, y: 400, w: 500, h: 100 }, { x: 28010, y: 330, w: 340, h: 20 },
  { x: 28410, y: 255, w: 300, h: 20 }, { x: 28770, y: 180, w: 260, h: 20 },
  { x: 29090, y: 320, w: 340, h: 180 }, { x: 29490, y: 390, w: 510, h: 110 },
  // Final risky line, reachable with boost or precise triangle movement.
  { x: 27620, y: 245, w: 110, h: 12 }, { x: 27850, y: 185, w: 110, h: 12 },
  { x: 28100, y: 145, w: 120, h: 12 },
];

export const tunnels: Rect[] = [
  { x: 1810, y: 269, w: 235, h: 31 }, { x: 7910, y: 269, w: 190, h: 31 },
  { x: 10100, y: 289, w: 180, h: 31 }, { x: 14780, y: 359, w: 250, h: 31 },
  { x: 21060, y: 289, w: 270, h: 31 }, { x: 25920, y: 259, w: 210, h: 31 },
  { x: 27540, y: 369, w: 300, h: 31 },
];

export const roofs: Rect[] = tunnels.map(t => ({ x: t.x, y: t.y - 13, w: t.w, h: 13 }));

export const movingPlatforms: MovingPlatform[] = [
  { id: 'yard-crane', x: 3380, y: 245, w: 130, h: 16, axis: 'y', range: 65, period: 3.8, phase: .1 },
  { id: 'switch-shuttle-a', x: 8750, y: 235, w: 120, h: 16, axis: 'x', range: 85, period: 3.2, phase: .25 },
  { id: 'switch-lift-b', x: 11140, y: 205, w: 115, h: 16, axis: 'y', range: 65, period: 3.7, phase: .55 },
  { id: 'canyon-lift-a', x: 13280, y: 310, w: 120, h: 16, axis: 'y', range: 90, period: 3.5, phase: .05 },
  { id: 'canyon-shuttle-b', x: 14190, y: 195, w: 120, h: 16, axis: 'x', range: 95, period: 2.9, phase: .4 },
  { id: 'canyon-lift-c', x: 15990, y: 210, w: 120, h: 16, axis: 'y', range: 95, period: 3.1, phase: .7 },
  { id: 'district-elevator', x: 20820, y: 245, w: 125, h: 16, axis: 'y', range: 105, period: 3.9, phase: .2 },
  { id: 'district-shuttle-a', x: 21810, y: 215, w: 110, h: 16, axis: 'x', range: 90, period: 2.8, phase: .65 },
  { id: 'district-lift-b', x: 22710, y: 215, w: 110, h: 16, axis: 'y', range: 90, period: 2.55, phase: .1 },
  { id: 'district-shuttle-c', x: 23480, y: 190, w: 105, h: 16, axis: 'x', range: 75, period: 2.4, phase: .4 },
  { id: 'final-shuttle', x: 27290, y: 205, w: 120, h: 16, axis: 'x', range: 80, period: 2.6, phase: .5 },
  { id: 'final-lift-a', x: 24820, y: 175, w: 105, h: 16, axis: 'y', range: 95, period: 2.5, phase: .1 },
  { id: 'final-shuttle-b', x: 25710, y: 200, w: 105, h: 16, axis: 'x', range: 100, period: 2.15, phase: .7 },
  { id: 'final-lift-c', x: 28680, y: 135, w: 100, h: 16, axis: 'y', range: 105, period: 2.1, phase: .35 },
  { id: 'final-shuttle-d', x: 29380, y: 245, w: 100, h: 16, axis: 'x', range: 75, period: 1.9, phase: .8 },
];

export const fallingPlatforms: FallingPlatform[] = [
  { id: 'switch-fake-safe', x: 9720, y: 285, w: 100, h: 14, delay: .8, gravity: 430 },
  { id: 'fall-a', x: 13690, y: 220, w: 105, h: 14, delay: .55, gravity: 520 },
  { id: 'fall-b', x: 14540, y: 315, w: 105, h: 14, delay: .5, gravity: 560 },
  { id: 'fall-c', x: 16360, y: 205, w: 105, h: 14, delay: .45, gravity: 600 },
  { id: 'district-fall-a', x: 18870, y: 250, w: 100, h: 14, delay: .55, gravity: 590 },
  { id: 'district-fall-b', x: 20390, y: 175, w: 100, h: 14, delay: .48, gravity: 620 },
  { id: 'district-fall-c', x: 21720, y: 245, w: 100, h: 14, delay: .42, gravity: 650 },
  { id: 'district-fall-d', x: 23180, y: 245, w: 100, h: 14, delay: .38, gravity: 690 },
  { id: 'fall-final', x: 26890, y: 235, w: 110, h: 14, delay: .4, gravity: 620 },
  { id: 'final-fall-a', x: 24790, y: 215, w: 100, h: 14, delay: .4, gravity: 680 },
  { id: 'final-fall-b', x: 25690, y: 255, w: 95, h: 14, delay: .34, gravity: 720 },
  { id: 'final-fall-c', x: 26480, y: 170, w: 95, h: 14, delay: .3, gravity: 750 },
  { id: 'final-fall-d', x: 27910, y: 155, w: 95, h: 14, delay: .27, gravity: 790 },
  { id: 'final-fall-e', x: 28890, y: 145, w: 90, h: 14, delay: .24, gravity: 820 },
];

export const launchPads: LaunchPad[] = [
  { id: 'yard-pad', x: 3220, y: 388, w: 70, h: 12, power: 1120 },
  { id: 'switch-pad', x: 7540, y: 358, w: 72, h: 12, power: 1260 },
  { id: 'canyon-pad', x: 14810, y: 378, w: 72, h: 12, power: 1300 },
  { id: 'district-pad', x: 19860, y: 308, w: 72, h: 12, power: 1220 },
  { id: 'final-pad', x: 27610, y: 388, w: 72, h: 12, power: 1360 },
];

export const crushers: Crusher[] = [
  { id: 'switch-warning', x: 10910, y: 45, w: 72, h: 110, axis: 'y', range: 70, period: 4.2, phase: .4 },
  { id: 'crusher-a', x: 12780, y: 60, w: 75, h: 155, axis: 'y', range: 115, period: 2.8, phase: .15 },
  { id: 'crusher-b', x: 15470, y: 45, w: 78, h: 145, axis: 'y', range: 125, period: 2.5, phase: .65 },
  { id: 'crusher-c', x: 20280, y: 40, w: 82, h: 135, axis: 'y', range: 90, period: 3.1, phase: .35 },
  { id: 'district-crusher-b', x: 21870, y: 35, w: 78, h: 145, axis: 'y', range: 120, period: 2.55, phase: .7 },
  { id: 'district-crusher-c', x: 23150, y: 35, w: 80, h: 145, axis: 'y', range: 125, period: 2.25, phase: .15 },
  { id: 'crusher-final', x: 28270, y: 40, w: 78, h: 140, axis: 'y', range: 105, period: 2.35, phase: .8 },
  { id: 'final-crusher-a', x: 25520, y: 35, w: 76, h: 140, axis: 'y', range: 115, period: 2.15, phase: .2 },
  { id: 'final-crusher-b', x: 26410, y: 30, w: 78, h: 125, axis: 'y', range: 75, period: 1.95, phase: .65 },
  { id: 'final-crusher-c', x: 27490, y: 35, w: 80, h: 145, axis: 'y', range: 165, period: 2.05, phase: .05 },
  { id: 'final-crusher-d', x: 29270, y: 30, w: 82, h: 145, axis: 'y', range: 130, period: 1.8, phase: .45 },
];

export const spikes: Spike[] = [
  { x: 2380, y: 220, w: 55, h: 15, direction: 'up' },
  { x: 4120, y: 245, w: 65, h: 15, direction: 'up' }, { x: 7020, y: 215, w: 65, h: 15, direction: 'up' },
  { x: 8330, y: 195, w: 60, h: 15, direction: 'up' }, { x: 9150, y: 270, w: 65, h: 15, direction: 'up' },
  { x: 12210, y: 375, w: 65, h: 15, direction: 'up' }, { x: 13920, y: 335, w: 65, h: 15, direction: 'up' },
  { x: 12620, y: 315, w: 55, h: 15, direction: 'up' }, { x: 13570, y: 265, w: 60, h: 15, direction: 'up' },
  { x: 15310, y: 295, w: 60, h: 15, direction: 'up' }, { x: 17120, y: 195, w: 65, h: 15, direction: 'up' },
  { x: 18670, y: 325, w: 65, h: 15, direction: 'up' }, { x: 19420, y: 195, w: 65, h: 15, direction: 'up' },
  { x: 20410, y: 235, w: 55, h: 15, direction: 'up' }, { x: 20740, y: 165, w: 60, h: 15, direction: 'up' },
  { x: 22210, y: 285, w: 60, h: 15, direction: 'up' }, { x: 22500, y: 205, w: 65, h: 15, direction: 'up' },
  { x: 23090, y: 325, w: 60, h: 15, direction: 'up' }, { x: 24650, y: 305, w: 65, h: 15, direction: 'up' },
  { x: 25200, y: 225, w: 55, h: 15, direction: 'up' }, { x: 26080, y: 275, w: 60, h: 15, direction: 'up' },
  { x: 26710, y: 325, w: 65, h: 15, direction: 'up' }, { x: 27210, y: 255, w: 55, h: 15, direction: 'up' },
  { x: 28190, y: 315, w: 55, h: 15, direction: 'up' }, { x: 28580, y: 240, w: 55, h: 15, direction: 'up' },
  { x: 29160, y: 305, w: 70, h: 15, direction: 'up' },
  ...roofs.map(r => ({ x: r.x + 8, y: r.y - 15, w: r.w - 16, h: 15, direction: 'up' as const })),
];

export const shards: Shard[] = [
  { id: 'yard-high', x: 2980, y: 105, radius: 10 }, { id: 'switch-low', x: 7800, y: 405, radius: 10 },
  { id: 'switch-recover', x: 11020, y: 295, radius: 10 }, { id: 'canyon-roof', x: 15200, y: 82, radius: 10 },
  { id: 'canyon-recover', x: 16680, y: 285, radius: 10 }, { id: 'district-high', x: 21920, y: 105, radius: 10 },
  { id: 'final-high', x: 28160, y: 105, radius: 10 }, { id: 'final-recover', x: 29290, y: 270, radius: 10 },
];

export const checkpoints: Checkpoint[] = [
  { id: 1, x: 11880, y: 305, w: 48, h: 80, spawnX: 11980, spawnY: 345 },
  { id: 2, x: 23820, y: 310, w: 48, h: 80, spawnX: 23920, spawnY: 350 },
];
export const goal: Rect = { x: 29760, y: 290, w: 60, h: 100 };
export const lava: Rect = { x: 520, y: 450, w: WORLD_WIDTH - 520, h: 50 };

export const hints = [
  { x: 120, y: 395, text: 'MOVE →', icon: 'move' }, { x: 700, y: 330, text: 'JUMP THE GAP', icon: 'jump' },
  { x: 1880, y: 225, text: 'CIRCLE FITS', icon: 'circle' }, { x: 2740, y: 170, text: 'TRIANGLE ROUTE ↗', icon: 'triangle' },
  { x: 7510, y: 330, text: 'LAUNCH', icon: 'jump' }, { x: 13650, y: 185, text: 'DON’T LINGER', icon: 'move' },
  { x: 21650, y: 170, text: 'HIGH ROAD ↗', icon: 'triangle' }, { x: 27620, y: 215, text: 'FINAL SHORTCUT', icon: 'jump' },
];

export const shortcuts: ShortcutMarker[] = [
  { x: 2710, y: 175, label: 'TRIANGLE HIGHLINE', shape: 'triangle' },
  { x: 7420, y: 410, label: 'CIRCLE EXPRESS', shape: 'circle' },
  { x: 14910, y: 105, label: 'BOOST ROOFLINE', shape: 'boost' },
  { x: 21620, y: 160, label: 'TRIANGLE ELEVATOR', shape: 'triangle' },
  { x: 27610, y: 225, label: 'FINAL HIGHLINE', shape: 'boost' },
];

export const landmarks: Landmark[] = [
  { x: 2600, y: 70, type: 'crane', label: 'YARD 07' }, { x: 7200, y: 85, type: 'gear', label: 'SWITCH ARRAY' },
  { x: 13100, y: 70, type: 'gear', label: 'MOTION CORE' }, { x: 19500, y: 65, type: 'tower', label: 'DISTRICT 04' },
  { x: 22200, y: 70, type: 'lift', label: 'SKY LIFT' }, { x: 28900, y: 60, type: 'arena', label: 'FINISH ARENA' },
];

export const staticSolids = [...platforms, ...roofs];
export const solids = staticSolids;

export function movingRect(platform: MovingPlatform, time: number): Rect {
  const wave = Math.sin((time / platform.period + platform.phase) * Math.PI * 2) * platform.range;
  return { x: platform.x + (platform.axis === 'x' ? wave : 0), y: platform.y + (platform.axis === 'y' ? wave : 0), w: platform.w, h: platform.h };
}

export function crusherRect(crusher: Crusher, time: number): Rect {
  const travel = (Math.sin((time / crusher.period + crusher.phase) * Math.PI * 2) + 1) * .5 * crusher.range;
  return { x: crusher.x + (crusher.axis === 'x' ? travel : 0), y: crusher.y + (crusher.axis === 'y' ? travel : 0), w: crusher.w, h: crusher.h };
}
