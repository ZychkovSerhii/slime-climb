# Статистика забігів гравців — план реалізації

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Мета:** після кожної смерті гра шле на сервер один запис про забіг у тому самому форматі, що й бот балансу, щоб `summarize.js` давав таблиці «бот проти людей» 1:1.

**Архітектура:** чисте ядро запису (`systems/RunRecord.js`) + клієнт черги (`systems/RunStats.js`, як `Leaderboard.js`) + тонкий Phaser-клей (`game/RunRecorder.js`). Сервер — той самий Worker і D1 таблиці лідерів: нова таблиця `runs` і `POST /runs` пачкою. Аналіз — Claude читає D1 через Cloudflare MCP → JSONL → `scripts/runs-report.mjs` (той самий `summarize`).

**Стек:** Phaser 4, Vite, vitest, Cloudflare Workers + D1 (`server/`), тести сервера на `tests/helpers/fakeD1.js`.

**Спек:** окремого немає — рішення з чату 2026-11-28 (користувач: «реалізуємо зараз»). Відкриті питання закрито рішеннями **[Claude]** нижче; показати користувачу.

## Рішення

- Збираємо з усіх пресетів; `variant` = `presetName(tuning())` («Легко» / «Норма» / «Важко» / «Свої»). [Claude]
- Перемикач у меню «Статистика: увімк./вимк.», за замовчуванням увімкнено. Вимкнено — нічого не пишемо, черга стирається. [Claude]
- Записуємо лише смерті. Вихід «У меню» не пишемо: у медіанах бота такого результату немає. [Claude]
- Не пишемо забіги з параметрами URL (`location.search` не порожній: `?seed`, `?hell=1`…) і під `navigator.webdriver` (бот, страховки). [Claude]
- ID пристрою для статистики — **окремий** від ID таблиці лідерів (окремий ключ `slime-climb.stats.id`), щоб записи не зв'язувались із ніком. [Claude]
- `skill` = `'human'`, `picks` = `'human'` — тоді `summarize` групує людей окремим рядком без змін у коді.
- `build` — короткий коміт збірки (7 символів) або `'dev'`. Порівнюємо лише в межах однієї збірки.

## Глобальні обмеження

- `Math.random` у src — лише `Audio.js` і `Leaderboard.js` (`tests/noMathRandom.test.js`). Новий ID генерує `playerId` з `Leaderboard.js`.
- `scenes/GameScene.js` ≤ 600 рядків (`tests/size.test.js`, зараз 599); будь-який інший файл src ≤ 650. Стелю не піднімати.
- Жодна функція клієнта не кидає: мережа й сховище можуть зламатись, гра не гальмує й не падає.
- Нічого особистого: ні ніка, ні IP у таблиці, ні моделі телефона.
- Новий випуск — запис ЗВЕРХУ в `config/patchNotes.js`.
- Перед релізом у Google Play: Data safety + політика конфіденційності згадують статистику (записати в CLAUDE.md).

## Огляд ризиків (тест на кожен рядок — у задачі-власнику)

1. Відповідь сервера загубилась після запису → повторна відправка не дублює забіг (`rid` UNIQUE, `INSERT OR IGNORE`) — задача 4.
2. Тиждень офлайн → черга не росте без меж: максимум 20, найстаріші випадають — задача 3.
3. Статистику вимкнули, коли в черзі щось є → нічого не надсилається, черга порожня — задача 3.
4. Пачка зі сміттям (один рядок неправдоподібний) → сервер пише валідні, решту відкидає, клієнт чистить чергу — задачі 3, 4.
5. Дебаг-забіг (`?hell=1`) чи бот → у чергу не потрапляє — задача 6.

---

### Задача 1: спільне «хто вдарив» для гри й бота

**Files:**
- Create: `src/game/hitSource.js`
- Modify: `scripts/bot/installBot.js:28-40` (цикл пошуку `src` замінити викликом)
- Test: `tests/hitSource.test.js`

**Interfaces:**
- Produces: `hitSource(scene) -> string` — тип найближчого до `scene.player` об'єкта з груп `hazards` ('spike'), `bombs` ('bomb'), `enemyProjectiles` (`o.type || 'plantBullet'`), `enemies` (`o.type`); нікого — `'?'`. Логіка 1:1 як у боті зараз.

