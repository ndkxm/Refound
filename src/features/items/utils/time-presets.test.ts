import { presetTime } from './time-presets';

const now = new Date('2026-11-29T07:05:00.000Z');

describe('presetTime', () => {
  it('lùi đúng khoảng của từng mốc', () => {
    expect(presetTime('now', now)).toBe('2026-11-29T07:05:00.000Z');
    expect(presetTime('30m', now)).toBe('2026-11-29T06:35:00.000Z');
    expect(presetTime('2h', now)).toBe('2026-11-29T05:05:00.000Z');
    expect(presetTime('1d', now)).toBe('2026-11-28T07:05:00.000Z');
  });
});
