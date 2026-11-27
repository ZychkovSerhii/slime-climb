// Перемикач старої / HD-графіки (апскейл ×2, docs/art-upscale/PLAN.md). Без Phaser.
// HD-спрайт — окремий файл у sprites_hd/ з тим самим key, w, h, назвами й порядком кадрів і анімаціями,
// лише детальніша сітка (cell 2). Старі файли не чіпаємо: перемикач вирішує, яку версію малювати.
// Режим ставить BootScene до buildArt; змінюється з меню — через перезапуск сторінки.
import { SPRITES } from './sprites/index.js';
import { HD_SPRITES } from './sprites_hd/index.js';
import { BACKGROUNDS } from './backgrounds/index.js';
import { HD_BACKGROUNDS } from './backgrounds_hd/index.js';
import { frameNames } from './grid.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Чим HD-версія спрайта несумісна зі старою (порожньо — можна підміняти). */
export function spriteCompatErrors(base, hd) {
  const errs = [];
  const k = base.key;
  if (hd.key !== k) errs.push(`${k}: інший key '${hd.key}'`);
  if (hd.w !== base.w || hd.h !== base.h) errs.push(`${k}: w×h ${hd.w}×${hd.h}, а має бути ${base.w}×${base.h} (хітбокси)`);
  const bf = base.draw ? ['base'] : frameNames(base);
  const hf = hd.draw ? ['base'] : frameNames(hd);
  if (!same(bf, hf)) errs.push(`${k}: кадри [${hf}] замість [${bf}] (назви й порядок — як у старому)`);
  if (!same(Object.keys(base.anims ?? {}).sort(), Object.keys(hd.anims ?? {}).sort())) errs.push(`${k}: анімації не ті самі`);
  return errs;
}

/** Чим HD-фон несумісний зі старим. */
export function bgCompatErrors(base, hd) {
  const errs = [];
  if (hd.key !== base.key) errs.push(`${base.key}: інший key '${hd.key}'`);
  if (hd.tileW !== base.tileW || hd.tileH !== base.tileH) errs.push(`${base.key}: інший розмір плитки`);
  if (hd.parallax !== base.parallax) errs.push(`${base.key}: інший паралакс`);
  return errs;
}

/** Старий список, де кожен сумісний HD-елемент замінив свого тезку; несумісний — попередження й старий. */
export function mergeArt(base, hd, compat, warn = (m) => console.warn(m)) {
  const byKey = new Map(hd.map((x) => [x.key, x]));
  return base.map((b) => {
    const h = byKey.get(b.key);
    if (!h) return b;
    const errs = compat(b, h);
    if (errs.length === 0) return h;
    warn(`[art] HD ${b.key} несумісний, беру стару версію: ${errs.join('; ')}`);
    return b;
  });
}

/** Увімкнути HD: ?hd=1 / ?hd=0 (для перевірок) сильніше за налаштування гравця. */
export function wantHd(settings, search = '') {
  const q = new URLSearchParams(search).get('hd');
  if (q === '1') return true;
  if (q === '0') return false;
  return settings?.artHd === true;
}

let hd = false;
let sprites = SPRITES;
let backgrounds = BACKGROUNDS;

export function setArtHd(on) {
  hd = on === true;
  sprites = hd ? mergeArt(SPRITES, HD_SPRITES, spriteCompatErrors) : SPRITES;
  backgrounds = hd ? mergeArt(BACKGROUNDS, HD_BACKGROUNDS, bgCompatErrors) : BACKGROUNDS;
}

export const isArtHd = () => hd;
/** Є хоч один HD-спрайт чи фон — інакше перемикач у меню не показуємо. */
export const hdAvailable = () => HD_SPRITES.length + HD_BACKGROUNDS.length > 0;
export const activeSprites = () => sprites;
export const activeBackgrounds = () => backgrounds;
export const activeSprite = (key) => sprites.find((s) => s.key === key);
