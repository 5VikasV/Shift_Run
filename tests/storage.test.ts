import { describe, expect, it } from 'vitest';
import { readSave, writeSave, recordBest } from '../src/storage';

describe('local progress', () => {
  it('survives disabled or malformed browser storage', () => {
    expect(readSave({ getItem: () => '{broken' }).best).toBeNull();
    expect(readSave({ getItem: () => { throw new Error('blocked'); } }).preferences.volume).toBe(0.35);
    expect(writeSave(readSave(), { setItem: () => { throw new Error('full'); } })).toBe(false);
  });
  it('validates stored values and honors reduced motion by default', () => {
    const data = readSave({ getItem: () => JSON.stringify({ best: -1, preferences: { volume: 500, muted: 'false' } }) }, true);
    expect(data.best).toBeNull(); expect(data.preferences.volume).toBe(1);
    expect(data.preferences.muted).toBe(false); expect(data.preferences.reducedMotion).toBe(true);
  });
  it('records only faster completed times and restores preferences after a reload', () => {
    let serialized = '';
    const storage = { getItem: () => serialized, setItem: (_: string, value: string) => { serialized = value; } };
    const data = readSave();
    expect(recordBest(data, 34)).toBe(true); expect(recordBest(data, 36)).toBe(false);
    expect(recordBest(data, 29)).toBe(true); data.preferences.muted = true;
    expect(writeSave(data, storage)).toBe(true);
    expect(readSave(storage)).toEqual(data);
  });
});
