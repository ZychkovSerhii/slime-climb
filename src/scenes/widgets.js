// Патч 2026-12-26: спільний вигляд екранів меню (магазин, налаштування, досягнення) — тло, шапка з монетами, картки,
// перемикачі, сегменти, кнопки-пігулки. Лише малювання й натиски; логіки гри немає. HTML-вікна мають ті самі кольори.
import { fromCanvas, textStyle } from './ui.js';
import { L } from '../i18n/index.js';

export const UI = {
  bgTop: 0x1d3a28, bgBottom: 0x070f0a, brick: 0x2c5239,
  card: 0x14251a, cardLit: 0x1e3b27, line: 0x2f5a3c, lineLit: 0x9cff57,
  green: 0x3ccf6a, gold: 0xffd84a, off: 0x3a4a40, ink: 0x0b1610,
  text: '#f2fff2', dim: '#9fbfa4', lime: '#9cff57', goldText: '#ffd84a', inkText: '#0b1610',
};
export const bold = (size, color = UI.text) => ({ ...textStyle(size, color), fontStyle: 'bold' });
export const HEADER_H = 118;
export const FOOTER_H = 124;

/** Тло екрана: градієнт і розсип цеглин зі стіни гри (місця сталі, не випадкові). */
export function screenBackground(scene) {
  const { width, height } = scene.scale;
  const g = scene.add.graphics();
  g.fillGradientStyle(UI.bgTop, UI.bgTop, UI.bgBottom, UI.bgBottom, 1).fillRect(0, 0, width, height);
  for (let i = 0; i < 26; i++) {
    const x = (i * 283) % width;
    const y = (i * 197 + (i % 3) * 61) % height;
    g.fillStyle(UI.brick, 0.1 + (i % 4) * 0.03).fillRoundedRect(x - 30, y, 60 + (i % 3) * 22, 26, 6);
  }
  return g;
}

/** Шапка: назва ліворуч, пігулка з Шагами праворуч (steps == null — без неї). */
export function header(scene, title, steps = null) {
  const { width } = scene.scale;
  const y = HEADER_H / 2 + 8;
  scene.add.text(32, y, title, bold(50, UI.lime)).setOrigin(0, 0.5);
  if (steps == null) return;
  const label = scene.add.text(width - 52, y, String(steps), bold(34, UI.goldText)).setOrigin(1, 0.5);
  const w = label.width + 92;
  const g = scene.add.graphics();
  g.fillStyle(UI.ink, 0.75).fillRoundedRect(width - 28 - w, y - 30, w, 60, 30);
  g.lineStyle(3, UI.gold, 0.7).strokeRoundedRect(width - 28 - w, y - 30, w, 60, 30);
  scene.children.moveBelow(g, label);
  scene.add.image(width - 28 - w + 34, y, 'iconCoin', 0).setScale(0.9);
}

/** Картка з рамкою; x, y — лівий верхній кут. lit — вибрана чи активна. */
export function card(scene, x, y, w, h, { fill = UI.card, alpha = 0.92, line = UI.line, lineW = 2, r = 20 } = {}) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.28).fillRoundedRect(x, y + 5, w, h, r); // тінь
  g.fillStyle(fill, alpha).fillRoundedRect(x, y, w, h, r);
  if (lineW) g.lineStyle(lineW, line, 1).strokeRoundedRect(x, y, w, h, r);
  return g;
}

/** Зона натиску x, y, w, h (лівий верхній кут). onTap — лише якщо палець на полотні, а не на HTML-вікні. */
export function tapZone(scene, x, y, w, h, onTap) {
  const z = scene.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true });
  z.on('pointerdown', (p) => {
    if (fromCanvas(scene, p)) onTap(p);
  });
  return z;
}

const PILL = {
  gold: { fill: UI.gold, shade: 0xb98a12, text: UI.inkText },
  green: { fill: UI.green, shade: 0x1f8a4c, text: UI.inkText },
  dark: { fill: 0x26402f, shade: 0x132219, text: UI.text },
  off: { fill: 0x2a332d, shade: 0x161c18, text: '#8a9a8e' },
};

