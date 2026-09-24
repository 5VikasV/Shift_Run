import jumpUrl from '../Sounds/jump.wav?url';
import deathUrl from '../Sounds/death.wav?url';
import shapeUrl from '../Sounds/shape.wav?url';
import type { Preferences } from './storage';

export class GameAudio {
  private context?: AudioContext;
  private buffers = new Map<string, AudioBuffer>();
  private loading = false;
  private sources = new Set<AudioBufferSourceNode>();
  constructor(private preferences: Preferences) {}
  async unlock() {
    try {
      this.context ??= new AudioContext();
      await this.context.resume();
      if (this.loading) return;
      this.loading = true;
      await Promise.allSettled(Object.entries({ jump: jumpUrl, death: deathUrl, shift: shapeUrl }).map(async ([name, url]) => {
        const response = await fetch(url);
        if (response.ok) this.buffers.set(name, await this.context!.decodeAudioData(await response.arrayBuffer()));
      }));
    } catch { /* Audio is optional; the run stays playable when audio is unavailable. */ }
  }
  play(name: 'jump' | 'death' | 'shift' | 'win') {
    const buffer = this.buffers.get(name === 'win' ? 'shift' : name), context = this.context;
    if (!buffer || !context || context.state !== 'running' || this.preferences.muted || this.preferences.volume === 0) return;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer; gain.gain.value = this.preferences.volume * 0.4;
    if (name === 'win') source.playbackRate.value = 1.3;
    source.connect(gain).connect(context.destination);
    source.onended = () => { this.sources.delete(source); source.disconnect(); gain.disconnect(); };
    this.sources.add(source); source.start();
  }
  stop() { for (const source of this.sources) source.stop(); this.sources.clear(); }
}
