import { expect, it } from 'vitest';
import { overlaps } from '../src/game';
import { checkpoints, crushers, fallingPlatforms, goal, movingPlatforms, platforms, shortcuts, spikes, zones, zoneAt } from '../src/level';

it('keeps a continuous handcrafted main route through all five sectors', () => {
  const mainRoute = platforms.filter(platform => platform.w >= 250).sort((a, b) => a.x - b.x);
  expect(mainRoute.length).toBeGreaterThan(60);
  expect(mainRoute[0].x).toBe(0);
  expect(mainRoute.at(-1)!.x + mainRoute.at(-1)!.w).toBeGreaterThanOrEqual(goal.x + goal.w);
  for (let index = 1; index < mainRoute.length; index++) {
    const previous = mainRoute[index - 1], current = mainRoute[index];
    const gap = current.x - (previous.x + previous.w), climb = previous.y - current.y;
    expect(gap, `gap before x=${current.x}`).toBeLessThanOrEqual(70);
    expect(climb, `climb at x=${current.x}`).toBeLessThanOrEqual(180);
  }
  for (let zone = 0; zone < zones.length; zone++) {
    expect(mainRoute.filter(platform => zoneAt(platform.x) === zone).length).toBeGreaterThanOrEqual(10);
  }
});

it('places checkpoints on safe ground and gives every sector a shortcut', () => {
  for (const checkpoint of checkpoints) {
    const spawn = { x: checkpoint.spawnX, y: checkpoint.spawnY, w: 40, h: 40 };
    expect(platforms.some(platform => Math.abs(spawn.y + spawn.h - platform.y) < 1 && spawn.x >= platform.x && spawn.x + spawn.w <= platform.x + platform.w)).toBe(true);
    expect(spikes.some(spike => overlaps(spawn, spike))).toBe(false);
    expect(crushers.some(crusher => overlaps(spawn, crusher))).toBe(false);
  }
  expect(new Set(shortcuts.map(route => zoneAt(route.x))).size).toBe(5);
  for (const route of shortcuts) expect(platforms.some(platform => platform.w < 250 && Math.abs(platform.x - route.x) < 350)).toBe(true);
});

it('raises the obstacle count and stated threat in every sector', () => {
  expect(zones.map(zone => zone.difficulty)).toEqual([1, 2, 3, 4, 5]);
  const obstacles = zones.map((_, zone) => [spikes, movingPlatforms, fallingPlatforms, crushers]
    .reduce((total, collection) => total + collection.filter(item => zoneAt(item.x) === zone).length, 0));
  for (let zone = 1; zone < obstacles.length; zone++) {
    expect(obstacles[zone], `sector ${zone + 1} obstacle count`).toBeGreaterThan(obstacles[zone - 1]);
  }
});
