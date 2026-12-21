// Вікно «Як тебе звати?» (фідбек-14 етап 1в): при першому вході пропонує вписати нік для таблиці лідерів.
// Автонік — підказкою в полі; «Пропустити» лишає автонік (змінити можна в «Лідерах»). Пошту не збираємо.
// HTML поверх меню, як «Що нового» (src/patchnotes): у Phaser на Android нормального текстового вводу немає.
import { LEADERBOARD_URL, REQUEST_TIMEOUT_MS } from '../config/leaderboard.js';
import { currentNick, markNickAsked, sendNick } from '../systems/Leaderboard.js';
import { NICK_MAX, validateNick } from '../systems/LeaderboardRules.js';
import { browserStorage } from '../systems/HighScore.js';
import { L } from '../i18n/index.js';

const CSS = `
.fn{position:fixed;inset:0;z-index:22;display:flex;align-items:center;justify-content:center;background:rgba(5,10,7,.82);
  font:16px/1.4 sans-serif;color:#e6f2e6;padding:calc(env(safe-area-inset-top) + 12px) 12px calc(env(safe-area-inset-bottom) + 12px)}
.fn[hidden]{display:none}
.fn-box{width:100%;max-width:460px;display:flex;flex-direction:column;gap:10px;background:#0b1610;
  border:3px solid #2f5a37;border-radius:14px;padding:14px}
.fn h1{margin:0;font-size:24px;color:#9cff57}
.fn p{margin:0;color:#cfe8cf}
.fn input,.fn button{font:inherit;font-size:18px;color:inherit;background:#1a2a1e;border:2px solid #2f5a37;border-radius:10px;padding:10px}
.fn input{width:100%;box-sizing:border-box}
.fn-err{font-size:14px;color:#ff8a8a;min-height:1.2em}
.fn-row{display:flex;gap:10px}
.fn-row button{flex:1}
.fn-row .fn-save{border-color:#9cff57}
`;

const ERRORS = {
  short: L('Щонайменше 3 символи', 'At least 3 characters'),
  long: L(`Не більше ${NICK_MAX}`, `At most ${NICK_MAX}`),
  chars: L('Лише літери, цифри, пробіл, _ - .', 'Only letters, digits, space, _ - .'),
  profane: L('Обери інший нік', 'Pick another nick'),
};

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/** Створює (один раз) вікно ніку. Повертає { open(onClose), close, isOpen }. */
export function createFirstNick(parent = document.body, { url = LEADERBOARD_URL, storage = browserStorage() } = {}) {
  const net = { url, timeoutMs: REQUEST_TIMEOUT_MS };
  const style = el('style');
  style.textContent = CSS;
  document.head.append(style);
  const root = el('section', 'fn');
  root.hidden = true;
  root.setAttribute('aria-label', L('Твій нік', 'Your nick'));
  const box = el('div', 'fn-box');
  const text = el('p');
  const input = el('input');
  input.maxLength = NICK_MAX;
  input.autocomplete = 'off';
  input.enterKeyHint = 'done';
  const err = el('div', 'fn-err');
  const skip = el('button', null, L('Пропустити', 'Skip'));
  const save = el('button', 'fn-save', L('Зберегти', 'Save'));
  const row = el('div', 'fn-row');
  row.append(skip, save);
  box.append(el('h1', null, L('Як тебе звати?', 'What is your name?')), text, input, err, row);
  root.append(box);
  parent.append(root);
  // тап і клавіші по вікну не мають «протікати» в Phaser (старт гри)
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'keydown']) root.addEventListener(ev, (e) => e.stopPropagation());

  let onClose = null;
  const close = () => {
    if (root.hidden) return;
    markNickAsked(storage); // зберіг чи пропустив — більше не питаємо
    input.blur();
    root.hidden = true;
    const cb = onClose;
    onClose = null;
    cb?.();
  };
  async function submit() {
    const v = validateNick(input.value);
    if (!v.ok) {
      err.textContent = ERRORS[v.error];
      return;
    }
    save.disabled = true;
    const r = await sendNick(storage, v.nick, net); // офлайн — нік лишається на телефоні й піде з результатом
    save.disabled = false;
    if (r === 'invalid') {
      err.textContent = ERRORS.profane;
      return;
    }
    close();
  }
  save.addEventListener('click', submit);
  skip.addEventListener('click', close);
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') submit();
  });

  return {
    open(cb) {
      onClose = cb ?? null;
      const { nick } = currentNick(storage);
      input.value = '';
      input.placeholder = nick;
      err.textContent = '';
      text.textContent = L(`Під цим ніком твої рекорди підуть у таблицю лідерів. Можна пропустити — тоді будеш «${nick}», а змінити нік можна в «Лідерах».`, `Your records go to the leaderboard under this nick. You can skip — then you will be «${nick}», and you can change it in «Leaders».`);
      root.hidden = false;
      input.focus();
    },
    close,
    isOpen: () => !root.hidden,
  };
}