- [ ] Тест `hitSource`: фейкова сцена (`player {x,y}`, групи з `getChildren()`): найближчий ворог → його `type`; найближчий шип → `'spike'`; куля без type → `'plantBullet'`; усі групи порожні → `'?'`.
- [ ] Запустити `npx vitest run tests/hitSource.test.js` — FAIL (модуля немає).
- [ ] Реалізувати; у боті — `const { hitSource } = await import('/src/game/hitSource.js')` поруч з імпортом policy.
- [ ] `npm test` — PASS; `node scripts/playtest.mjs --mortal --skill mid --seed 7 --seconds 120` — `killer` у звіті не `'?'`.
- [ ] Коміт `refactor: hitSource — спільне джерело удару для гри й бота`.

### Задача 2: запис забігу (чисте ядро)

**Files:**
- Create: `src/systems/RunRecord.js`
- Test: `tests/runRecord.test.js`

**Interfaces:**
- Consumes: `summarize` з `scripts/bot/summarize.js` (лише в тесті).
- Produces:
  - `newRecord({ startedAtMs, variant, build }) -> rec`
  - `recordHit(rec, t, src) -> rec` (лічильник `hits[src]`, `lastSrc`)
  - `recordPick(rec, id) -> rec` (`cards` — масив id, як у бота)
  - `recordBoss(rec, id, 'reached'|'killed', t) -> rec` (`bosses[id].reachedT/killedT`, перше значення лишається; тип ворога `'boss'` → id `'spider'`, як `BOSS_OF` у боті)
  - `recordFps(rec, fps) -> rec` (сума й кількість)
  - `finishRecord(rec, { t, steps, distancePx, biome, stage, loop, maxLevel, slots }) -> row`, де `row` = `{ rid, build, variant, skill:'human', picks:'human', outcome:'dead', t, steps, distancePx, biome, stage, loop, killer, maxLevel, cards, bosses, hits, slots, fps }`; `killer` = `lastSrc ?? '?'`; `fps` — округлене середнє або `null`; `rid` = `String(startedAtMs)`.

