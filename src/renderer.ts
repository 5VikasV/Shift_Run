import { WIDTH, HEIGHT, platforms, tunnels, roofs, spikes, lava, goal, zones, hints, movingPlatforms, movingRect, fallingPlatforms, launchPads, crushers, crusherRect, shortcuts, landmarks, checkpoints, shards, type Rect } from './level';
import { fallingPlatformRect, forms, spikeTriangles, type GameState, type Shape } from './game';

const INK = '#252e2a', CREAM = '#f8f7ef', CORAL = '#f37762', LIME = '#d4fa49';
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private trail: { x: number; y: number; size: number; shape: Shape; life: number }[] = [];
  private lastTrail = 0;
  private shake = 0;
  private shift = 0;
  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas is not available in this browser.');
    this.ctx = context;
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }
  private resize() {
    const bounds = this.canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(bounds.width * dpr)), height = Math.max(1, Math.round(bounds.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
  }
  clear() { this.particles = []; this.trail = []; this.shake = 0; this.shift = 0; }
  event(state: GameState, event: string, reduced: boolean) {
    if (reduced) return;
    const p = state.player;
    if (event === 'shift') this.shift = 1;
    if (event === 'death') this.shake = 0.22;
    const count = event === 'death' ? 26 : event === 'win' ? 65 : event === 'checkpoint' ? 42 : event === 'shard' ? 24 : event === 'shift' ? 14 : event === 'land' || event === 'jump' ? 7 : 0;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2, velocity = event === 'win' ? 200 : 60 + Math.random() * 120;
      const life = 0.3 + Math.random() * 0.6;
      this.particles.push({ x: p.x + p.w / 2, y: event === 'land' || event === 'jump' ? p.y + p.h : p.y + p.h / 2,
        vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity - 50, life, max: life,
        color: event === 'death' ? CORAL : event === 'win' || event === 'checkpoint' || event === 'shard' ? [LIME, CORAL, '#5166f5'][i % 3] : forms[p.shape].color, size: 2 + Math.random() * 4 });
    }
  }
  private rect(r: Rect, fill: string, stroke?: string) {
    const c = this.ctx; c.fillStyle = fill; c.fillRect(r.x, r.y, r.w, r.h);
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.strokeRect(r.x, r.y, r.w, r.h); }
  }
  private text(text: string, x: number, y: number, size = 11, color = INK, align: CanvasTextAlign = 'left', weight = 700) {
    const c = this.ctx; c.font = `${weight} ${size}px "Arial", sans-serif`; c.fillStyle = color; c.textAlign = align; c.fillText(text, x, y);
  }
  private polygon(points: number[][], fill: string, stroke?: string) {
    const c = this.ctx; c.beginPath(); points.forEach(([x, y], i) => i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)); c.closePath();
    c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.stroke(); }
  }
  private shape(shape: Shape, x: number, y: number, size: number, color: string, outline = true) {
    const c = this.ctx; c.beginPath();
    if (shape === 'square') c.roundRect(x, y, size, size, 4);
    else if (shape === 'circle') c.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    else { c.moveTo(x + size / 2, y); c.lineTo(x + size, y + size); c.lineTo(x, y + size); c.closePath(); }
    c.fillStyle = color; c.fill(); if (outline) { c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); }
  }
  private backdrop(state: GameState, now: number, reduced: boolean) {
    const c = this.ctx, zone = zones[state.zone], drift = state.camera * .16;
    c.save(); c.globalAlpha = .38;
    if (zone.motif === 'yard') {
      for (let i = -1; i < 6; i++) {
        const x = i * 270 - drift % 270;
        this.rect({ x: x + 38, y: 170, w: 8, h: 280 }, zone.color);
        c.strokeStyle = zone.accent; c.lineWidth = 7; c.beginPath(); c.moveTo(x + 42, 175); c.lineTo(x + 175, 120); c.lineTo(x + 215, 120); c.stroke();
        c.lineWidth = 2; c.beginPath(); c.moveTo(x + 175, 120); c.lineTo(x + 175, 250); c.stroke();
      }
    } else if (zone.motif === 'switch' || zone.motif === 'kinetic') {
      for (let i = -1; i < 7; i++) {
        const x = i * 190 - drift % 190, radius = zone.motif === 'kinetic' ? 66 : 45;
        c.strokeStyle = zone.color; c.lineWidth = 16; c.beginPath(); c.arc(x, 295 + (i % 2) * 45, radius, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = zone.accent; c.lineWidth = 3;
        const rotation = reduced ? 0 : now * (i % 2 ? -0.25 : .25);
        for (let tooth = 0; tooth < 8; tooth++) { const a = rotation + tooth * Math.PI / 4; c.beginPath(); c.moveTo(x + Math.cos(a) * 16, 315 + (i % 2) * 45 + Math.sin(a) * 16); c.lineTo(x + Math.cos(a) * radius, 295 + (i % 2) * 45 + Math.sin(a) * radius); c.stroke(); }
      }
    } else if (zone.motif === 'vertical') {
      for (let i = -1; i < 7; i++) {
        const x = i * 175 - drift % 175, top = 110 + (i % 3) * 55;
        this.rect({ x, y: top, w: 115, h: 340 }, zone.color);
        for (let y = top + 25; y < 420; y += 42) for (let wx = x + 18; wx < x + 95; wx += 34) this.rect({ x: wx, y, w: 12, h: 18 }, zone.background);
      }
    } else {
      for (let i = -1; i < 6; i++) {
        const x = i * 260 - drift % 260;
        c.strokeStyle = zone.color; c.lineWidth = 22; c.beginPath(); c.arc(x + 80, 315, 105, Math.PI, 0); c.stroke();
        c.strokeStyle = zone.accent; c.lineWidth = 4; c.beginPath(); c.arc(x + 80, 315, 70, Math.PI, 0); c.stroke();
      }
    }
    c.restore();
  }
  private landmark(type: string, x: number, y: number, color: string, label: string) {
    const c = this.ctx;
    c.save(); c.globalAlpha = .78; c.strokeStyle = color; c.fillStyle = `${color}22`; c.lineWidth = 4;
    if (type === 'crane') { c.strokeRect(x, y + 35, 12, 210); c.beginPath(); c.moveTo(x + 6, y + 35); c.lineTo(x + 155, y); c.lineTo(x + 205, y); c.stroke(); c.moveTo(x + 155, y); c.lineTo(x + 155, y + 95); c.stroke(); }
    else if (type === 'gear') { c.beginPath(); c.arc(x + 55, y + 70, 48, 0, Math.PI * 2); c.fill(); c.stroke(); c.beginPath(); c.arc(x + 55, y + 70, 17, 0, Math.PI * 2); c.stroke(); }
    else if (type === 'tower' || type === 'lift') { c.strokeRect(x, y, type === 'lift' ? 78 : 115, 260); for (let row = 0; row < 5; row++) c.strokeRect(x + 18, y + 25 + row * 45, type === 'lift' ? 42 : 78, 22); }
    else { c.beginPath(); c.arc(x + 80, y + 180, 115, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(x + 80, y + 180, 75, Math.PI, 0); c.stroke(); }
    this.text(label, x, y - 12, 10, color); c.restore();
  }
  draw(state: GameState, dt: number, now: number, reduced: boolean) {
    const c = this.ctx, zone = zones[state.zone], p = state.player;
    c.setTransform(this.canvas.width / WIDTH, 0, 0, this.canvas.height / HEIGHT, 0, 0);
    this.rect({ x: 0, y: 0, w: WIDTH, h: HEIGHT }, zone.background);
    // Quiet drafting grid and distant architecture keep the playable silhouettes dominant.
    c.strokeStyle = '#252e2a0c'; c.lineWidth = 1;
    const offset = (state.camera * 0.15) % 50;
    c.beginPath();
    for (let x = -offset; x < WIDTH; x += 50) { c.moveTo(x, 0); c.lineTo(x, HEIGHT); }
    for (let y = 0; y < HEIGHT; y += 50) { c.moveTo(0, y); c.lineTo(WIDTH, y); }
    c.stroke();
    this.backdrop(state, now, reduced);
    c.save(); c.globalAlpha = 0.11;
    this.text(`0${state.zone + 1}`, 860, 227, 205, INK, 'right', 900);
    c.restore();
    this.text(`SECTOR 0${state.zone + 1} / ${zone.name}`, 30, 34, 10, '#58675a');
    this.text(zone.subtitle, 30, 53, 12, '#58675a', 'left', 400);
    this.text(`THREAT ${'◆'.repeat(zone.difficulty)}${'◇'.repeat(5 - zone.difficulty)}`, 30, 72, 8, zone.accent);
    const animate = !reduced && state.status !== 'paused';
    this.shake = Math.max(0, this.shake - dt); this.shift = Math.max(0, this.shift - dt * 5);
    c.save();
    c.translate(-state.camera + (animate && this.shake > 0 ? Math.sin(now * 85) * this.shake * 18 : 0), 0);
    const visible = (r: Rect) => r.x + r.w > state.camera - 40 && r.x < state.camera + WIDTH + 40;
    for (const mark of landmarks) if (mark.x > state.camera - 250 && mark.x < state.camera + WIDTH + 100) this.landmark(mark.type, mark.x, mark.y, zone.accent, mark.label);
    // Tunnel opening uses a mint interior and a literal clearance marker.
    for (const t of tunnels.filter(visible)) {
      this.rect(t, '#51c9a13b');
      this.rect({ x: t.x + 4, y: t.y + 3, w: t.w - 8, h: t.h - 6 }, '#a4dfbe');
      for (let x = t.x + 18; x < t.x + t.w; x += 28) {
        c.strokeStyle = '#26755d'; c.lineWidth = 1.5; c.beginPath();
        c.moveTo(x - 3, t.y + 10); c.lineTo(x + 2, t.y + 15); c.lineTo(x - 3, t.y + 20); c.stroke();
      }
    }
    for (const r of platforms.filter(visible)) {
      this.rect({ ...r, x: r.x + 5, y: r.y + 6 }, '#252e2a25');
      this.rect(r, INK);
      this.rect({ x: r.x, y: r.y, w: r.w, h: 5 }, LIME);
      if (r.w >= 90) {
        this.rect({ x: r.x + 8, y: r.y + 9, w: 12, h: 2 }, '#819080');
        this.rect({ x: r.x + r.w - 20, y: r.y + 9, w: 12, h: 2 }, '#819080');
      }
      if (r.h >= 50) {
        c.save(); c.beginPath(); c.rect(r.x, r.y + 12, r.w, r.h - 12); c.clip();
        c.strokeStyle = '#ffffff12'; c.lineWidth = 8;
        for (let x = r.x - 50; x < r.x + r.w + 50; x += 35) { c.beginPath(); c.moveTo(x, r.y); c.lineTo(x + 70, r.y + 100); c.stroke(); }
        c.restore();
      }
    }
    for (const roof of roofs.filter(visible)) this.rect(roof, INK);
    for (const platform of movingPlatforms) {
      const r = movingRect(platform, state.time);
      if (!visible(r)) continue;
      this.rect({ ...r, x: r.x + 4, y: r.y + 5 }, '#252e2a2a');
      this.rect(r, '#34413b', INK);
      this.rect({ x: r.x, y: r.y, w: r.w, h: 4 }, '#72e5ff');
      this.text(platform.axis === 'x' ? '◀  ▶' : '▲  ▼', r.x + r.w / 2, r.y + 13, 8, CREAM, 'center');
    }
    for (const platform of fallingPlatforms) {
      const r = fallingPlatformRect(state, platform);
      if (!visible(r) || r.y > 530) continue;
      const triggered = state.falling.has(platform.id);
      this.rect({ ...r, x: r.x + 4, y: r.y + 5 }, '#252e2a2a');
      this.rect(r, triggered ? '#f37762' : '#34413b', INK);
      this.rect({ x: r.x, y: r.y, w: r.w, h: 4 }, triggered ? '#fff4e2' : '#edb94e');
      this.text(triggered ? 'DROP!' : 'HOLD?', r.x + r.w / 2, r.y + 12, 7, CREAM, 'center');
    }
    for (const pad of launchPads.filter(visible)) {
      this.rect({ ...pad, y: pad.y + 3, h: pad.h - 3 }, '#5166f5', INK);
      this.rect({ x: pad.x, y: pad.y, w: pad.w, h: 4 }, '#72e5ff');
      for (let x = pad.x + 13; x < pad.x + pad.w - 4; x += 20) this.polygon([[x, pad.y + 9], [x + 6, pad.y + 2], [x + 12, pad.y + 9]], '#f8f7ef');
    }
    for (const crusher of crushers) {
      const r = crusherRect(crusher, state.time);
      if (!visible({ x: crusher.x, y: 0, w: crusher.w + crusher.range, h: 500 })) continue;
      c.save(); c.strokeStyle = '#252e2a66'; c.lineWidth = 5; c.beginPath(); c.moveTo(crusher.x + crusher.w / 2, 0); c.lineTo(r.x + r.w / 2, r.y); c.stroke(); c.restore();
      this.rect({ ...r, x: r.x + 5, y: r.y + 6 }, '#252e2a2b'); this.rect(r, '#34413b', INK);
      for (let x = r.x + 5; x < r.x + r.w - 5; x += 18) this.polygon([[x, r.y + r.h], [x + 8, r.y + r.h + 12], [x + 16, r.y + r.h]], CORAL, INK);
      this.text('CAUTION', r.x + r.w / 2, r.y + r.h - 12, 7, CREAM, 'center');
    }
    for (const s of spikes.filter(visible)) for (const points of spikeTriangles(s)) this.polygon(points, CORAL, INK);
    for (const checkpoint of checkpoints) if (visible(checkpoint)) {
      const active = state.checkpoint >= checkpoint.id;
      this.rect({ x: checkpoint.x + 17, y: checkpoint.y, w: 12, h: checkpoint.h }, INK);
      this.polygon([[checkpoint.x + 29, checkpoint.y + 4], [checkpoint.x + 68, checkpoint.y + 17], [checkpoint.x + 29, checkpoint.y + 31]], active ? LIME : '#f8f7ef', INK);
      this.text(active ? 'CHECKPOINT ACTIVE' : `CHECKPOINT 0${checkpoint.id}`, checkpoint.x + 23, checkpoint.y - 12, 9, active ? '#55751f' : INK, 'center');
    }
    for (const shard of shards) if (!state.collected.has(shard.id) && shard.x > state.camera - 30 && shard.x < state.camera + WIDTH + 30) {
      c.save(); c.translate(shard.x, shard.y); c.rotate((reduced ? 0 : now * 2.6) + shard.x * 0.01);
      c.shadowColor = '#72e5ff'; c.shadowBlur = 12;
      this.polygon([[0, -12], [9, 0], [0, 12], [-9, 0]], '#72e5ff', INK); c.restore();
    }
    for (const route of shortcuts) if (route.x > state.camera - 100 && route.x < state.camera + WIDTH + 100) {
      const found = state.shortcuts.has(route.label);
      c.save(); c.setLineDash([5, 5]); c.strokeStyle = found ? '#5166f5' : '#252e2a70'; c.beginPath(); c.moveTo(route.x, route.y + 12); c.lineTo(route.x + 115, route.y + 12); c.stroke(); c.restore();
      this.text(`${found ? 'FOUND' : route.shape.toUpperCase()} · ${route.label}`, route.x, route.y, 8, found ? '#5166f5' : '#42534a');
    }
    // The top of the animated lava remains exactly at its collision boundary.
    const lavaStart = Math.max(lava.x, state.camera), lavaEnd = state.camera + WIDTH;
    if (lavaEnd > lavaStart) {
      this.rect({ x: lavaStart, y: lava.y, w: lavaEnd - lavaStart, h: 50 }, CORAL);
      this.rect({ x: lavaStart, y: lava.y, w: lavaEnd - lavaStart, h: 3 }, INK);
      c.save(); c.beginPath(); c.rect(lavaStart, lava.y + 5, lavaEnd - lavaStart, 45); c.clip();
      c.strokeStyle = '#252e2a25'; c.lineWidth = 1.5;
      for (let row = 0; row < 3; row++) {
        c.beginPath();
        for (let x = lavaStart; x <= lavaEnd + 5; x += 5) {
          const y = lava.y + 13 + row * 16 + Math.sin(x * 0.04 + (animate ? now * 2 : 0) + row) * 3;
          if (x === lavaStart) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
      c.restore();
      // Finish platform stands above the lava instead of being visually covered by it.
      const last = platforms[platforms.length - 1];
      if (visible(last)) { this.rect({ x: last.x, y: 450, w: last.w, h: 50 }, INK); }
    }
    for (let i = 1; i < zones.length; i++) {
      const x = zones[i].start - 30;
      if (x < state.camera - 30 || x > state.camera + WIDTH) continue;
      c.save(); c.strokeStyle = '#252e2a30'; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(x, 85); c.lineTo(x, 430); c.stroke(); c.restore();
      this.text(`0${i + 1} →`, x + 9, 100, 11);
    }
    for (const hint of hints) if (hint.x > state.camera - 100 && hint.x < state.camera + WIDTH + 100) {
      this.text(hint.text, hint.x, hint.y, 9, '#42534a', 'center');
      if (hint.icon === 'circle') { c.beginPath(); c.arc(hint.x, hint.y - 22, 7, 0, Math.PI * 2); c.fillStyle = '#51c9a1'; c.fill(); c.strokeStyle = INK; c.stroke(); }
      if (hint.icon === 'triangle') this.polygon([[hint.x, hint.y - 32], [hint.x - 8, hint.y - 17], [hint.x + 8, hint.y - 17]], '#edb94e', INK);
    }
    if (visible(goal)) {
      this.rect({ x: goal.x - 8, y: goal.y - 7, w: goal.w + 16, h: goal.h + 7 }, INK);
      this.rect({ ...goal, x: goal.x + 4, w: goal.w - 8 }, LIME);
      for (let y = goal.y + 7; y < goal.y + goal.h; y += 16) for (let x = goal.x + 5; x < goal.x + goal.w - 5; x += 14)
        if ((Math.floor((x - goal.x) / 14) + Math.floor((y - goal.y) / 16)) % 2 === 0) this.rect({ x, y, w: 13, h: 14 }, '#252e2a33');
      this.text('FINISH', goal.x + goal.w / 2, goal.y - 20, 12, INK, 'center');
    }
    if (animate && state.status === 'playing' && now - this.lastTrail > 0.045) {
      this.trail.push({ x: p.x, y: p.y, size: p.w, shape: p.shape, life: 0.18 }); this.lastTrail = now;
    }
    for (const trail of this.trail) {
      if (state.status !== 'paused') trail.life -= dt;
      if (reduced) continue;
      c.save(); c.globalAlpha = Math.max(0, trail.life) * 0.7;
      this.shape(trail.shape, trail.x, trail.y, trail.size, forms[trail.shape].color, false); c.restore();
    }
    this.trail = this.trail.filter(t => t.life > 0);
    if (state.status !== 'dead' && state.status !== 'ready') {
      this.shape(p.shape, p.x + 3, p.y + 4, p.w, '#252e2a25', false);
      this.shape(p.shape, p.x, p.y, p.w, forms[p.shape].color);
      // A simple visor gives the three geometric forms a shared character.
      const eyeY = p.y + p.h * (p.shape === 'triangle' ? 0.65 : 0.42);
      c.fillStyle = CREAM;
      c.fillRect(p.x + p.w * 0.38, eyeY, 3, 5); c.fillRect(p.x + p.w * 0.63, eyeY, 3, 5);
      if (state.boost > 0 && !reduced) {
        c.strokeStyle = '#72e5ff'; c.lineWidth = 3; c.globalAlpha = .8;
        for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(p.x - 9 - i * 11, p.y + 8 + i * 8); c.lineTo(p.x - 2 - i * 11, p.y + 8 + i * 8); c.stroke(); }
        c.globalAlpha = 1;
      }
      if (this.shift > 0 && !reduced) {
        c.strokeStyle = forms[p.shape].color; c.globalAlpha = this.shift; c.lineWidth = 2;
        c.beginPath(); c.arc(p.x + p.w / 2, p.y + p.h / 2, p.w * (1.2 - this.shift / 2), 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
      }
    }
    for (const part of this.particles) {
      if (state.status !== 'paused') { part.life -= dt; part.x += part.vx * dt; part.y += part.vy * dt; part.vy += 240 * dt; }
      if (reduced) continue;
      c.globalAlpha = Math.max(0, part.life / part.max); this.rect({ x: part.x, y: part.y, w: part.size, h: part.size }, part.color);
    }
    c.globalAlpha = 1; this.particles = this.particles.filter(part => part.life > 0);
    c.restore();
    // Visible pressure edge communicates the scrolling loss condition.
    if (state.status === 'playing') {
      this.rect({ x: 0, y: 0, w: 7, h: HEIGHT }, CORAL);
      c.save(); c.globalAlpha = 0.13; this.rect({ x: 7, y: 0, w: 20, h: HEIGHT }, CORAL); c.restore();
      if (p.x - state.camera < 90) {
        this.rect({ x: 18, y: 215, w: 117, h: 28 }, INK);
        this.text('KEEP MOVING →', 27, 234, 11, CREAM);
      }
    }
  }
}