/** Кнопка-пігулка з «товщиною» знизу; cx, cy — центр. icon — спрайт ліворуч від напису. Повертає напис. */
export function pill(scene, cx, cy, w, h, label, onTap, { kind = 'dark', size = 30, icon = null } = {}) {
  const k = PILL[kind];
  const r = Math.min(h / 2, 26);
  const g = scene.add.graphics();
  g.fillStyle(k.shade, 1).fillRoundedRect(cx - w / 2, cy - h / 2 + 6, w, h, r);
  g.fillStyle(k.fill, 1).fillRoundedRect(cx - w / 2, cy - h / 2, w, h, r);
  g.fillStyle(0xffffff, 0.22).fillRoundedRect(cx - w / 2 + r, cy - h / 2 + 4, w - 2 * r, 3, 1); // відблиск угорі
  const t = scene.add.text(cx, cy, label, bold(size, k.text)).setOrigin(0.5);
  if (t.width > w - 28 - (icon ? 40 : 0)) t.setScale((w - 28 - (icon ? 40 : 0)) / t.width);
  if (icon) {
    t.x += 20;
    scene.add.image(t.x - t.displayWidth / 2 - 24, cy, icon, 0).setScale(0.72);
  }
  if (onTap) t.zone = tapZone(scene, cx - w / 2, cy - h / 2, w, h, onTap);
  return t;
}

/** Нижня «← Назад» на всіх екранах меню. */
export function footerBack(scene, { cx = scene.scale.width / 2, w = 280, to = 'Menu' } = {}) {
  return pill(scene, cx, scene.scale.height - FOOTER_H / 2 - 6, w, 74, L('← Назад', '← Back'), () => scene.scene.start(to), { size: 32 });
}

/** Перемикач увімк./вимк. (cx, cy — центр). set(on) пересуває повзунок. */
export function toggle(scene, cx, cy, on) {
  const W = 92;
  const H = 50;
  const g = scene.add.graphics();
  const state = { p: on ? 1 : 0 };
  const paint = () => {
    g.clear();
    g.fillStyle(state.p > 0.5 ? UI.green : UI.off, 1).fillRoundedRect(cx - W / 2, cy - H / 2, W, H, H / 2);
    const x = cx - W / 2 + H / 2 + state.p * (W - H);
    g.fillStyle(0x000000, 0.25).fillCircle(x, cy + 3, H / 2 - 5);
    g.fillStyle(0xffffff, 1).fillCircle(x, cy, H / 2 - 5);
  };
  paint();
  return { set: (v) => scene.tweens.add({ targets: state, p: v ? 1 : 0, duration: 130, onUpdate: paint, onComplete: paint }) };
}

/** Сегменти (вкладки, мова): items [{ id, label, icon }], x, y — лівий верхній кут. */
export function segments(scene, x, y, w, h, items, active, onPick, size = 28) {
  const g = scene.add.graphics();
  const r = Math.min(24, h / 2);
  g.fillStyle(UI.ink, 0.8).fillRoundedRect(x, y, w, h, r);
  g.lineStyle(2, UI.line, 1).strokeRoundedRect(x, y, w, h, r);
  const cw = w / items.length;
  items.forEach((it, i) => {
    const on = it.id === active;
    if (on) g.fillStyle(UI.green, 1).fillRoundedRect(x + i * cw + 5, y + 5, cw - 10, h - 10, r - 5);
    const t = scene.add.text(x + (i + 0.5) * cw + (it.icon ? 22 : 0), y + h / 2, it.label, bold(size, on ? UI.inkText : UI.dim)).setOrigin(0.5);
    if (it.icon) scene.add.image(t.x - t.width / 2 - 28, y + h / 2, it.icon, 0).setScale(0.85).setAlpha(on ? 1 : 0.6);
    tapZone(scene, x + i * cw, y, cw, h, () => !on && onPick(it.id));
  });
}