- [ ] Тести: повний сценарій (2 удари, картка, павучиха дійшов/вбив) → очікуваний `row`; `summarize([row, row2])` дає одну групу `variant 'Норма', skill 'human'` з `tMedian` і `bosses.spider`; `recordBoss` вдруге не перезаписує `reachedT`; без fps → `fps: null`.
- [ ] FAIL → реалізація (функції повертають нові об'єкти, без Phaser) → PASS.
- [ ] Коміт `feat: RunRecord — запис забігу у форматі бота`.

### Задача 3: клієнт — ID, перемикач, черга, відправка

**Files:**
- Create: `src/systems/RunStats.js`
- Modify: `src/systems/Leaderboard.js:27` — `playerId(storage, random = Math.random, key = ID_KEY)` (лише третій параметр)
- Test: `tests/runStats.test.js` (стиль — `tests/leaderboard.test.js`: `memStorage`, `brokenStorage`, `reply`)

**Interfaces:**
- Consumes: `playerId` з `Leaderboard.js` (ключ `'slime-climb.stats.id'`), `row` з задачі 2.
- Produces:
  - `statsEnabled(storage) -> boolean` (ключ `slime-climb.stats.off` = `'1'` → false; зламане сховище → true)
  - `setStatsEnabled(storage, on)`; вимкнення стирає чергу
  - `enqueueRun(storage, row)` — черга `slime-climb.stats.pending` (JSON-масив), `MAX_PENDING = 20`, переповнення викидає найстаріші; вимкнено — нічого
  - `pendingRuns(storage) -> row[]` (сміття → `[]`)
  - `flushRuns(storage, { url, fetchFn, timeoutMs }) -> {status}`: `'disabled'` (нема url або вимкнено), `'empty'`, `'sent'` (200 → черга порожня), `'rejected'` (400/422 → черга порожня), `'later'` (429 → лишається), `'offline'`. Тіло: `{ id, runs }`, адреса `${url}/runs`. Таймаут і `request` — винести з `Leaderboard.js` спільним експортом `postJson(url, body, opts)` або продублювати (≤ 25 рядків) — на розсуд, без зміни поведінки `Leaderboard`.

- [ ] Тести: 21 `enqueueRun` → 20 у черзі, першого немає (ризик 2); `setStatsEnabled(false)` при повній черзі → `flushRuns` = `'disabled'`, fetch не викликано, черга порожня (ризик 3); 200 → `'sent'` і черга порожня; 422 → `'rejected'` і черга порожня (ризик 4); 429 → `'later'`, черга та сама; fetch кидає → `'offline'`; зламане сховище — нічого не кидає; ID статистики ≠ ID таблиці лідерів на тому самому сховищі.
- [ ] FAIL → реалізація → PASS (`npm test`, зокрема старий `leaderboard.test.js` і `noMathRandom.test.js`).
- [ ] Коміт `feat: RunStats — черга статистики забігів`.

### Задача 4: сервер — таблиця `runs` і `POST /runs`

**Files:**
- Modify: `server/schema.sql` (додати), `server/src/index.js` (маршрут)
- Test: `tests/server.test.js` (новий `describe('runs')`)

**Interfaces:**
- Consumes: тіло з задачі 3, `isPlausible`, `heightPoints` з `LeaderboardRules.js`.
- Produces: таблиця
  ```sql
  CREATE TABLE IF NOT EXISTS runs (
    device TEXT NOT NULL, rid TEXT NOT NULL, build TEXT NOT NULL, variant TEXT NOT NULL,
    t REAL NOT NULL, distance_px INTEGER NOT NULL, biome TEXT, loop INTEGER, killer TEXT,
    max_level INTEGER, fps INTEGER, data TEXT NOT NULL, created_at INTEGER NOT NULL,
    PRIMARY KEY (device, rid)
  );
  CREATE INDEX IF NOT EXISTS runs_build ON runs (build, variant);
  ```
  `data` — увесь `row` як JSON (≤ 4000 символів). `POST /runs` → 200 `{ saved, dropped }`.
- Правила: `id` — 16 hex; `runs` — масив 1–20, інакше 400; рядок валідний, якщо `t` 0…7200, `build` ≤ 12 символів `[0-9a-z]`, `variant` ≤ 16, `isPlausible({ height: heightPoints(distancePx), timeSec: t })`, JSON ≤ 4000; невалідні рахуються в `dropped`. Ліміт: не частіше раз на 20 с з одного `device` (`MAX(created_at)`), інакше 429. `INSERT OR IGNORE` — повтор того самого `rid` не дублює.

- [ ] Тести: пачка з 2 валідних → `saved 2`; та сама пачка через 21 с → `saved 0`, рядків у D1 так само 2 (ризик 1); пачка з 1 валідним + 1 неправдоподібним → `saved 1, dropped 1` (ризик 4); друга пачка через 5 с → 429; 21 рядок / не масив / поганий id → 400; старі маршрути `/score`, `/nick`, `/top` — без змін (наявні тести зелені).
- [ ] FAIL → реалізація → PASS.
- [ ] Коміт `feat(server): runs — статистика забігів`. Схему в бойову D1 застосовує Claude через Cloudflare MCP (`d1_database_query` з `CREATE TABLE…`) **після злиття**, до першого запису; Worker передеплоїть `leaderboard-deploy.yml` сам (пуш у `main` зі змінами `server/**`).

### Задача 5: версія збірки

**Files:**
- Create: `src/config/build.js`
- Modify: `vite.config.js` (`define`)
- Test: `tests/build.test.js`

**Interfaces:**
- Produces: `BUILD: string` — `typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'`. У `vite.config.js`: `define: { __BUILD__: JSON.stringify((process.env.GITHUB_SHA ?? 'dev').slice(0, 7)) }` (CI `android-apk.yml` має `GITHUB_SHA` у середовищі кроку збірки — перевірити, що збірка йде саме в CI-кроці, а не в Docker без env).

- [ ] Тест: у vitest `BUILD === 'dev'`.
- [ ] Реалізація; `GITHUB_SHA=abcdef1234 npm run build && grep -r abcdef1 dist/assets | head -1` — знайдено.
- [ ] Коміт `feat: версія збірки в BUILD`.

### Задача 6: підключення в грі

**Files:**
- Create: `src/game/RunRecorder.js`, `src/game/endRun.js`
- Modify: `src/scenes/GameScene.js` (`hurtPlayer`, `create`), `src/scenes/GameOverScene.js:17-31,71`, `src/scenes/MenuScene.js:47,52-73`, `src/config/patchNotes.js`

**Interfaces:**
- Consumes: усе з задач 1–5; події `levelup:picked` (id), `enemy:killed` (e.type), `postupdate`.
- Produces:
  - `new RunRecorder(scene)` у `scene.recorder`; вимкнений (`active=false`), якщо `!statsEnabled(localStorage) || location.search !== '' || navigator.webdriver`. Сам підписується: `player:hurt` → `recordHit(t, hitSource(scene))`; `levelup:picked` → `recordPick`; `postupdate` → бос дійшов (`scene.bossActive && scene.seg.boss`, як у боті), раз на секунду `recordFps(scene.game.loop.actualFps)`; `enemy:killed` → `recordBoss(..., 'killed')`. `finish() -> row | null`.
  - `endRun(scene)` — переносить гілку `if (r.died) {…}` з `hurtPlayer` (stopMusic, sfx, Hud, `scene.start('GameOver', {…, run: scene.recorder.finish()})`) — так GameScene не перевищить 600.
  - У `hurtPlayer` після `if (!r.tookDamage) return false;` — `this.events.emit('player:hurt', amount);` (ПЕРЕД смертю, щоб удар, що вбив, теж записався).
  - `GameOverScene.create({ …, run })`: `if (run) enqueueRun(storage, run)`, далі `flushRuns(storage, net)` поруч із `flush`. `MenuScene`: `flushRuns` поруч із `flush`; кнопка `Статистика: увімк./вимк.` (місце — на розсуд, без накладання; `menutest` це ловить).
  - Патчноут `2026-11-28-player-stats`: що надсилається, що нічого особистого, де вимкнути.

- [ ] `npm test`, `npm run build` — PASS; `wc -l src/scenes/GameScene.js` ≤ 600.
- [ ] `npm run deathtest`, `npm run menutest` — зелені (під webdriver статистика вимкнена — нічого не ламає).
- [ ] Наживо (ризик 5): `server/` → `wrangler dev --local --port 8787`, тимчасово `LEADERBOARD_URL = 'http://localhost:8787'`; Playwright-скрипт підміняє `navigator.webdriver = false` (`addInitScript`), без параметрів URL, вмирає раз → у локальній D1 1 рядок `runs` з `killer` ≠ `'?'`, `cards`, `bosses`; той самий скрипт із `?hell=1` → рядків не додалось; з вимкненим перемикачем → не додалось. Скрипт не комітити; `LEADERBOARD_URL` повернути.
- [ ] Коміт `feat: статистика забігів у грі`.

### Задача 7: звіт для Claude і документація

**Files:**
- Create: `scripts/runs-report.mjs`, `docs/player-stats.md`
- Modify: `CLAUDE.md` («Стан» + «Як працюємо»: перевірки й Data safety перед релізом)

**Interfaces:**
- Consumes: `summarize`, `renderMarkdown` з `scripts/bot/summarize.js`.
- Produces: `node scripts/runs-report.mjs <runs.jsonl> [--build abc1234] [--bot results.jsonl]` → markdown у stdout: люди (з фільтром збірки) і, якщо дано, бот тією самою таблицею. Вхід — по рядку `data` JSON на рядок (те, що повертає `SELECT data FROM runs WHERE build = ?`).

- [ ] Тест-прогін на 3 рядках з задачі 2 (фікстура в `tests/fixtures/runs.jsonl`) → таблиця з рядком `human`.
- [ ] `docs/player-stats.md`: що збирається; як Claude тягне дані (`d1_database_query`: `SELECT data FROM runs WHERE build = '…'` → зберегти JSONL → `runs-report.mjs`); обмеження (мало даних, різні збірки, накрутка можлива, лише смерті); стерти перед релізом: `DELETE FROM runs;`.
- [ ] Коміт `docs: статистика гравців`, PR у `main`, злити, застосувати схему в D1 (задача 4), дочекатись деплою Worker'а, надіслати APK.
