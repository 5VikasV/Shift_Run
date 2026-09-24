# SHIFT // RUN

A game-first browser platformer about changing shape while outrunning the edge.

The campaign contains five handcrafted visual sectors across a 30,000-unit course. Switch between square, circle, and triangle to handle changing speed, clearance, and jump height. The main route branches into risky high lines and low tunnel routes, while moving platforms, launch pads, falling plates, timed crushers, and blue pulse shards keep each district distinct. Two checkpoint flags break up the full run.

The opening screen behaves like a game title menu with an animated course preview. Scroll below it for a visual field guide to the sectors and mechanics; starting a run returns to the game and locks the page in place.

## Run locally

Use Node.js 22.12 or newer:

```sh
npm install
npm run dev
```

Open the address printed by Vite, normally `http://localhost:5173/`. Phones use landscape orientation and display touch controls automatically.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | A / D or ← / → | Left / right buttons |
| Jump | Space, W, or ↑ | Jump button |
| Square / Circle / Triangle | 1 / 2 / 3 | Shape buttons |
| Pause / resume | Esc or P | Pause button |
| Restart from beginning | R | Restart button |
| Mute | M | Sound button |

- **Square:** balanced movement.
- **Circle:** fastest form and small enough for tunnels.
- **Triangle:** slowest form with the highest jump.
- **Pulse shard:** adds 20% horizontal speed for 1.5 seconds.
- **Launch pad:** throws the current form onto a high route.
- **Falling plate:** drops shortly after the player lands on it and resets after death.
- **Crusher:** follows a fixed timing cycle that can be learned and replayed.
- **Checkpoint:** after a death, Enter, R, the toolbar restart button, and the Respawn button all return to the latest activated flag while the total timer continues. Returning to the title begins a fresh run.

Each sector raises the threat level. Launch Yard teaches one mechanic at a time, Switchworks introduces bait platforms and its first crusher, Kinetic Canyon stacks moving and falling machinery, Vertical District adds faster climbing traps, and Final Circuit combines every hazard at its fastest timing.

## Build and host

```sh
npm run build
npm run preview
```

Upload the contents of `dist/` to any static host. The production build contains the game and audio and uses relative asset URLs, so it works at a domain root or a subdirectory. No backend, database, Python runtime, or API key is required.

For a managed host, use `npm ci && npm run build` as the build command and `dist` as the output directory.

## Verify changes

```sh
npm test
npx playwright install chromium
npm run test:browser
npm run build
```

The tests cover shape physics, hazards, deterministic obstacle paths, pulse boosts, checkpoint respawns, timer continuity, saved preferences, and the geometry and safe spawns of the full handcrafted course. Browser tests cover the title page, keyboard play, pause/retry behavior, desktop layout, simultaneous landscape touch controls, and portrait rotation.

The original Pygame prototype remains in `game.py` as a reference. The TypeScript browser game in `src/` is the primary release.
