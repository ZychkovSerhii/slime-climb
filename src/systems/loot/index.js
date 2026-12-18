// Трофеї-5: зведення текстів нових карток босів (кожен бос — свій файл у цій теці).
import * as shkodko from './shkodko.js';
import * as kolya from './kolya.js';
import * as kazan from './kazan.js';
import * as zombie from './zombie.js';
import * as plaksiy from './plaksiy.js';

const PARTS = [shkodko, kolya, kazan, zombie, plaksiy];
export const NEW_LOOT_TEXT = Object.assign({}, ...PARTS.map((p) => p.TEXT));
export const NEW_LOOT_NAMES = Object.assign({}, ...PARTS.map((p) => p.NAMES));
export const NEW_LOOT_CODEX = Object.assign({}, ...PARTS.map((p) => p.CODEX));
