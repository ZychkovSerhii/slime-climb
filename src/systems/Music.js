// Музика без файлів: короткі чіптюн-петлі, написані тут нотами й програні WebAudio (див. Audio.js).
// Нотація патерну — токени через пробіл, один токен = одна 1/16:
//   'A2', 'C#4', 'Bb3' — нота; '.' — тягнути попередню; '-' — пауза; 'x' — удар шуму (малий барабан),
//   'k' — бочка (синус з падінням висоти), 'h' — хет (дуже короткий тихий шум).

import { BIOME_TRACKS } from './tracks/biomeTracks.js';
import { BOSS_TRACKS } from './tracks/bossTracks.js';

const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'A4' → 69, 'C#4' → 61, 'Bb3' → 58. */
export function noteToMidi(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Невідома нота: ${name}`);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + NOTE_INDEX[m[1]] + acc;
}

/** Патерн → події [{ step, midi | noise, len }] (len — у кроках 1/16). */
export function parsePattern(pattern) {
  const events = [];
  let last = null;
  pattern
    .trim()
    .split(/\s+/)
    .forEach((tok, step) => {
      if (tok === '.') {
        if (last) last.len += 1;
        return;
      }
      if (tok === '-') {
        last = null;
        return;
      }
      if (tok === 'x') last = { step, noise: true, len: 1 };
      else if (tok === 'k') last = { step, kick: true, len: 1 };
      else if (tok === 'h') last = { step, hat: true, len: 1 };
      else last = { step, midi: noteToMidi(tok), len: 1 };
      events.push(last);
    });
  return events;
}

/** Довжина треку в кроках 1/16 (за першим голосом; тести перевіряють, що всі однакові). */
export function trackSteps(track) {
  return track.voices[0].pattern.trim().split(/\s+/).length;
}

const bars = (...parts) => parts.join(' ');

/**
 * Треки. loop — грати по колу; інакше після кінця вмикається next.
 * voices: { wave ('square' | 'triangle' | 'sawtooth' | 'noise'), vol, pattern }.
 */
export const TRACKS = {
  // Бій з павучихою: ля мінор, напружений бас і проста тема
  bossSpider: {
    bpm: 140,
    loop: true,
    voices: [
      {
        wave: 'square',
        vol: 0.05,
        pattern: bars(
          'A2 - A2 - A3 - A2 - G2 - G2 - G3 - G2 -',
          'F2 - F2 - F3 - F2 - E2 - E2 - E3 - E2 -',
          'A2 - A2 - A3 - A2 - G2 - G2 - G3 - G2 -',
          'F2 - F2 - F3 - F2 - E2 - E2 - E3 - E2 -',
          'D2 - D2 - D3 - D2 - C2 - C2 - C3 - C2 -',
          'F2 - F2 - F3 - F2 - E2 - E2 - E3 - E2 -',
          'D2 - D2 - D3 - D2 - C2 - C2 - C3 - C2 -',
          'E2 - E2 - E3 - E2 - E2 - E2 - G#2 - B2 -',
        ),
      },
      {
        wave: 'triangle',
        vol: 0.09,
        pattern: bars(
          'A4 . . . C5 . B4 . A4 . . . E4 . . .',
          'F4 . . . A4 . G4 . E4 . . . . . - -',
          'A4 . . . C5 . E5 . D5 . C5 . B4 . . .',
          'C5 . . . A4 . F4 . E4 . . . . . - -',
          'F5 . . . E5 . D5 . E5 . . . C5 . . .',
          'A4 . . . C5 . B4 . G#4 . . . . . - -',
          'F5 . E5 . D5 . . . E5 . D5 . C5 . . .',
          'B4 . . . . . . . G#4 . . . E4 . . .',
        ),
      },
      { wave: 'noise', vol: 0.025, pattern: Array(8).fill('k - - - x - - - k - k - x - x -').join(' ') },
    ],
  },
  // Лють павучихи: та сама тональність, швидше і щільніше
  rageSpider: {
    bpm: 190,
    loop: true,
    voices: [
      {
        wave: 'sawtooth',
        vol: 0.04,
        pattern: bars(
          'A2 A2 A3 A2 A2 A2 A3 A2 G2 G2 G3 G2 G2 G2 G3 G2',
          'F2 F2 F3 F2 F2 F2 F3 F2 E2 E2 E3 E2 G#2 G#2 G#3 G#2',
        ),
      },
      {
        wave: 'square',
        vol: 0.05,
        pattern: bars('A4 - C5 - E5 - D5 C5 B4 - G4 - B4 - D5 -', 'C5 - A4 - F4 - A4 C5 B4 . . . G#4 . . .'),
      },
      { wave: 'noise', vol: 0.03, pattern: bars('x - x - x - x x x - x - x - x x', 'x - x - x - x x x - x - x x x x') },
    ],
  },
  // Перемога: коротка фанфара; далі — музика біому (next передає BossDirector: після ведмедя це та сама зима)
  victory: {
    bpm: 150,
    loop: false,
    voices: [
      { wave: 'square', vol: 0.07, pattern: 'C5 - E5 - G5 - C6 . . . . . - - - -' },
      { wave: 'triangle', vol: 0.09, pattern: 'C3 . . . G2 . . . C3 . . . . . - -' },
    ],
  },
  // ---- Представлення босів (етап 9, §9.3): по ~2 с (16 кроків при 120 bpm), своя тема для кожного
  // Павучиха: низький хроматичний спуск, моторошно
  introSpider: {
    bpm: 120,
    loop: false,
    voices: [
      { wave: 'square', vol: 0.06, pattern: 'A2 . A2 . G#2 . G#2 . G2 . G2 . F#2 . . .' },
      { wave: 'triangle', vol: 0.09, pattern: 'E5 . . . D#5 . . . D5 . . . A4 . . .' },
      { wave: 'noise', vol: 0.03, pattern: 'x - - - x - - - x - - - x - x x' },
    ],
  },
  // Шкодько: пустотлива мажорна «дражнилка»
  introShkodko: {
    bpm: 120,
    loop: false,
    voices: [
      { wave: 'square', vol: 0.06, pattern: 'G4 E4 G4 E4 A4 G4 E4 - C5 . B4 A4 G4 . . .' },
      { wave: 'triangle', vol: 0.09, pattern: 'C3 . G2 . C3 . G2 . F2 . G2 . C3 . . .' },
      { wave: 'noise', vol: 0.025, pattern: 'x - x - x - x - x - x - x x x -' },
    ],
  },
  // Білий ведмідь (етап 10): важкі кроки й ричання вгору
  introBear: {
    bpm: 120,
    loop: false,
    voices: [
      { wave: 'triangle', vol: 0.11, pattern: 'E2 . E2 . . . E2 . G2 . E2 . B2 . . .' },
      { wave: 'square', vol: 0.05, pattern: '. . . . B4 . . . . . C5 . D5 E5 . .' },
      { wave: 'noise', vol: 0.035, pattern: 'x - - - x - - - x - - - x x x x' },
    ],
  },
  // Вулканічний ведмідь (фідбек-13): кроки ведмедя на тон нижче і «тріск» лави
  introLavaBear: {
    bpm: 120,
    loop: false,
    voices: [
      { wave: 'triangle', vol: 0.11, pattern: 'D2 . D2 . . . D2 . F2 . D2 . A2 . . .' },
      { wave: 'square', vol: 0.05, pattern: '. . . . A4 . . . . . Bb4 . C5 D5 . .' },
      { wave: 'noise', vol: 0.035, pattern: 'x - x - x - - - x - x - x x x x' },
    ],
  },
  // Пан Казан (етап 11): важке «бульк» на басу і кипіння вгору
  introKazan: {
    bpm: 120,
    loop: false,
    voices: [
      { wave: 'triangle', vol: 0.11, pattern: 'C2 . . C2 . . Eb2 . C2 . . G2 . F#2 . .' },
      { wave: 'square', vol: 0.05, pattern: '. . G4 . Ab4 . G4 . . Bb4 . C5 Db5 C5 . .' },
      { wave: 'noise', vol: 0.035, pattern: 'x - x - - x - x x - x - x x x x' },
    ],
  },
  // Мрець-Велетень (біом 5): глухі кроки й стогін униз
  introZombie: {
    bpm: 112,
    loop: false,
    voices: [
      { wave: 'triangle', vol: 0.11, pattern: 'F2 . . . F2 . . . E2 . . . Eb2 . D2 .' },
      { wave: 'square', vol: 0.05, pattern: '. . C5 . . . B4 . . . Bb4 . A4 . Ab4 .' },
      { wave: 'noise', vol: 0.035, pattern: 'x - - - x - - - x - - - x - x x' },
    ],
  },
  // Плаксій (бос 6): плаксиве «у-у-у» вниз і різкий вереск наприкінці
  introPlaksiy: {
    bpm: 104,
    loop: false,
    voices: [
      { wave: 'triangle', vol: 0.1, pattern: 'D3 . . . D3 . . . C#3 . . . C3 . . .' },
      { wave: 'square', vol: 0.05, pattern: 'A5 . G5 . F5 . . . E5 . D5 . . . D6 .' },
      { wave: 'noise', vol: 0.03, pattern: 'x - - - - - x - x - - - - - x x' },
    ],
  },
  // Коля: в'язке «буль-буль» униз і важкий бас
  introKolya: {
    bpm: 120,
    loop: false,
    voices: [
      { wave: 'triangle', vol: 0.1, pattern: 'D3 . . . D3 . C3 . Bb2 . . . A2 . . .' },
      { wave: 'square', vol: 0.05, pattern: 'F5 D5 - F5 D5 - E5 C#5 - D5 . . A4 . . .' },
      { wave: 'noise', vol: 0.03, pattern: 'x - - x - - x - x - - x - - x -' },
    ],
  },
  ...BIOME_TRACKS,
  ...BOSS_TRACKS,
};

const BIOME_MUSIC = { cave: 'cave', winter: 'winter', bamboo: 'bamboo', lava: 'lava', grass: 'grass', hell: 'hell' };
const BOSS_MUSIC = { spider: 'bossSpider', bear: 'bossBear', lavaBear: 'bossBear', shkodko: 'bossShkodko', kolya: 'bossKolya', kazan: 'bossKazan', zombie: 'bossZombie', plaksiy: 'bossPlaksiy' };
const RAGE_MUSIC = { spider: 'rageSpider', shkodko: 'rageShkodko', kolya: 'rageKolya', kazan: 'rageKazan', zombie: 'rageZombie', plaksiy: 'ragePlaksiy' };

/** Трек біому (невідомий біом — печера). */
export function biomeMusic(biome) {
  return BIOME_MUSIC[biome] ?? 'cave';
}

/** Бойовий трек боса (ключ відрізка: spider, bear…). */
export function bossMusic(boss) {
  return BOSS_MUSIC[boss] ?? 'bossSpider';
}

/** Трек люті боса; у боса без люті (ведмідь) — його ж бойовий. */
export function rageMusic(boss) {
  return RAGE_MUSIC[boss] ?? bossMusic(boss);
}
