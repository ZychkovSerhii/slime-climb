// Шар «Лідери» (етап 12): HTML поверх гри, як довідник (src/codex) — бо потрібне поле вводу ніка,
// а в Phaser на Android нормального текстового вводу немає. Логіка — src/systems/Leaderboard.js.
import { LEADERBOARD_URL, REQUEST_TIMEOUT_MS } from '../config/leaderboard.js';
import { currentNick, fetchTop, flush, playerId, sendNick } from '../systems/Leaderboard.js';
import { NICK_MAX, validateNick } from '../systems/LeaderboardRules.js';
import { browserStorage } from '../systems/HighScore.js';
import { L } from '../i18n/index.js';

// Патч 2026-12-26: п'єдестал для перших трьох, картки, своє місце — золотою смугою внизу. Кольори — як у scenes/widgets.js.
const CSS = `
.lb{position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;color:#f2fff2;
  background:linear-gradient(#1d3a28,#070f0a);font:16px/1.35 sans-serif;
  padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
.lb[hidden]{display:none}
.lb>*{width:100%;max-width:560px;margin:0 auto;box-sizing:border-box}
.lb-head{padding:14px 14px 10px;display:flex;flex-direction:column;gap:10px}
.lb-row{display:flex;gap:8px;align-items:center}
.lb h1{margin:0;font-size:28px;color:#9cff57;flex:1}
.lb button{font:inherit;font-weight:700;color:#f2fff2;background:#26402f;border:0;border-radius:14px;padding:10px 16px;
  box-shadow:0 3px 0 #132219;min-height:44px}
.lb button:active{transform:translateY(2px);box-shadow:0 1px 0 #132219}
.lb button.go{background:#3ccf6a;color:#0b1610;box-shadow:0 3px 0 #1f8a4c}
.lb button:disabled{opacity:.5}
.lb-nickbox{background:#14251a;border:1px solid #2f5a3c;border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:6px}
.lb input{font:inherit;font-weight:700;color:inherit;flex:1;min-width:0;background:#0b1610;border:2px solid #2f5a3c;border-radius:12px;padding:9px 12px;outline:0}
.lb input:focus{border-color:#9cff57}
.lb input::placeholder{color:#7f9a86;font-weight:400}
.lb-err{font-size:14px;color:#ff9a8a}
.lb-err:empty{display:none}
.lb-err.ok{color:#9cff57}
.lb-err.hint{color:#9fbfa4}
.lb-list{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:4px 14px 20px;display:flex;flex-direction:column;gap:6px}
.lb-podium{display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:8px;align-items:end;margin:4px 0 10px}
.lb-step{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;text-align:center}
.lb-step.p1{order:2}.lb-step.p2{order:1}.lb-step.p3{order:3}
.lb-medal{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:22px;font-weight:800;color:#0b1610;
  border:3px solid rgba(255,255,255,.45);box-shadow:0 3px 0 rgba(0,0,0,.35)}
.p1 .lb-medal{width:60px;height:60px;font-size:28px;background:#ffd84a}.p2 .lb-medal{background:#cfd8e2}.p3 .lb-medal{background:#e09a5a}
.lb-step .lb-nick{flex:none;width:100%;font-weight:700;font-size:15px}
.lb-block{width:100%;border-radius:14px 14px 4px 4px;background:#1e3b27;border:1px solid #2f5a3c;padding:10px 4px;box-sizing:border-box}
.p1 .lb-block{padding:24px 4px;border-color:#ffd84a}.p2 .lb-block{padding:15px 4px}
.lb-step.me .lb-block{background:#3d3512}
.lb-item{display:flex;gap:10px;align-items:center;background:#14251a;border:1px solid #2f5a3c;border-radius:14px;padding:10px 12px}
.lb-item.me{border:2px solid #ffd84a;background:#3d3512}
.lb-rank{flex:0 0 2.2em;color:#9fbfa4;text-align:center;font-weight:700}
.lb-nick{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lb-h{color:#ffd84a;font-weight:800;font-variant-numeric:tabular-nums}
.lb-mine{padding:10px 14px 12px;background:#0b1610;border-top:1px solid #2f5a3c}
.lb-mine[hidden]{display:none}
.lb-note{text-align:center;color:#9fbfa4;padding:32px 12px}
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
  if (text != null) e.textContent = text; // нік — лише textContent, не innerHTML
  return e;
}

function row(rank, nick, height, isMe) {
  const r = el('div', isMe ? 'lb-item me' : 'lb-item');
  r.append(el('span', 'lb-rank', String(rank)), el('span', 'lb-nick', nick), el('span', 'lb-h', String(height)));
  return r;
}

/** П'єдестал: перші три (менше гравців — скільки є). */
function podium(top, meRank, myNick) {
  const box = el('div', 'lb-podium');
  top.forEach((t, i) => {
    const isMe = meRank === i + 1;
    const step = el('div', `lb-step p${i + 1}${isMe ? ' me' : ''}`);
    const block = el('div', 'lb-block');
    block.append(el('span', 'lb-h', String(t.height)));
    step.append(el('div', 'lb-medal', String(i + 1)), el('span', 'lb-nick', isMe ? myNick(t.nick) : t.nick), block);
    box.append(step);
  });
  return box;
}

/** Створює (один раз) шар «Лідери». Повертає { open, close, isOpen }. */
export function createLeaderboard(parent = document.body, { url = LEADERBOARD_URL, storage = browserStorage() } = {}) {
  const net = { url, timeoutMs: REQUEST_TIMEOUT_MS };
  const style = el('style');
  style.textContent = CSS;
  document.head.append(style);

  const root = el('section', 'lb');
  root.hidden = true;
  root.setAttribute('aria-label', L('Лідери', 'Leaders'));
  const head = el('div', 'lb-head');
  const close = el('button', null, L('← Назад', '← Back'));
  const row1 = el('div', 'lb-row');
  row1.append(el('h1', null, L('Лідери', 'Leaders')), close);
  const input = el('input');
  input.maxLength = NICK_MAX;
  input.placeholder = L('Твій нік', 'Your nick');
  input.autocomplete = 'off';
  input.enterKeyHint = 'done';
  const save = el('button', 'go', L('Зберегти', 'Save'));
  const row2 = el('div', 'lb-row');
  row2.append(input, save);
  const err = el('div', 'lb-err');
  const nickBox = el('div', 'lb-nickbox');
  nickBox.append(row2, err);
  head.append(row1, nickBox);
  const list = el('div', 'lb-list');
  const mineBar = el('div', 'lb-mine'); // своє місце, якщо воно нижче за показану таблицю
  mineBar.hidden = true;
  root.append(head, list, mineBar);
  parent.append(root);
  root.addEventListener('keydown', (ev) => ev.stopPropagation());

  const note = (text, retry) => {
    mineBar.hidden = true;
    const n = el('div', 'lb-note', text);
    if (retry) {
      const b = el('button', null, L('Спробувати ще', 'Try again'));
      b.style.marginTop = '12px';
      b.addEventListener('click', () => refresh());
      n.append(el('br'), b);
    }
    list.replaceChildren(n);
  };

  let seq = 0; // відповідь на застарілий запит (шар закрили / оновили) не малює
  async function refresh() {
    const my = ++seq;
    if (!net.url) return note(L('Таблиця ще не підключена', 'The leaderboard is not connected yet'));
    note(L('Завантаження…', 'Loading…'));
    await flush(storage, net);
    const r = await fetchTop(storage, net);
    if (my !== seq || root.hidden) return;
    if (r.status !== 'ok') return note(L("Немає зв'язку", 'No connection'), true);
    if (!r.top.length) return note(L('Поки порожньо. Зіграй на «Нормі» — і будеш першим!', 'Empty so far. Play on «Normal» and be the first!'));
    const me = r.me;
    // свій рядок з автоніком — з ✎: нік можна змінити полем вище (фідбек-14 етап 1б)
    const mine = currentNick(storage);
    const myNick = (nick) => (mine.auto ? `${nick} ✎` : nick);
    const rows = r.top.slice(3).map((t, i) => {
      const isMe = me?.rank === i + 4;
      return row(i + 4, isMe ? myNick(t.nick) : t.nick, t.height, isMe);
    });
    rows.unshift(podium(r.top.slice(0, 3), me?.rank, myNick));
    mineBar.hidden = !(me && me.rank > r.top.length);
    if (!mineBar.hidden) mineBar.replaceChildren(row(me.rank, myNick(mine.nick), me.height, true));
    list.replaceChildren(...rows);
  }

  async function saveNick() {
    const v = validateNick(input.value);
    if (!v.ok) {
      err.className = 'lb-err';
      err.textContent = ERRORS[v.error];
      return;
    }
    input.value = v.nick;
    save.disabled = true;
    const r = await sendNick(storage, v.nick, net);
    save.disabled = false;
    err.className = r === 'invalid' ? 'lb-err' : 'lb-err ok';
    err.textContent = { ok: L('Збережено', 'Saved'), disabled: L('Збережено', 'Saved'), offline: L('Збережено на телефоні — надішлемо пізніше', 'Saved on the phone — we will send it later'), invalid: ERRORS.profane }[r];
    if (r !== 'invalid') refresh();
  }
  save.addEventListener('click', saveNick);
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') saveNick();
  });

  let onClose = null;
  const api = {
    isOpen: () => !root.hidden,
    /** focusNick — одразу поставити курсор у поле (перша відправка без ніка). */
    open({ focusNick = false, closed } = {}) {
      onClose = closed ?? null;
      playerId(storage);
      const mine = currentNick(storage);
      input.value = mine.auto ? '' : mine.nick;
      input.placeholder = mine.auto ? mine.nick : L('Твій нік', 'Your nick');
      err.className = 'lb-err hint';
      err.textContent = mine.auto ? L(`Ти в таблиці як «${mine.nick}». Впиши свій нік ✎`, `You are in the table as «${mine.nick}». Enter your nick ✎`) : '';
      root.hidden = false;
      list.scrollTop = 0;
      refresh();
      if (focusNick) input.focus();
    },
    close() {
      if (root.hidden) return;
      seq++;
      input.blur();
      root.hidden = true;
      onClose?.();
    },
  };
  close.addEventListener('click', () => api.close());
  return api;
}
