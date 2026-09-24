export interface Preferences { muted: boolean; volume: number; reducedMotion: boolean }
export interface SaveData { best: number | null; preferences: Preferences }
const KEY = 'shift-run:v1';
export function readSave(storage?: Pick<Storage, 'getItem'>, reduceMotion = false): SaveData {
  const fallback: SaveData = { best: null, preferences: { muted: false, volume: 0.35, reducedMotion: reduceMotion } };
  try {
    const data = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (!data || typeof data !== 'object') return fallback;
    const prefs = data.preferences ?? {};
    return {
      best: typeof data.best === 'number' && Number.isFinite(data.best) && data.best > 0 ? data.best : null,
      preferences: {
        muted: typeof prefs.muted === 'boolean' ? prefs.muted : false,
        volume: typeof prefs.volume === 'number' && Number.isFinite(prefs.volume) ? Math.max(0, Math.min(1, prefs.volume)) : 0.35,
        reducedMotion: typeof prefs.reducedMotion === 'boolean' ? prefs.reducedMotion : reduceMotion,
      },
    };
  } catch { return fallback; }
}
export function writeSave(data: SaveData, storage?: Pick<Storage, 'setItem'>): boolean {
  try { if (!storage) return false; storage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
}
export function recordBest(data: SaveData, time: number): boolean {
  if (!Number.isFinite(time) || time <= 0 || (data.best !== null && time >= data.best)) return false;
  data.best = time; return true;
}
