# Бот балансу — план реалізації

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** бот грає сотні справжніх забігів (з реальною смертю, різним «скілом» і різними білдами) на пресетах складності, а стислий звіт показує, чи «Легко/Норма/Важко» справді такі — без окремих збірок.

**Architecture:** геймплейний рандом іде через один генератор із seed (`src/systems/Rng.js`), тож забіг з тим самим seed можна повторити (з точністю до лагів кадрів). Наявний бот `scripts/playtest.mjs` отримує режим реальної смерті, рівні скілу і стратегії вибору карток (чисті функції в `scripts/bot/policy.js`, сторінка імпортує їх через Vite). Пакетний прогін `scripts/balance.mjs` ганяє паралельно кілька headless-браузерів, пише кожен забіг у JSONL одразу, а `scripts/bot/summarize.js` зводить це у `summary.md`. Workflow GitHub Actions запускає все вручну на ніч і кладе звіт в артефакт.

**Tech Stack:** Phaser 4.2.1, Vite 8, Playwright 1.65 (уже в devDependencies), Vitest 5, Node ≥22, GitHub Actions.

**Spec:** домовленості в чаті 2026-11-27 (немає окремого файлу): пресети — наявні `PRESETS` у `src/systems/Tuning.js` і екран «Складність»; прогін — GitHub Actions вручну на ніч; аналіз звіту — Claude.

## Global Constraints

- Нових залежностей не додавати (Playwright, Vite, Vitest уже є).
- `src/systems/*` не імпортують Phaser (`tests/purity.test.js`).
- `src/config/balance.js` — стеля 650 рядків, нічого туди не дописувати.
- Коментарі й тексти звітів — українською, як у решті репо.
- Для гравця нічого не міняється: без `?seed=` seed береться з `Date.now()`; патчноут не потрібен.
- Бот ніколи не ходить у мережу поза локальним Vite (бойова таблиця лідерів у `src/config/leaderboard.js`).
- Числа скілу бота — рішення Claude, позначати `[Claude]` і калібрувати проти людини.
- Два PR: PR 1 = Task 1 (зачіпає 16 файлів, зливати швидко, щоб не конфліктувало з розробкою), PR 2 = Tasks 2–4.

## Review Focus

1. Бот надсилає рекорд у бойову таблицю лідерів → кожен запит не на origin Vite обривається (Task 3, `isExternal`).
2. Headless лагає (swiftshader), `maxDeltaMs` 50 сповільнює гру — забіг з fps < 20 спотворює час → fps пишеться в кожен рядок, такі рядки рахуються окремо й не йдуть у медіани (Task 3, `summarize`).
3. «Про»-бот не вмирає годинами й тримає воркер → ліміт `--max-seconds`, рядок з `outcome: 'timeout'` (Task 3).
4. Сторінка падає або CrashGuard «Гра зламалась» → рядок з `outcome: 'error'` і текстом, воркер іде далі (Task 3).
5. GitHub вбиває job на 6-й годині → JSONL дописується після кожного забігу, бюджет `--hours` менший за `timeout-minutes`, артефакт вантажиться з `if: always()` (Task 4).

---

### Task 1: Генератор із seed для геймплею (PR 1, гілка `feat/seeded-rng`)

**Files:**
- Create: `src/systems/Rng.js`
- Modify: `src/scenes/GameScene.js` (на початку `create()`; 2 виклики), `src/game/SpawnDirector.js` (19), `src/game/BossDirector.js` (4), `src/game/LootEffects.js` (2), `src/entities/ShkodkoBoss.js` (5), `src/entities/SpiderBoss.js` (2), `src/entities/BearBoss.js` (2), `src/entities/Swarm.js`, `src/entities/Santa.js`, `src/entities/GiftBomb.js` → `rand`; `src/entities/Snow.js`, `Embers.js`, `Spark.js`, `LightningBolt.js` → `fxRand`
- Modify: `scripts/playtest.mjs` (прапорець `--seed N`)
- Test: `tests/rng.test.js`, `tests/noMathRandom.test.js`

**Interfaces:**
- Produces: `mulberry32(seed: number): () => number`; `seedRun(seed: number): void`; `rand(): number` — геймплейний потік; `fxRand(): number` — окремий косметичний потік (сніг, жар, іскри, зигзаг блискавки), не зсуває `rand`; `runSeed(): number`; `parseSeed(search: string, fallback: number): number`; `scene.seed` у GameScene.

