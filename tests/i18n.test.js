// Патч 2026-12-21, етап В: мова UK/EN. Ядро (L, tn, збереження) і сторож — у кожної назви з даних є переклад.
import { afterEach, describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { EN_NAMES } from '../src/i18n/names.js';
import { L, getLang, resetLangCache, setLang, tn } from '../src/i18n/index.js';
import { ENEMIES } from '../src/systems/CodexEnemies.js';
import { BIOMES } from '../src/systems/Codex.js';
import { LOOT_TEXT, cardText } from '../src/systems/CardText.js';
import { CARD_IDS } from '../src/systems/Progression.js';
import { BOSS_LOOT_IDS } from '../src/systems/BossLoot.js';
import { PRESETS } from '../src/systems/Tuning.js';

const mem = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};

afterEach(() => {
  globalThis.localStorage = undefined;
  resetLangCache();
});

describe('ядро мови', () => {
  test('типово українська; L і tn повертають українську', () => {
    globalThis.localStorage = mem();
    resetLangCache();
    expect(getLang()).toBe('uk');
    expect(L('Магазин', 'Shop')).toBe('Магазин');
    expect(tn('Кроки')).toBe('Кроки');
  });
  test('англійська зберігається й перемикає L і tn; немає перекладу — українська', () => {
    globalThis.localStorage = mem();
    resetLangCache();
    setLang('en');
    resetLangCache();
    expect(getLang()).toBe('en');
    expect(L('Магазин', 'Shop')).toBe('Shop');
    expect(L('Лише українська')).toBe('Лише українська');
    expect(tn('Кроки')).toBe('gold');
    expect(tn('Твоя матуся')).toBe('Your mom');
    expect(tn('Велетенська павучиха')).toBe('The Giant Spider');
    expect(tn('Чогось немає')).toBe('Чогось немає');
  });
  test('сміття в сховищі — українська', () => {
    globalThis.localStorage = mem();
    globalThis.localStorage.setItem('slime-climb:lang', 'fr');
    resetLangCache();
    expect(getLang()).toBe('uk');
  });
});

/** Усі рядки з даних, які показуються як назви: name/short/title/caption/nameLater у BALANCE. */
function balanceNames() {
  const out = new Set();
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string' && ['name', 'short', 'title', 'caption', 'nameLater'].includes(k)) out.add(v);
      else if (typeof v === 'object') walk(v);
    }
  };
  walk(BALANCE);
  return [...out];
}

describe('сторож перекладу назв', () => {
  test('назви й підписи з BALANCE', () => {
    expect(balanceNames().filter((n) => !(n in EN_NAMES))).toEqual([]);
  });
  test('вороги довідника', () => {
    const names = Object.values(ENEMIES).map((f) => f().name);
    expect(names.filter((n) => !(n in EN_NAMES))).toEqual([]);
  });
  test('біоми', () => {
    expect(Object.values(BIOMES).filter((n) => !(n in EN_NAMES))).toEqual([]);
  });
  test('заголовки трофеїв', () => {
    const titles = Object.values(LOOT_TEXT).map((f) => f().title);
    expect(titles.filter((n) => !(n in EN_NAMES))).toEqual([]);
  });
  test('набори складності', () => {
    const names = Object.values(PRESETS).map((p) => p.name);
    expect(names.filter((n) => !(n in EN_NAMES))).toEqual([]);
  });
  test('переклади не порожні й без кирилиці', () => {
    const bad = Object.entries(EN_NAMES).filter(([, en]) => !en || /[а-яіїєґ]/i.test(en));
    expect(bad).toEqual([]);
  });
});

const CYR = /[а-яіїєґ]/i;

describe('картки рівня англійською — без кирилиці', () => {
  const ids = [
    ...CARD_IDS,
    ...Object.keys(BALANCE.weapons).filter((w) => w !== 'start').flatMap((w) => [`weapon:${w}`, `upgrade:${w}`]),
    ...Object.values(BOSS_LOOT_IDS).flat().map((id) => `loot:${id}`),
    'lootSkip', 'slot:0', 'slot:keep',
  ];
  test.each(ids)('%s', (id) => {
    globalThis.localStorage = mem();
    setLang('en');
    resetLangCache();
    const arsenal = { slots: ['start', 'axe'], pending: 'fire', progress: {}, upgrades: { axe: 4 } };
    for (const n of [0, 1, 4, 7, 13]) {
      const t = cardText(id, { [id]: n }, { ...arsenal, upgrades: { axe: n, [id.slice(8)]: n } });
      const all = [t.title, t.desc, t.perk, t.hint].filter(Boolean).join(' | ');
      expect(all, all).not.toMatch(CYR);
    }
  });
});

describe('довідник англійською — без кирилиці', () => {
  test('кожен запис: назва, опис, факти', async () => {
    globalThis.localStorage = mem();
    setLang('en');
    resetLangCache();
    const { buildCodex } = await import('../src/systems/Codex.js');
    const bad = buildCodex()
      .map((e) => [e.id, [e.name, e.desc, ...e.facts].join(' | ')])
      .filter(([, t]) => CYR.test(t));
    expect(bad).toEqual([]);
  });
});

describe('«Що нового» англійською', () => {
  test('верхній випуск має переклад з тією ж кількістю пунктів, без кирилиці', async () => {
    const { PATCH_NOTES } = await import('../src/config/patchNotes.js');
    const top = PATCH_NOTES[0];
    expect(top.en?.items.length).toBe(top.items.length);
    expect([top.en.title, ...top.en.items].join(' ')).not.toMatch(CYR);
  });
  test('notesToShow віддає переклад англійською', async () => {
    globalThis.localStorage = mem();
    setLang('en');
    resetLangCache();
    const { notesToShow } = await import('../src/systems/PatchNotes.js');
    const [n] = notesToShow();
    expect(n.title).not.toMatch(CYR);
  });
});

describe('автонік і текст аварії — мовою гри', () => {
  test('англійською без кирилиці, і нік проходить перевірку сервера', async () => {
    globalThis.localStorage = mem();
    setLang('en');
    resetLangCache();
    const { autoNick } = await import('../src/systems/Leaderboard.js');
    const { validateNick } = await import('../src/systems/LeaderboardRules.js');
    const { crashText } = await import('../src/systems/CrashGuard.js');
    expect(autoNick('ffffff0000000000')).toBe('Player-7215');
    for (let n = 0; n < 10000; n += 1) {
      const nick = autoNick(n.toString(16).padStart(6, '0'));
      expect(validateNick(nick).ok, nick).toBe(true);
    }
    expect(crashText(null)).not.toMatch(CYR);
  });
});
