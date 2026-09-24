import './style.css';
import { createGame, respawnGame, step, STEP, BOOST_DURATION, formatTime, progress, type Status, type Shape } from './game';
import { WIDTH, WORLD_WIDTH, zoneAt, zones } from './level';
import { readSave, writeSave, recordBest } from './storage';
import { Renderer } from './renderer';
import { Controls } from './input';
import { GameAudio } from './audio';

const icon = (name: string) => ({
  sound: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  muted: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 6 6m0-6-6 6"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  reset: '<path d="M4 10a8 8 0 1 1 1 8M4 4v6h6"/>',
  settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
}[name] ?? '');
const svg = (name: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon(name)}</svg>`;
const shapeIcon = (shape: string) => `<span class="shape-icon ${shape}" aria-hidden="true"></span>`;
const app = document.querySelector<HTMLDivElement>('#app')!;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
app.innerHTML = `
  <header class="site-header">
    <a class="wordmark" href="./" aria-label="SHIFT RUN home">SHIFT<span>//</span>RUN<span class="edition">01</span></a>
    <span class="header-caption">A LITTLE CHANGE GOES A LONG WAY.</span>
    <div class="header-right"><span class="live-dot"></span> BROWSER EDITION</div>
  </header>
  <main>
    <section class="intro" aria-label="About the game">
      <div><div class="eyebrow"><span class="tiny-star">✳</span> THREE SHAPES. ONE WAY FORWARD.</div>
      <h1>CHANGE SHAPE.<br>KEEP <span class="moving">MOVING<svg viewBox="0 0 310 14" preserveAspectRatio="none" aria-hidden="true"><path d="M2 10Q150 0 306 6"/></svg></span><span class="period">.</span></h1></div>
      <div class="intro-aside"><div class="mini-shapes">${shapeIcon('square')}${shapeIcon('circle')}${shapeIcon('triangle')}</div>
      <p>Jump the gaps. Find your form.<br>Stay one step ahead of the edge.</p>
      <span class="difficulty"><span>● ● ● ○ ○</span> EASY TO LEARN. HARD TO MASTER.</span></div>
    </section>
    <section class="game-shell" aria-label="SHIFT RUN game">
      <div class="game-toolbar">
        <div class="sector-label"><span id="sector-number">01</span><span id="sector-name">THE WARMUP</span></div>
        <div class="run-progress" aria-label="Course progress"><div class="progress-track" role="progressbar" aria-label="Course completed" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="progress-fill"></div><i></i><i></i><i></i><i></i></div><span id="progress-label">0%</span></div>
        <div class="checkpoint-hud"><span>CHECKPOINT</span><strong id="checkpoint-label">START</strong></div>
        <div class="boost-hud" id="boost-hud" hidden><span>BOOST</span><div><i id="boost-fill"></i></div></div>
        <div class="timer"><span>TIME</span><strong id="timer">00:00.00</strong></div>
        <div class="toolbar-actions">
          <button id="pause" class="icon-button" aria-label="Pause game" title="Pause (Esc)">${svg('pause')}</button>
          <button id="restart" class="icon-button" aria-label="Restart run" title="Restart (R)">${svg('reset')}</button>
          <button id="mute" class="icon-button" aria-label="Mute sound" title="Mute (M)" aria-pressed="false">${svg('sound')}</button>
          <button id="settings" class="icon-button" aria-label="Open settings" title="Settings">${svg('settings')}</button>
          <button id="fullscreen" class="icon-button" aria-label="Enter fullscreen" title="Fullscreen">${svg('expand')}</button>
        </div>
      </div>
      <div class="stage">
        <canvas id="game" width="900" height="500" aria-label="Platforming course. Use A and D to move, Space to jump, and 1, 2, 3 to change shape." aria-describedby="keyboard-help"></canvas>
        <div class="stage-stamp" aria-hidden="true">SHIFT<br><span>//</span> RUN</div>
        <div id="overlay" class="overlay">
          <div class="overlay-panel" id="overlay-panel">
            <span class="eyebrow" id="overlay-kicker">FIVE SECTORS · THREE FORMS · ONE RUN</span>
            <h2 id="overlay-title">SHIFT<br><span class="title-slash">//</span> RUN</h2>
            <p id="overlay-description">Outrun the edge. Change your form.<br>Reach the final circuit.</p>
            <div id="result-stats" class="result-stats" hidden></div>
            <button id="play" class="primary-button">START RUN <span aria-hidden="true">↗</span></button>
            <div class="menu-actions"><button id="menu-controls">CONTROLS</button><button id="menu-settings">SETTINGS</button><button id="menu-fullscreen">FULLSCREEN</button><button id="menu-title" hidden>RETURN TO TITLE</button></div>
            <span class="start-hint" id="start-hint">PRESS ENTER OR SPACE TO START</span>
          </div>
          <div class="start-tag" aria-hidden="true"><span>01—05</span><br>MAKE EVERY<br>SHIFT COUNT. <span>↘</span></div>
          <a class="scroll-cue" href="#field-guide">EXPLORE THE COURSE <span>↓</span></a>
        </div>
        <div id="toast" class="toast" role="status" aria-live="polite"></div>
        <div class="touch-controls" aria-label="Touch game controls">
          <div class="touch-movement"><button data-control="left" aria-label="Move left">←</button><button data-control="right" aria-label="Move right">→</button></div>
          <div class="touch-shapes">${(['square', 'circle', 'triangle'] as Shape[]).map((s, i) => `<button data-control="${s}" aria-label="Switch to ${s}" aria-pressed="${i === 0}">${shapeIcon(s)}</button>`).join('')}</div>
          <button class="touch-jump" data-control="jump" aria-label="Jump">↑ <span>JUMP</span></button>
        </div>
        <div id="rotate-notice" class="rotate-notice"><span aria-hidden="true">↻</span><h2>TURN FOR THE RUN.</h2><p>Rotate your phone to landscape<br>for the full course and touch controls.</p></div>
      </div>
      <div class="game-status"><span><span class="live-dot"></span> <span id="run-status">AWAITING YOUR FIRST MOVE</span></span><span>ATTEMPT <b id="attempt">01</b><span class="status-divider">/</span>BEST <b id="best">— — : — —</b></span></div>
    </section>
    <section class="field-guide" id="field-guide" aria-labelledby="field-guide-title">
      <div class="guide-intro">
        <span class="eyebrow">A HANDCRAFTED SHAPE RUNNER</span>
        <h2 id="field-guide-title">ONE COURSE.<br><span>FIVE DIFFERENT WORLDS.</span></h2>
        <p>SHIFT // RUN is a fast platforming campaign built around one idea: change your form at the right moment. Every jump, tunnel, launch pad, and shortcut is placed by hand.</p>
      </div>
      <div class="guide-stats" aria-label="Game overview">
        <div><strong>05</strong><span>HANDCRAFTED<br>SECTORS</span></div>
        <div><strong>03</strong><span>PLAYABLE<br>FORMS</span></div>
        <div><strong>02</strong><span>RUN-SAVING<br>CHECKPOINTS</span></div>
        <div><strong>01</strong><span>RELENTLESS<br>EDGE</span></div>
      </div>
      <div class="sector-showcase">
        ${zones.map((zone, i) => `<article style="--zone:${zone.accent};--zone-bg:${zone.background}"><span>0${i + 1} · THREAT ${'◆'.repeat(zone.difficulty)}${'◇'.repeat(5 - zone.difficulty)}</span><div class="sector-art ${zone.motif}" aria-hidden="true"><i></i><i></i><i></i></div><h3>${zone.name}</h3><p>${zone.subtitle}</p></article>`).join('')}
      </div>
      <div class="mechanic-grid">
        <article><span>▲</span><div><h3>FIND THE HIGH LINE</h3><p>Triangle routes trade narrow landings for faster climbs and hidden shards.</p></div></article>
        <article><span>○</span><div><h3>SLIP UNDER PRESSURE</h3><p>Circle fits through low tunnels and keeps its speed through tight routes.</p></div></article>
        <article><span>↟</span><div><h3>RIDE THE MACHINERY</h3><p>Launch pads, elevators, falling plates, and timed crushers change the rhythm.</p></div></article>
        <article><span>⚑</span><div><h3>HOLD YOUR PROGRESS</h3><p>Two checkpoints split the full campaign into fair, replayable pushes.</p></div></article>
      </div>
      <div class="guide-cta"><div><span class="eyebrow">READY WHEN YOU ARE</span><h2>MAKE EVERY<br>SHIFT COUNT.</h2></div><button id="detail-play" class="primary-button">PLAY NOW <span aria-hidden="true">↑</span></button></div>
    </section>
    <section class="form-section" aria-label="Choose your shape">
      <div class="section-caption"><span>YOUR SHAPE. YOUR ADVANTAGE.</span><span>SWITCH ANYTIME <span aria-hidden="true">↙</span></span></div>
      <div class="form-cards">
        <button class="form-card square-card" data-control="square" aria-pressed="true"><div class="form-preview">${shapeIcon('square')}</div><div><h3>SQUARE <kbd>1</kbd></h3><p>The all-rounder.</p><span>BALANCED SPEED & JUMP</span></div><span class="selected-dot" aria-hidden="true"></span></button>
        <button class="form-card circle-card" data-control="circle" aria-pressed="false"><div class="form-preview">${shapeIcon('circle')}</div><div><h3>CIRCLE <kbd>2</kbd></h3><p>Small. Fast. Unstoppable.</p><span>SLIP THROUGH TIGHT SPACES</span></div><span class="selected-dot" aria-hidden="true"></span></button>
        <button class="form-card triangle-card" data-control="triangle" aria-pressed="false"><div class="form-preview">${shapeIcon('triangle')}</div><div><h3>TRIANGLE <kbd>3</kbd></h3><p>Aim a little higher.</p><span>MAXIMUM JUMP HEIGHT</span></div><span class="selected-dot" aria-hidden="true"></span></button>
      </div>
    </section>
    <div id="keyboard-help" class="keyboard-help"><span><kbd>A</kbd><kbd>D</kbd> / <kbd>←</kbd><kbd>→</kbd> MOVE</span><span><kbd>SPACE</kbd> / <kbd>W</kbd><kbd>↑</kbd> JUMP</span><span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> SHIFT</span><span><kbd>ESC</kbd> PAUSE</span><span><kbd>R</kbd> RETRY</span></div>
  </main>
  <footer><span>BUILT FOR THE <span class="footer-cross">✳</span> ONE-MORE-TRY.</span><span>SHIFT // RUN <span class="footer-dot">·</span> BY VIKAS</span></footer>
  <dialog id="settings-dialog" aria-labelledby="settings-title"><form method="dialog"><div class="dialog-heading"><h2 id="settings-title">YOUR SETUP.</h2><button class="icon-button" aria-label="Close settings">×</button></div><p>A little tuning before your next run.</p><label class="setting-row">Sound volume <input id="volume" type="range" min="0" max="100" step="5" /></label><label class="setting-row">Mute sound <input id="muted-setting" type="checkbox" /></label><label class="setting-row">Reduce motion <input id="motion" type="checkbox" /></label><p class="setting-note">Reduce motion turns off trails, particles, shake, and ambient animation.</p><button class="primary-button">DONE <span>↗</span></button></form></dialog>
  <dialog id="controls-dialog" aria-labelledby="controls-title"><form method="dialog"><div class="dialog-heading"><h2 id="controls-title">HOW TO RUN.</h2><button class="icon-button" aria-label="Close controls">×</button></div><div class="control-grid"><span>MOVE</span><b>A / D or ← / →</b><span>JUMP</span><b>SPACE / W / ↑</b><span>SHIFT</span><b>1 SQUARE · 2 CIRCLE · 3 TRIANGLE</b><span>PAUSE</span><b>ESC / P</b></div><p>Blue shards grant a 20% speed boost for 1.5 seconds. After a death, Enter, R, the restart icon, and the Respawn button all return you to your latest checkpoint.</p><button class="primary-button">GOT IT <span>↗</span></button></form></dialog>
  <div id="announcer" class="sr-only" aria-live="polite" aria-atomic="true"></div>