- [ ] **Step 1: Тести на генератор** — `tests/rng.test.js`:
  - `mulberry32(42)` двічі дає однакові перші 5 значень; `mulberry32(42)` ≠ `mulberry32(43)` хоча б в одному з 5; 1000 значень у `[0, 1)`.
  - `seedRun(7)`, 3× `rand()` → A; `seedRun(7)` ще раз → та сама A; `runSeed() === 7`.
  - `seedRun(7)`; `rand()`, `fxRand()`, `fxRand()`, `rand()` дає ті самі два `rand`, що й `seedRun(7)`; `rand()`, `rand()`.
  - `parseSeed('?seed=42', 1) === 42`; `parseSeed('', 123) === 123`; `parseSeed('?seed=abc', 7) === 7`; `parseSeed('?seed=-5', 9) === 9`.
- [ ] **Step 2:** `npx vitest run tests/rng.test.js` → FAIL (немає модуля).
- [ ] **Step 3: `src/systems/Rng.js`** — mulberry32; `fxRand` сіється від `seed ^ 0x9e3779b9`; до першого `seedRun` модуль сам сіється з `Date.now()` (щоб тести й меню не падали); значення seed — `>>> 0`, від'ємні й не-числа в `parseSeed` → fallback.
- [ ] **Step 4:** `npx vitest run tests/rng.test.js` → PASS.
- [ ] **Step 5: Сторож** — `tests/noMathRandom.test.js`: обходить `src/**/*.js`, жоден файл не містить `Math.random`, крім дозволених `src/systems/Audio.js` (білий шум) і `src/systems/Leaderboard.js` (`playerId` за замовчуванням). Запустити → FAIL (45 входжень).
- [ ] **Step 6: Заміна** — у файлах вище `Math.random` → `rand` (передається як функція туди, де планувальники приймають `random`, тобто `rollLoot(relics, rand)`), `Math.random()` → `rand()`; косметика → `fxRand`. У `GameScene.create()` першим рядком: `this.seed = parseSeed(window.location.search, Date.now()); seedRun(this.seed);` — до `new SpawnDirector`.
- [ ] **Step 7:** `npm test` → усі зелені, включно зі сторожем.
- [ ] **Step 8: `--seed N` у playtest** — додає `seed=N` у query; у звіт рядок `seed`. Прогнати `node scripts/playtest.mjs --seed 7 --seconds 40 --runs 2` і порівняти перші 10 часів ударів і `picks` двох забігів. Розбіжність не блокує PR — записати чесний результат (і fps) у CLAUDE.md.
- [ ] **Step 9:** `npm run build`, `npm run smoke`, `npm run spawntest`, `npm run bosstest` → зелені.
- [ ] **Step 10: Commit + PR 1**, оновити «Стан» у CLAUDE.md (урок: новий рандом — тільки `rand`/`fxRand`).

### Task 2: Бот — реальна смерть, скіл, стратегії карток (PR 2, гілка `feat/balance-bot`)

**Files:**
- Create: `scripts/bot/policy.js` (чисті функції, без DOM і Phaser)
- Create: `scripts/bot/installBot.js` (код, що виконується в сторінці; винести з `playtest.mjs`)
- Modify: `scripts/playtest.mjs` (імпорт `installBot`, прапорці `--mortal`, `--skill`, `--picks`)
- Test: `tests/botPolicy.test.js`

**Interfaces:**
- Consumes: `?seed=` з Task 1.
- Produces:
  - `SKILLS = { pro: {reactionMs: 0, missChance: 0}, mid: {reactionMs: 180, missChance: 0.05}, noob: {reactionMs: 320, missChance: 0.12} }` — [Claude].
  - `delayedDecision(decision: 'stay'|'jump'|'panic', skill, r: () => number): { act: 'stay'|'jump'|'panic', delayMs: number }` — з імовірністю `missChance` «прогавив» (`act: 'stay'`), інакше та сама дія із затримкою `reactionMs`.
  - `pickCard(cards: string[], strategy: string, r: () => number): string` — `'meta'`: перший з `['damage','attackSpeed','slow']`, інакше `cards[0]`; `'random'`: випадкова картка через `r`; `'weapon:<id>'`: спершу картка цієї зброї або її прокачки, далі як `'meta'`.
  - `installBot({ mortal: boolean, skill: string, picks: string, botSeed: number })` — у сторінці; бот має власний `mulberry32(botSeed)`, не чіпає `rand` гри. Модулі в сторінці вантажить `await import('/scripts/bot/policy.js')` (Vite роздає корінь проєкту) та `/src/systems/Rng.js`.
  - Звіт `window.__report.result = { outcome: 'dead'|'alive', t, steps, distancePx, biome, stage, loop, killer, maxLevel, picks, bosses: { spider|bear|shkodko|kolya|kazan|zombie: { reachedT, killedT } } }`.

