import { describe, expect, test } from 'vitest';
import { defaultSettings, loadSettings } from '../src/systems/Settings.js';

const mem = (init = {}) => ({ getItem: (k) => init[k] ?? null });

// 2026-11-28: перемикачі снігу, туману й іскор прибрано з меню — завжди типові, навіть якщо раніше вимикали
describe('налаштування', () => {
  test('новий гравець — сніг, туман і іскри увімкнено', () => expect(loadSettings(mem())).toEqual({ snow: true, fog: true, embers: true }));
  test('старе «вимк.» більше не діє', () => {
    expect(loadSettings(mem({ 'slime-climb.settings': '{"snow":false,"fog":false,"embers":false}' }))).toEqual(defaultSettings());
  });
  test('зламане або відсутнє сховище — типові, не кидає', () => {
    expect(loadSettings(null)).toEqual(defaultSettings());
    expect(loadSettings({ getItem: () => { throw new Error('x'); } })).toEqual(defaultSettings());
  });
});
