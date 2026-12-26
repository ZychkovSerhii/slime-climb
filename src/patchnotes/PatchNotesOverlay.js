// Вікно «Що нового» (фідбек-8): HTML-шар поверх меню, як довідник і «Лідери» — довгий список зручно гортати пальцем.
import { PATCH_NOTES } from '../config/patchNotes.js';
import { noteDate, notesToShow } from '../systems/PatchNotes.js';
import { L } from '../i18n/index.js';

// Патч 2026-12-26: стрічка всіх випусків — свіжий зверху з позначкою «Нове», попередні нижче.
const CSS = `
.pn{position:fixed;inset:0;z-index:21;display:flex;align-items:center;justify-content:center;background:rgba(5,10,7,.82);
  font:16px/1.4 sans-serif;color:#f2fff2;padding:calc(env(safe-area-inset-top) + 12px) 12px calc(env(safe-area-inset-bottom) + 12px)}
.pn[hidden]{display:none}
.pn-box{width:100%;max-width:560px;max-height:100%;display:flex;flex-direction:column;background:linear-gradient(#1d3a28,#0b1610);
  border:2px solid #2f5a3c;border-radius:22px;overflow:hidden}
.pn h1{margin:0;padding:14px 18px 10px;font-size:26px;color:#9cff57}
.pn-list{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:4px 14px 14px}
.pn-item{position:relative;margin-left:8px;padding:0 0 18px 20px;border-left:2px solid #2f5a3c}
.pn-item:last-child{border-color:transparent}
.pn-item::before{content:"";position:absolute;left:-8px;top:5px;width:14px;height:14px;border-radius:50%;box-sizing:border-box;background:#0b1610;border:3px solid #3c7a50}
.pn-item.new::before{background:#ffd84a;border-color:#ffd84a}
.pn-card{background:#14251a;border:1px solid #2f5a3c;border-radius:16px;padding:12px 14px}
.new .pn-card{border:2px solid #ffd84a;background:#1e3b27}
.pn-date{display:flex;gap:8px;align-items:center;font-size:14px;color:#9fbfa4;margin-bottom:6px;min-height:22px}
.pn-tag{background:#ffd84a;color:#0b1610;font-weight:800;border-radius:8px;padding:1px 8px}
.pn h2{font-size:19px;color:#ffd84a;margin:0 0 6px}
.pn ul{margin:0;padding-left:20px}
.pn li{margin:5px 0}
.pn-old{margin:6px 0 14px 28px;font-size:14px;font-weight:700;color:#9fbfa4;letter-spacing:.04em}
.pn button{font:inherit;font-size:20px;font-weight:700;color:#0b1610;background:#3ccf6a;border:0;border-radius:16px;box-shadow:0 4px 0 #1f8a4c;
  padding:12px;margin:10px 14px 16px}
`;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/** Створює (один раз) шар «Що нового». Повертає { open(onClose), close, isOpen }. */
export function createPatchNotes(parent = document.body, notes = PATCH_NOTES) {
  const style = el('style');
  style.textContent = CSS;
  document.head.append(style);
  const root = el('section', 'pn');
  root.hidden = true;
  root.setAttribute('aria-label', L('Що нового', "What's new"));
  const box = el('div', 'pn-box');
  const list = el('div', 'pn-list');
  notesToShow(notes).forEach((n, i) => {
    if (i === 1) list.append(el('div', 'pn-old', L('ПОПЕРЕДНІ ОНОВЛЕННЯ', 'EARLIER UPDATES')));
    const item = el('article', i === 0 ? 'pn-item new' : 'pn-item');
    const card = el('div', 'pn-card');
    const date = el('div', 'pn-date', null);
    if (i === 0) date.append(el('span', 'pn-tag', L('Нове', 'New')));
    date.append(el('span', null, noteDate(n.id)));
    const ul = el('ul');
    for (const text of n.items) ul.append(el('li', null, text));
    card.append(date, el('h2', null, n.title), ul);
    item.append(card);
    list.append(item);
  });
  const ok = el('button', null, L('Зрозуміло', 'Got it'));
  box.append(el('h1', null, L('Що нового', "What's new")), list, ok);
  root.append(box);
  parent.append(root);
  // тап по шару не має «протікати» в Phaser (старт гри)
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'keydown']) root.addEventListener(ev, (e) => e.stopPropagation());

  let onClose = null;
  const close = () => {
    if (root.hidden) return;
    root.hidden = true;
    const cb = onClose;
    onClose = null;
    cb?.();
  };
  ok.addEventListener('click', close);
  return {
    open(cb) {
      onClose = cb ?? null;
      list.scrollTop = 0;
      root.hidden = false;
    },
    close,
    isOpen: () => !root.hidden,
  };
}
