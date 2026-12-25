// Шар «Повідомити про баг» (фідбек-14, етап 0б): HTML поверх гри, як «Лідери», бо потрібне поле тексту.
// Що збирати й куди слати — game/BugJournal.js і systems/BugReport.js; тут лише форма.
import { LEADERBOARD_URL, REQUEST_TIMEOUT_MS } from '../config/leaderboard.js';
import { BUILD } from '../config/build.js';
import { sendReport } from '../systems/BugReport.js';
import { TEXT_MAX, sanitizeReport } from '../systems/BugReportRules.js';
import { deviceInfo } from '../systems/DeviceInfo.js';
import { browserStorage } from '../systems/HighScore.js';
import { L } from '../i18n/index.js';

const CSS = `
.br{position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;background:#0b1610;color:#e6f2e6;
  font:16px/1.35 sans-serif;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);overflow-y:auto}
.br[hidden]{display:none}
.br-body{display:flex;flex-direction:column;gap:10px;padding:12px;max-width:560px;width:100%;margin:0 auto;box-sizing:border-box}
.br h1{margin:0;font-size:24px;color:#9cff57}
.br p{margin:0;color:#cfe8cf;font-size:14px}
.br textarea{font:inherit;color:inherit;background:#1a2a1e;border:2px solid #2f5a37;border-radius:8px;padding:8px 10px;
  min-height:6.5em;resize:vertical;box-sizing:border-box;width:100%}
.br-count{font-size:12px;color:#9fbfa4;text-align:right;margin-top:-6px}
.br label{display:flex;gap:8px;align-items:center}
.br input[type=checkbox]{width:22px;height:22px;accent-color:#9cff57}
.br img{max-width:100%;max-height:34vh;align-self:center;border:2px solid #24402a;border-radius:8px}
.br img[hidden]{display:none}
.br-row{display:flex;gap:8px}
.br button{flex:1;font:inherit;color:inherit;background:#1a2a1e;border:2px solid #2f5a37;border-radius:8px;padding:10px}
.br button.main{background:#2f5a37;border-color:#9cff57}
.br button:disabled{opacity:.5}
.br-msg{font-size:14px;min-height:1.3em;color:#cfe8cf}
.br-msg.ok{color:#9cff57}
.br-msg.err{color:#ff8a8a}
`;

const MESSAGES = {
  sent: [L('Дякую! Звіт надіслано', 'Thanks! Report sent'), 'ok'],
  queued: [L("Немає зв'язку — звіт на телефоні, надішлемо пізніше", 'No connection — the report is on the phone, we will send it later'), 'ok'],
  rejected: [L('Сервер не прийняв звіт', 'The server rejected the report'), 'err'],
  failed: [L('Не вдалося зберегти звіт', 'Could not save the report'), 'err'],
  disabled: [L('Сервер ще не підключено', 'The server is not connected yet'), 'err'],
};
const CLOSE_AFTER_MS = 1400;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/** Створює (один раз) шар звіту. Повертає { open, close, isOpen }. */
export function createBugReport(parent = document.body, { url = LEADERBOARD_URL, storage = browserStorage() } = {}) {
  const style = el('style');
  style.textContent = CSS;
  document.head.append(style);

  const root = el('section', 'br');
  root.hidden = true;
  root.setAttribute('aria-label', L('Повідомити про баг', 'Report a bug'));
  const body = el('div', 'br-body');
  const text = el('textarea');
  text.maxLength = TEXT_MAX;
  text.placeholder = L('Що сталося? (можна не писати)', 'What happened? (optional)');
  const count = el('div', 'br-count');
  const shotBox = el('input');
  shotBox.type = 'checkbox';
  shotBox.checked = true;
  const shotLabel = el('label');
  shotLabel.append(shotBox, el('span', null, L('Додати скриншот', 'Add a screenshot')));
  const img = el('img');
  img.alt = L('Скриншот гри', 'Game screenshot');
  const send = el('button', 'main', L('Надіслати', 'Send'));
  const cancel = el('button', null, L('Скасувати', 'Cancel'));
  const buttons = el('div', 'br-row');
  buttons.append(cancel, send);
  const msg = el('div', 'br-msg');
  body.append(
    el('h1', null, L('Повідомити про баг', 'Report a bug')),
    el('p', null, L('Разом із текстом підуть: стан забігу, останні 30 секунд подій, модель телефона. Ні ніка, ні імені.', 'Sent with the text: run state, the last 30 seconds of events, phone model. No nick, no name.')),
    text, count, shotLabel, img, buttons, msg,
  );
  root.append(body);
  parent.append(root);
  root.addEventListener('keydown', (ev) => ev.stopPropagation()); // пробіл у полі — не стрибок

  let current = null; // { snapshot, shot }
  let onClose = null;
  let closeTimer = null;
  const updateCount = () => {
    count.textContent = `${text.value.length} / ${TEXT_MAX}`;
  };
  text.addEventListener('input', updateCount);
  shotBox.addEventListener('change', () => {
    img.hidden = !shotBox.checked || !current?.shot;
  });

  async function submit() {
    if (!current) return;
    send.disabled = true;
    cancel.disabled = true;
    const report = sanitizeReport({
      build: BUILD, text: text.value, shot: shotBox.checked ? current.shot : null, dev: deviceInfo(), ...current.snapshot,
    });
    const status = report ? await sendReport(storage, { at: Date.now(), ...report }, { url, timeoutMs: REQUEST_TIMEOUT_MS }) : 'rejected';
    const [line, kind] = MESSAGES[status] ?? MESSAGES.failed;
    msg.textContent = line;
    msg.className = `br-msg ${kind}`;
    cancel.disabled = false;
    if (kind === 'ok') closeTimer = setTimeout(() => api.close(), CLOSE_AFTER_MS);
    else send.disabled = false;
  }
  send.addEventListener('click', submit);

  const api = {
    isOpen: () => !root.hidden,
    /** snapshot — BugJournal.snapshot(); shot — data URL скриншота або null; closed — після закриття. */
    open({ snapshot, shot = null, closed } = {}) {
      current = { snapshot: snapshot ?? {}, shot };
      onClose = closed ?? null;
      clearTimeout(closeTimer);
      text.value = '';
      updateCount();
      shotBox.checked = Boolean(shot);
      shotBox.disabled = !shot;
      shotLabel.lastChild.textContent = shot ? L('Додати скриншот', 'Add a screenshot') : L('Скриншот не вдався', 'Screenshot failed');
      if (shot) img.src = shot;
      else img.removeAttribute('src');
      img.hidden = !shot;
      msg.textContent = '';
      msg.className = 'br-msg';
      send.disabled = false;
      cancel.disabled = false;
      root.hidden = false;
      root.scrollTop = 0;
    },
    close() {
      if (root.hidden) return;
      clearTimeout(closeTimer);
      text.blur();
      root.hidden = true;
      current = null;
      onClose?.();
    },
  };
  cancel.addEventListener('click', () => api.close());
  return api;
}