`;

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
let storage: Storage | undefined;
try { storage = window.localStorage; } catch { /* Private browsing may disable storage. */ }
const save = readSave(storage, matchMedia('(prefers-reduced-motion: reduce)').matches);
const audio = new GameAudio(save.preferences);
let state = createGame();
const renderer = new Renderer(el<HTMLCanvasElement>('game'));
const dialog = el<HTMLDialogElement>('settings-dialog');
const controlsDialog = el<HTMLDialogElement>('controls-dialog');
const shell = document.querySelector<HTMLElement>('.game-shell')!;
const touchQuery = matchMedia('(pointer: coarse)');
const portraitQuery = matchMedia('(orientation: portrait)');
const touchEnabled = () => touchQuery.matches || navigator.maxTouchPoints > 0;
let lastStatus: Status | undefined, lastShape = '', lastZone = -1, newRecord = false;
let toastTimer = 0, accumulator = 0;
const controls = new Controls(command, () => state.status === 'playing' && !dialog.open);
function persist() { writeSave(save, storage); }
function announce(text: string) { el('announcer').textContent = text; }
function toast(text: string) { el('toast').textContent = text; toastTimer = 2.2; el('toast').classList.add('visible'); }
function syncPreferences() {
  el('mute').innerHTML = svg(save.preferences.muted ? 'muted' : 'sound');
  el('mute').setAttribute('aria-label', save.preferences.muted ? 'Unmute sound' : 'Mute sound');
  el('mute').setAttribute('aria-pressed', String(save.preferences.muted));
  el<HTMLInputElement>('volume').value = String(save.preferences.volume * 100);
  el<HTMLInputElement>('motion').checked = save.preferences.reducedMotion;
  el<HTMLInputElement>('muted-setting').checked = save.preferences.muted;
  document.documentElement.classList.toggle('reduce-motion', save.preferences.reducedMotion);
  if (save.preferences.muted) audio.stop();
}
function pause() {
  if (state.status !== 'playing') return;
  state.status = 'paused'; controls.clear(); audio.stop(); accumulator = 0; updateUI();
}
function command(name: string) {
  if (dialog.open || controlsDialog.open) { if (name === 'pause') { dialog.close(); controlsDialog.close(); } return; }
  if (name === 'mute') { save.preferences.muted = !save.preferences.muted; syncPreferences(); persist(); return; }
  if (name === 'pause') {
    if (state.status === 'playing') pause(); else if (state.status === 'paused') command('start');
    return;
  }
  if (name !== 'start' && name !== 'restart') return;
  if (touchEnabled() && portraitQuery.matches) return;
  if (state.status === 'dead') {
    state = respawnGame(state); renderer.clear();
  } else if (name === 'restart' || state.status === 'won') {
    state = createGame(state.attempts + 1); renderer.clear(); newRecord = false;
  }
  if (state.status === 'ready' || state.status === 'paused') {
    const wasReady = state.status === 'ready';
    if (wasReady) { state.camera = 0; state.zone = 0; }
    state.status = 'playing'; controls.clear(); accumulator = 0; void audio.unlock();
    // Don't retain keyboard focus on Start, where Space would activate the button instead of jumping.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    updateUI();
    if (wasReady && !touchEnabled()) shell.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}
el('play').addEventListener('click', () => command('start'));
el('detail-play').addEventListener('click', () => { shell.scrollIntoView({ block: 'start', behavior: 'auto' }); command('start'); });
el('pause').addEventListener('click', () => command('pause'));
el('restart').addEventListener('click', () => command('restart'));
el('mute').addEventListener('click', () => { void audio.unlock(); command('mute'); });
el('settings').addEventListener('click', () => { pause(); dialog.showModal(); });
el('menu-settings').addEventListener('click', () => dialog.showModal());
el('menu-controls').addEventListener('click', () => controlsDialog.showModal());
el('menu-fullscreen').addEventListener('click', () => el<HTMLButtonElement>('fullscreen').click());
el('menu-title').addEventListener('click', () => {
  state = createGame(state.attempts + 1); renderer.clear(); newRecord = false; controls.clear(); updateUI();
});
dialog.addEventListener('close', () => { updateUI(); });
el<HTMLInputElement>('volume').addEventListener('input', e => { save.preferences.volume = Number((e.target as HTMLInputElement).value) / 100; persist(); });
el<HTMLInputElement>('motion').addEventListener('change', e => { save.preferences.reducedMotion = (e.target as HTMLInputElement).checked; syncPreferences(); persist(); });
el<HTMLInputElement>('muted-setting').addEventListener('change', e => { save.preferences.muted = (e.target as HTMLInputElement).checked; syncPreferences(); persist(); });
el('fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (shell.requestFullscreen) await shell.requestFullscreen();
    else { shell.classList.toggle('expanded'); toast(shell.classList.contains('expanded') ? 'Expanded view. Tap expand again to exit.' : 'Standard view.'); }
  } catch { toast('Fullscreen is unavailable. You can still play here.'); }
});
document.addEventListener('fullscreenchange', () => el('fullscreen').setAttribute('aria-label', document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'));
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function orientationChanged() {
  document.documentElement.classList.toggle('touch', touchEnabled());
  if (state.status === 'ready') el('start-hint').textContent = touchEnabled() ? 'TAP START RUN TO PLAY' : 'PRESS ENTER OR SPACE TO START';
  if (touchEnabled() && portraitQuery.matches) pause();
}
portraitQuery.addEventListener('change', orientationChanged); touchQuery.addEventListener('change', orientationChanged);
orientationChanged();
function updateUI() {
  el('timer').textContent = formatTime(state.time);
  const percent = state.status === 'won' ? 100 : Math.floor(progress(state) * 100);
  el('progress-fill').style.width = `${percent}%`;
  el('progress-label').textContent = `${percent}%`;
  document.querySelector('[role="progressbar"]')!.setAttribute('aria-valuenow', String(percent));
  el('attempt').textContent = String(state.attempts).padStart(2, '0');
  el('checkpoint-label').textContent = state.checkpoint ? `0${state.checkpoint} ACTIVE` : 'START';
  el('boost-hud').hidden = state.boost <= 0;
  el('boost-fill').style.width = `${Math.max(0, Math.min(100, state.boost / BOOST_DURATION * 100))}%`;
  el('best').textContent = save.best === null ? '— — : — —' : formatTime(save.best);
  if (state.zone !== lastZone) {
    el('sector-number').textContent = `0${state.zone + 1}`;
    el('sector-name').textContent = zones[state.zone].name;
    if (lastZone !== -1 && state.status === 'playing') announce(`Sector ${state.zone + 1}. ${zones[state.zone].name}.`);
    lastZone = state.zone;
  }
  if (state.player.shape !== lastShape) {
    document.querySelectorAll<HTMLElement>('[data-control]').forEach(button => {
      if (button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed', String(button.dataset.control === state.player.shape));
    });
    lastShape = state.player.shape;
  }
  el<HTMLButtonElement>('pause').disabled = !['playing', 'paused'].includes(state.status);
  el('menu-title').hidden = state.status === 'ready';
  el('pause').setAttribute('aria-label', state.status === 'paused' ? 'Resume game' : 'Pause game');
  if (lastStatus === state.status) return;
  lastStatus = state.status;
  shell.dataset.status = state.status;
  document.documentElement.classList.toggle('run-active', ['playing', 'paused', 'dead'].includes(state.status));
  el('overlay').hidden = state.status === 'playing';
  el('result-stats').hidden = state.status !== 'won';
  const statusText = { ready: 'AWAITING YOUR FIRST MOVE', playing: 'STAY SHARP. KEEP MOVING.', paused: 'TAKE A BREATHER.', dead: 'ANOTHER RUN IS AROUND THE CORNER.', won: 'ALL FIVE SECTORS. ONE CLEAN RUN.' };
  el('run-status').textContent = statusText[state.status];
  if (state.status === 'playing') return;
  if (state.status === 'ready') return;
  const content = state.status === 'paused'
      ? { kicker: `SECTOR 0${state.zone + 1} · CHECKPOINT ${state.checkpoint || 'START'}`, title: 'RUN<br>PAUSED.', description: 'Controls, settings, or back to the course.', button: 'RESUME RUN', hint: 'PRESS ENTER OR ESC TO RESUME' }
    : state.status === 'dead'
      ? { kicker: `${Math.floor(progress(state) * 100)}% COMPLETE · ${formatTime(state.time)}`, title: state.checkpoint ? 'BACK TO THE<br>CHECKPOINT.' : 'ONE MORE<br>TRY?', description: state.reason, button: state.checkpoint ? 'RESPAWN' : 'RUN IT BACK', hint: state.checkpoint ? `PRESS ENTER OR R · RESPAWN AT CHECKPOINT 0${state.checkpoint}` : 'PRESS ENTER OR R TO RUN IT BACK' }
      : { kicker: newRecord ? 'A NEW PERSONAL BEST.' : 'FIVE SECTORS. ALL YOURS.', title: 'THAT’S HOW<br>YOU SHIFT.', description: 'You made every shape count. Think you can go faster?', button: 'GO AGAIN', hint: 'PRESS R OR ENTER FOR ANOTHER RUN' };
  el('overlay-kicker').textContent = content.kicker;
  el('overlay-title').innerHTML = content.title;
  el('overlay-description').textContent = content.description;
  el('play').innerHTML = `${content.button} <span aria-hidden="true">↗</span>`;
  el('start-hint').textContent = touchEnabled() ? 'TAP THE BUTTON TO CONTINUE' : content.hint;
  if (state.status === 'won') el('result-stats').innerHTML = `<div><span>YOUR TIME</span><strong>${formatTime(state.time)}</strong></div><div><span>PERSONAL BEST</span><strong>${formatTime(save.best ?? state.time)}</strong></div>`;
  announce(`${content.kicker} ${content.title.replace('<br>', ' ')} ${content.description}`);
}
syncPreferences(); updateUI();
let previous = performance.now();
function frame(now: number) {
  const dt = Math.min((now - previous) / 1000, 0.1); previous = now;
  if (state.status === 'playing') {
    accumulator += dt;
    let first = true;
    while (accumulator >= STEP && state.status === 'playing') {
      const input = controls.read();
      if (!first) { input.jump = false; input.shape = undefined; }
      step(state, input); first = false; accumulator -= STEP;
      for (const event of state.events) {
        renderer.event(state, event, save.preferences.reducedMotion);
        if (event === 'jump' || event === 'death' || event === 'shift' || event === 'win') audio.play(event);
        if (event === 'checkpoint') { audio.play('win'); toast(`Checkpoint ${state.checkpoint} activated`); }
        if (event === 'shard') { audio.play('shift'); toast('Pulse boost · 20% speed'); }
        if (event === 'launch') { audio.play('jump'); toast('Launch pad · go high'); }
        if (event === 'fall') toast('Platform dropping · move!');
        if (event === 'shortcut') toast(`${state.shortcutLabel} discovered`);
        if (event === 'blocked') toast('A little tight! Find more room to shift.');
        if (event === 'win') { newRecord = recordBest(save, state.time); persist(); }
        if (event === 'death' || event === 'win') controls.clear();
      }
    }
  } else {
    accumulator = 0;
    if (state.status === 'ready') {
      const previews = [350, 6350, 12350, 18350, 24350];
      const segment = Math.floor(now / 6500) % previews.length;
      const local = (now % 6500) / 6500;
      const eased = .5 - Math.cos(local * Math.PI) / 2;
      state.camera = Math.min(WORLD_WIDTH - WIDTH, previews[segment] + eased * 920);
      state.zone = zoneAt(state.camera + WIDTH / 2);
    }
  }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) el('toast').classList.remove('visible'); }
  renderer.draw(state, dt, now / 1000, save.preferences.reducedMotion); updateUI();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
