import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { bossIntroInfo, bossName, INTRO_BOSSES, introCanSkip, introDone } from '../src/systems/BossIntro.js';
import { SPRITES } from '../src/art/sprites/index.js';
import { TRACKS, trackSteps } from '../src/systems/Music.js';

describe('представлення босів', () => {
  test('усі боси й ведмідь (етап 10), ім\'я з BALANCE, спрайт і мелодія існують', () => {
    expect(INTRO_BOSSES).toEqual(['spider', 'shkodko', 'kolya', 'bear', 'lavaBear', 'kazan', 'zombie', 'plaksiy']);
    const names = { spider: BALANCE.boss.nameLater, shkodko: BALANCE.shkodko.name, kolya: BALANCE.kolya.name, bear: BALANCE.bearBoss.name, lavaBear: BALANCE.lavaBear.name, kazan: BALANCE.kazan.name, zombie: BALANCE.zombie.name, plaksiy: BALANCE.plaksiy.name };
    const keys = new Set(SPRITES.map((s) => s.key));
    for (const b of INTRO_BOSSES) {
      const i = bossIntroInfo(b, 1);
      expect(i.name).toBe(names[b]);
      expect(i.subtitle).toBe('Рівень 2');
      expect(keys.has(i.sprite), i.sprite).toBe(true);
      expect(TRACKS[i.music], i.music).toBeDefined();
    }
  });

  test("фідбек-14: павучиха на 1-му колі «Велетенський павучара», з 2-го — «Твоя мамаша»", () => {
    expect(bossName('spider', 0)).toBe('Велетенський павучара');
    expect(bossIntroInfo('spider', 0).name).toBe('Велетенський павучара');
    expect(bossName('spider', 1)).toBe('Твоя мамаша');
    expect(bossName('spider', 2)).toBe('Твоя мамаша');
    expect(bossName('kazan', 0)).toBe(bossName('kazan', 2));
  });

  test('мелодія своя для кожного, одноразова, ~2 с', () => {
    const music = INTRO_BOSSES.map((b) => bossIntroInfo(b).music);
    expect(new Set(music).size).toBe(INTRO_BOSSES.length);
    for (const m of music) {
      const t = TRACKS[m];
      expect(t.loop, m).toBe(false);
      const sec = trackSteps(t) / ((t.bpm / 60) * 4);
      expect(sec, m).toBeGreaterThanOrEqual(1.5);
      expect(sec, m).toBeLessThanOrEqual(2.5);
    }
  });

  test('пропустити — після 1 с, саме закривається на 2,5 с', () => {
    expect(introCanSkip(999)).toBe(false);
    expect(introCanSkip(1000)).toBe(true);
    expect(introDone(2499)).toBe(false);
    expect(introDone(2500)).toBe(true);
  });
});

describe('фідбек-10: рівень боса', () => {
  test('з 2-го кола підпис над смугою HP — з рівнем', async () => {
    const { bossLabel } = await import('../src/systems/BossIntro.js');
    expect(bossLabel('Твоя мамаша', 0)).toBe('ТВОЯ МАМАША');
    expect(bossLabel('Твоя мамаша', 1)).toBe('ТВОЯ МАМАША · РІВЕНЬ 2');
    expect(bossLabel(null, 2)).toBe('БОС · РІВЕНЬ 3');
  });
});

describe('фідбек-17: довге ім\'я боса', () => {
  test('fitScale зменшує лише надто широкий текст', async () => {
    const { fitScale } = await import('../src/systems/BossIntro.js');
    expect(fitScale(800, 662.4)).toBeCloseTo(0.828, 3);
    expect(fitScale(500, 662.4)).toBe(1);
    expect(fitScale(662.4, 662.4)).toBe(1);
    expect(fitScale(0, 662.4)).toBe(1);
  });
});
