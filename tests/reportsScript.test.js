import { describe, expect, test } from 'vitest';
import { eventLine, parseRows, renderReport } from '../scripts/reports.mjs';

const row = {
  id: 7, device: 'ef2733aabbccddee', build: 'abc1234', text: 'Бос зник\nі все', shot: 'data:image/jpeg;base64,AAAA', created_at: Date.UTC(2026, 11, 1, 20, 5),
  data: JSON.stringify({
    state: { t: 125, biome: 'lava', stage: 'fight', loop: 0, variant: 'Норма', boss: { type: 'kazan', hp: 300 }, lives: 2, maxLives: 4, level: 9, slots: ['start', 'axe'], picks: { damage: 2, hat: 1 }, forms: [] },
    log: [{ t: 120.5, k: 'hit', src: 'bat', n: 1 }, { t: 121, k: 'lives', v: 1 }],
    dev: { maker: 'samsung', model: 'SM-A525F', os: 'android', osVer: '14', screen: '1080x2400' },
  }),
};

describe('scripts/reports.mjs', () => {
  test('parseRows читає вивід wrangler --json і розбирає data', () => {
    const rows = parseRows(JSON.stringify([{ results: [row], success: true }]));
    expect(rows).toHaveLength(1);
    expect(rows[0].data.state.biome).toBe('lava');
    expect(parseRows(JSON.stringify([{ ...row, data: '{bad' }]))[0].data).toEqual({});
  });
  test('eventLine — хвилини:секунди, вид і поля', () => {
    expect(eventLine({ t: 120.5, k: 'hit', src: 'bat', n: 1 })).toBe('2:00 hit src=bat n=1');
    expect(eventLine({ t: 5, k: 'swap' })).toBe('0:05 swap');
  });
  test('renderReport — головне на місці, ID пристрою скорочено', () => {
    const md = renderReport(parseRows(JSON.stringify([row]))[0]);
    expect(md).toContain('# Звіт #7 — 2026-12-01 20:05 UTC');
    expect(md).toContain('> Бос зник\n> і все');
    expect(md).toContain('`ef2733`');
    expect(md).not.toContain('ef2733aabb');
    expect(md).toContain('Бос: kazan (HP 300)');
    expect(md).toContain('Картки: damage×2, hat');
    expect(md).toContain('2:01 lives v=1');
    expect(md).toContain('7.jpg');
  });
});