- [ ] **Step 1: Тести policy** — `tests/botPolicy.test.js`:
  - `delayedDecision('jump', SKILLS.pro, () => 0.5)` → `{act:'jump', delayMs:0}`.
  - `delayedDecision('jump', SKILLS.noob, () => 0.01)` → `act: 'stay'` (прогавив); з `() => 0.5` → `{act:'jump', delayMs:320}`.
  - `pickCard(['hat','damage','slow'], 'meta', Math.random) === 'damage'`; `pickCard(['hat','loot:web'], 'meta', …) === 'hat'`.
  - `pickCard(['a','b','c'], 'random', () => 0.99) === 'c'`.
  - `pickCard` зі стратегією `'weapon:boomerang'` бере картку бумеранга, якщо вона є серед `cards` (id карток — ті самі, що дає `weaponCard()` у `src/systems/Progression.js`).
- [ ] **Step 2:** `npx vitest run tests/botPolicy.test.js` → FAIL.
- [ ] **Step 3:** реалізувати `scripts/bot/policy.js`.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: `installBot.js`** — перенести код бота з `playtest.mjs` без зміни логіки ухилення. Без `mortal` — як зараз (безсмертя з підрахунком). З `mortal` — `hurtPlayer` не підміняється; коли `scene.dead`, заповнити `result` (killer — найближче джерело, як у наявному підрахунку `src`). Рішення (`jump`/`panic`) іде через `delayedDecision`; стрибок із затримкою — `setTimeout`, повторний стрибок, поки відкладений не відпрацював, не планується. Картки — через `pickCard`. Боси — `reachedT` з події появи боса (наявний `bossStart`/фази), `killedT` з `enemy:killed`.
- [ ] **Step 6: Перевірка руками** — `node scripts/playtest.mjs --mortal --skill noob --picks random --seed 3 --seconds 300` закінчується смертю зі заповненим `result`; `--skill pro` у тих самих умовах живе довше (один прогін, не доказ — записати числа). Старий виклик без прапорців працює як раніше.
- [ ] **Step 7: Commit.**

### Task 3: Пакетний прогін і звіт

**Files:**
- Create: `scripts/balance.mjs`, `scripts/bot/summarize.js`, `scripts/bot/net.js`
- Modify: `package.json` (`"balance": "node scripts/balance.mjs"`), `.gitignore` (`balance-results/`)
- Test: `tests/balanceSummary.test.js`

**Interfaces:**
- Consumes: `installBot` і `result` з Task 2; `PRESETS`, ключ `'slime-climb.tuning'` з `Tuning.js`.
- Produces:
  - `isExternal(url: string, origin: string): boolean` (`scripts/bot/net.js`) — усе, що не `origin`, а також `data:`/`blob:` дозволені.
  - Рядок JSONL: `{ variant, skill, picks, seed, outcome: 'dead'|'alive'|'timeout'|'error', t, steps, distancePx, biome, loop, killer, maxLevel, bosses, fps, error? }`.
  - `summarize(rows): Group[]`, де `Group = { variant, skill, picks, n, lowFps, errors, timeouts, tMedian, tP25, tP75, distMedian, bosses: { [id]: { reached: number, killed: number } } /* частки 0..1 від n без lowFps */, killers: [string, number][] /* топ-5 */ }`; `renderMarkdown(groups): string`.

- [ ] **Step 1: Тести** — `tests/balanceSummary.test.js`:
  - `isExternal('https://slime-climb-leaderboard.zychkov-serhii.workers.dev/scores', 'http://localhost:5180') === true`; `isExternal('http://localhost:5180/src/main.js', 'http://localhost:5180') === false`.
  - `summarize` на 5 рядках однієї групи: t = 60, 100, 140, 200 з fps 50 і один рядок fps 12 → `n:5, lowFps:1, tMedian:120`; рядок з fps 12 не впливає на медіану.
  - `bosses.spider.reached` = 0.75, коли 3 з 4 нормальних рядків мають `bosses.spider.reachedT`.
  - Рядки `error` і `timeout` рахуються в `errors`/`timeouts`; `timeout` бере участь у медіані як цензурований (t = ліміт), `error` — ні.
  - `renderMarkdown` містить рядок таблиці з назвою варіанта `Норма`.
