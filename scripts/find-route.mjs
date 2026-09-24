// Developer tool: search the actual fixed-step simulation for a complete, playable route.
// Usage: node scripts/find-route.mjs > /tmp/shift-route.json
import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
const { createGame, step } = await server.ssrLoadModule('/src/game.ts');
await server.close();
const initial = createGame(); initial.status = 'playing';
let beam = [{ state: initial, parent: null, action: null }];
const frames = 8;
const actions = ['square', 'circle', 'triangle'].flatMap(shape =>
  [false, true].flatMap(jump => [1, 0, -1].map(move => ({ shape, jump, right: move === 1, left: move === -1 }))));
for (let round = 0; round < 3000; round++) {
  const candidates = new Map();
  for (const node of beam) for (const action of actions) {
    const state = { ...node.state, player: { ...node.state.player }, events: [] };
    let used = 0;
    for (; used < frames && state.status === 'playing'; used++) step(state, { ...action, jump: used === 0 && action.jump, shape: used === 0 ? action.shape : undefined });
    if (state.status === 'dead') continue;
    const next = { state, parent: node, action: { ...action, frames: used } };
    if (state.status === 'won') {
      const route = []; let current = next;
      while (current.parent) { route.unshift(current.action); current = current.parent; }
      console.log(JSON.stringify(route));
      console.error(`Complete route: ${state.time.toFixed(2)}s, ${route.length} inputs.`);
      process.exit(0);
    }
    const p = state.player;
    const key = `${Math.round(p.x / 8)},${Math.round(p.y / 8)},${Math.round(p.vy / 180)},${p.shape},${p.grounded},${state.coyote > 0}`;
    if (!candidates.has(key)) candidates.set(key, next);
  }
  beam = [...candidates.values()].sort((a, b) => {
    const score = n => n.state.player.x + (n.state.player.grounded ? 15 : 0) - Math.max(0, n.state.player.y - 390) * 0.4;
    return score(b) - score(a);
  }).slice(0, 300);
  if (round % 20 === 0) console.error(`Search ${round}: x=${Math.max(...beam.map(n => n.state.player.x)).toFixed(0)}, candidates=${candidates.size}`);
  if (!beam.length) throw new Error(`No surviving route at step ${round}.`);
}
throw new Error('Route search exhausted.');