- [ ] **Step 2:** → FAIL. **Step 3:** реалізувати `net.js`, `summarize.js`. **Step 4:** → PASS.
- [ ] **Step 5: `scripts/balance.mjs`** — прапорці: `--variants <json>` (за замовчуванням три `PRESETS`: `{ "Легко": values, … }`), `--skills mid,noob`, `--picks meta,random`, `--seeds 1-60`, `--workers 3`, `--max-seconds 900`, `--hours 5`, `--out balance-results`. Один Vite-сервер, один `chromium.launch` (ті ж `args`, що в playtest), `--workers` сторінок паралельно. Черга завдань — зовнішній цикл по seed, усередині по variant×skill×picks (обірваний бюджетом прогін лишається збалансованим). На сторінку: `page.route('**/*')` з `isExternal` → `abort`; `addInitScript` кладе пресет у `localStorage['slime-climb.tuning']`; `?seed=` у URL; `installBot({mortal:true, …, botSeed: seed})`; опитування раз на 5 с до `result`, `--max-seconds` (→ `timeout`) або `pageerror`/зниклої сцени Game (→ `error`). Кожен рядок одразу `appendFile` у `results.jsonl`. Нові завдання не стартують після `--hours`. В кінці — `summary.json` і `summary.md`.
- [ ] **Step 6: Димовий прогін** — `npm run balance -- --seeds 1-2 --skills mid --picks meta --workers 2 --max-seconds 60 --out /tmp/br` → `results.jsonl` з 6 рядками (3 пресети × 2 seed), `summary.md` з трьома групами; у логах жодного запиту на `workers.dev`.
- [ ] **Step 7: Commit.**

### Task 4: Workflow «Balance» на GitHub Actions + документація

**Files:**
- Create: `.github/workflows/balance.yml`, `docs/balance-bot.md`
- Modify: `CLAUDE.md` («Стан»)

**Interfaces:**
- Consumes: `npm run balance` з Task 3.

- [ ] **Step 1: Workflow** — тільки `workflow_dispatch` (без розкладу: не палити ніч на незмінному коді). Inputs (рядки): `seeds` `1-60`, `skills` `mid,noob`, `picks` `meta,random`, `workers` `3`, `hours` `5`, `variants` `''`. `runs-on: ubuntu-latest`, `timeout-minutes: 345`, `concurrency: { group: balance, cancel-in-progress: false }`, `permissions: contents: read`. Кроки: checkout, setup-node 22 з cache npm, `npm ci`, `npx playwright install --with-deps chromium`, `npm run balance` — inputs передаються через `env:`, а не `${{ }}` усередині `run` (захист від ін'єкції); `actions/upload-artifact@v4` з `if: always()`, ім'я `balance-<run_id>`, шлях `balance-results/`, `retention-days: 14`.
- [ ] **Step 2: Перевірка YAML** — `node -e "require('yaml')"` недоступний без залежності, тож `npx --yes js-yaml .github/workflows/balance.yml` (одноразово, не в package.json) розбирає файл без помилок. Справжня перевірка — перший запуск після злиття.
- [ ] **Step 3: `docs/balance-bot.md`** — як запустити (Actions → Balance → Run workflow; локально `npm run balance`), що означає кожен стовпчик `summary.md`, обмеження: бот бачить усе й не має пальця, «про» ≠ людина; рівні скілу калібрувати за людськими забігами (порівняти медіану смерті людини на «Норма» з `mid`/`noob`).
- [ ] **Step 4: CLAUDE.md** — «Стан»: що зроблено, ризики, що перший нічний прогін ще не робили.
- [ ] **Step 5: Commit + PR 2**, злиття, APK за звичним правилом.

### Після злиття (не код)

Користувач (або Claude, якщо є доступ до `gh workflow run`) запускає «Balance» на ніч. Claude забирає артефакт, читає `summary.md` і пропонує нові числа для `PRESETS` у `Tuning.js` окремим PR, з позначкою, які висновки тримаються на малій вибірці.
