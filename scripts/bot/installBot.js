// Код бота виконується всередині сторінки (dev-режим дає window.game): page.evaluate(installBot, opts).
// Функцію серіалізують у сторінку, тож зовнішніх змінних тут не можна — модулі вантажимо через Vite.
// opts: mortal — справжня смерть (інакше безсмертя з підрахунком), skill — 'pro'|'mid'|'noob' (scripts/bot/policy.js),
// picks — 'meta'|'random'|'weapon:<id>', botSeed — seed власного рандому бота (рандом гри не чіпає).
// З mortal після смерті заповнюється window.__report.result (див. scripts/balance.mjs).
export async function installBot(opts = {}) {
  const { mortal = false, skill = 'pro', picks = 'meta', botSeed = 1 } = opts;
  const { SKILLS, immortalRefill, noticeDelay, pickCard, wantInvis } = await import('/scripts/bot/policy.js');
  const { mulberry32 } = await import('/src/systems/Rng.js');
  const { hitName, hitSource } = await import('/src/game/hitSource.js');
  const { trainDiveWindows } = await import('/scripts/bot/trainDive.js');
  const { giftsOnJump } = await import('/scripts/bot/giftCatch.js');
  const { createHitTracker } = await import('/scripts/bot/blindHits.js');
  const { flightPath, reversePlanPath } = await import('/scripts/bot/reverse.js');
  const { hitbox } = await import('/scripts/bot/hitbox.js');
  const { batFar } = await import('/scripts/bot/bats.js');
  const { lanternOnJumpPath, lanternThreats } = await import('/scripts/bot/lanterns.js');
  const { salamanderThreat } = await import('/scripts/bot/salamander.js');
  const { BALANCE } = await import('/src/config/balance.js');
  const { pourRectX } = await import('/src/systems/KazanPlanner.js');
  const botRand = mulberry32(botSeed);
  const SK = SKILLS[skill] ?? SKILLS.pro;
  const g = window.game;
  const s = g.scene.getScene('Game');
  const report = { deaths: [], hits: [], bossStart: null, bossKilled: null, picks: [], maxLevel: 1, bosses: {}, result: null };
  window.__report = report;
  const BOSS_OF = { boss: 'spider' }; // тип у enemy:killed → id боса; решта збігаються (shkodko, kolya, bear, kazan, zombie)
  const bossNow = {}; // id боса → ключ у report.bosses, під яким його бачили востаннє
  const bossKey = (id) => (s.loop > 0 ? `${id}#${s.loop + 1}` : id); // боси 2-го кола — окремі записи (spider#2)

  // безсмертя з чесним підрахунком: справжня логіка шкоди, але життя відновлюються
  const origHurt = s.hurtPlayer.bind(s);
  const tracker = createHitTracker(); // «сліпі удари»: не бачив / відкинув / запізно / пастка / panic / у стрибку (blindHits.js)
  let curJump = null; // чому бот стрибнув: { why: 'panic' | 'plan' } — удар у польоті класифікується окремо
  s.hurtPlayer = function (amount = 1, srcObj = null) {
    if (this.paused || this.dead) return false;
    const before = this.health.invulnerableUntil;
    const refill = immortalRefill(this.health.lives, amount);
    const wouldDie = refill !== null && this.nowMs >= before;
    // перед «смертельним» ударом (і −3 від Пшикача) додаємо життів — гра йде далі, а смерть записуємо
    if (wouldDie && !mortal) this.health = { ...this.health, lives: refill };
    const took = origHurt(...arguments);
    if (this.health.invulnerableUntil === before) return took; // невразливість — удару не було
    if (wouldDie) { report.deaths.push(+this.elapsedSec.toFixed(1)); report.stepsAtDeath ??= this.runSteps; }
    const p = this.player;
    const src = this.lastHurtSrc ?? hitSource(this); // справжнє джерело з hurtPlayer (фідбек-14 етап 1)
    if (srcObj?.type === 'bat' && bats.has(srcObj)) bats.get(srcObj).hit = true;
    const bh = tracker.hit(this.elapsedSec, srcObj, src, p.isJumping ? curJump ?? { why: 'plan' } : null);
    report.hits.push({ t: +this.elapsedSec.toFixed(2), src, cls: bh.cls, lead: bh.lead, biome: this.biome, jumping: p.isJumping, rev: Boolean(p.jumpState?.reversed), k: p.jumpState ? +p.jumpState.k.toFixed(2) : null });
    if (mortal && this.dead && !report.result) {
      report.result = { outcome: 'dead', t: +this.elapsedSec.toFixed(1), steps: this.runSteps, distancePx: Math.round(this.distancePx), biome: this.biome, stage: this.stage, loop: this.loop, killer: src, maxLevel: report.maxLevel, cards: report.picks, bosses: report.bosses, invis: report.invis?.length ?? 0, rush: report.rushCaught ?? [], blind: report.hits.reduce((m, h) => { const r = (m[h.src] ??= {}); r[h.cls] = (r[h.cls] || 0) + 1; return m; }, {}) };
    }
    if (window.__hitctx) {
      const k = this.enemies.getChildren().find((e) => e.type === 'kazan');
      const near = [...this.enemyProjectiles.getChildren(), ...this.enemies.getChildren(), ...this.hazards.getChildren()].filter((o) => o.active && Math.hypot(o.x - p.x, o.y - p.y) < 140).map((o) => `${o.type ?? (o.lavaDrop ? "drop" : "haz")}@${Math.round(o.x)},${Math.round(o.y)}`);
      (report.hitCtx ??= []).push({ t: +this.elapsedSec.toFixed(1), side: p.side, jumping: p.isJumping, y: Math.round(p.y), near, pours: k ? k.pours.map((q) => `${q.side}:${Math.round(q.pourFrom - this.nowMs)}..${Math.round(q.pourTo - this.nowMs)}`) : [], lid: k?.lidWarn ? 'warn' : '', swarm: this.enemies.getChildren().find((e) => e.swarm)?.swarm.locked, last: report.lastDecision });
    }
    return took;
  };

  // кажани (етап «кажани», 2026-12-07): чим скінчився кожен — убито / влучив / зник — і скільки разів бот стрибав,
  // поки той був поруч (< BAT_NEAR). Користувач: стрибок збиває приціл автострільби (кажан доворачує), тож поруч з кажаном стрибає рідше.
  const BAT_NEAR = 400;
  const bats = new Map(); // кажан → { jumps, hit }
  const batsEnd = (b, how) => {
    const r = bats.get(b);
    if (!r) return;
    bats.delete(b);
    const out = (report.bats ??= { kill: 0, hit: 0, gone: 0, jumpsKill: 0, jumpsHit: 0, jumpsGone: 0 });
    out[how] += 1;
    out[`jumps${how[0].toUpperCase()}${how.slice(1)}`] += r.jumps;
  };
  const origJump = s.player.jump.bind(s.player);
  s.player.jump = function (...a) {
    for (const [b, r] of bats) if (b.active && Math.hypot(b.x - this.x, b.y - this.y) < BAT_NEAR) r.jumps += 1;
    return origJump(...a);
  };
  s.events.on('postupdate', () => {
    for (const e of s.enemies.getChildren()) if (e.active && e.type === 'bat' && !bats.has(e)) bats.set(e, { jumps: 0, hit: false });
    for (const [b, r] of bats) if (!b.active) batsEnd(b, r.hit ? 'hit' : 'gone');
  });
  s.events.on('enemy:killed', (e) => { if (e.type === 'bat') batsEnd(e.obj, bats.get(e.obj)?.hit ? 'hit' : 'kill'); });

  // фази боса: коли почався і скінчився рій (невразливість), коли лють
  report.boss = [];
  report.winter = { roars: 0, gifts: 0, santa: 0 };
  const origRoar = s.roarPlayer.bind(s);
  s.roarPlayer = function () {
    report.winter.roars += 1;
    return origRoar();
  };
  const origGift = s.collectGift.bind(s);
  s.collectGift = function (g) {
    if (g.active) report.winter.gifts += 1;
    return origGift(g);
  };
  s.events.on('hud:banner', (b) => {
    if (b?.text === 'Санта!') report.winter.santa += 1;
    // подарунковий дощ Шкодька: скільки зловлено за кожен дощ (плашка «Лови подарунки! N/6»)
    const rc = /Лови подарунки! (\d+)/.exec(b?.text ?? '');
    if (rc) { const n = +rc[1]; if (n === 0) (report.rushCaught ??= []).push(0); else if (report.rushCaught?.length) report.rushCaught[report.rushCaught.length - 1] = n; }
    // фази Шкодька видно з плашок
    if (b?.text && /Шкодько|Коля|Казан|Потяг|Ціль|подарунки!|Коло|БОС|ведмідь/.test(b.text) && !/Лови подарунки! [1-9]/.test(b.text)) report.boss.push(`${b.text}@${s.elapsedSec.toFixed(1)}`);
  });
  let immune = false;
  s.events.on('hud:boss', (b) => {
    if (b && b.invulnerable !== immune) {
      immune = b.invulnerable;
      report.boss.push(`${immune ? 'swarm' : 'swarmEnd'}@${s.elapsedSec.toFixed(1)}`);
    }
  });
  s.events.on('boss:rage', () => report.boss.push(`rage@${s.elapsedSec.toFixed(1)}`));

  const HALF_P = 24;
  const MARGIN = 10; // запас прогнозу, px
  // тривалість стрибка залежить від стану (ричання ведмедя — утричі довший)
  const jumpT = () => 0.38 / (s.player.speedMul || 1);
  const HORIZON = 1.2;
  const LION_STOP = 220; // BALANCE.enemies.lion.lungeBelowPx (бот не імпортує баланс)

  /** Чи зачепить об'єкт o гравця, якщо той стоїть у (x, y) в момент t (сек від зараз). */
  function hitsAt(o, x, y, t, scroll) {
    // етап 11: віртуальні загрози з вікном часу (струмінь саламандри, лава й кришка Казана)
    if (o.from !== undefined && (t < o.from || t > o.to)) return false;
    const box = hitbox(o);
    const bw = box.w / 2;
    const bh = box.h / 2;
    const vx = o.body ? o.body.velocity.x : 0;
    let vy = o.body ? o.body.velocity.y : 0;
    if (o.scrollsWithWorld !== false) vy += scroll;
    const ox = box.x + vx * t;
    let oy = box.y + vy * t;
    // левиця, що біжить угору стіною, завжди зупиняється на LION_STOP під гравцем і блимає перед ривком — людина це бачить.
    // Лінійний прогноз «добігала» її до гравця, закривав ту стіну на 2,5 с, і бот панікував та стрибав у шипи (етап 1, 2026-12-04).
    if (o.type === 'lion' && !o.lunging) oy = Math.max(oy, s.player.baseY + LION_STOP);
    return Math.abs(ox - x) < bw + HALF_P + MARGIN && Math.abs(oy - y) < bh + HALF_P + MARGIN;
  }

  // скіл: справжній об'єкт бот враховує лише через noticeDelay після першої появи; віртуальні попередження — одразу
  const noticeAt = new WeakMap();
  function noticed(o) {
    const key = o.src ?? (o.scene ? o : null);
    if (!key) return true;
    if (!noticeAt.has(key)) noticeAt.set(key, s.nowMs + noticeDelay(SK, botRand));
    return s.nowMs >= noticeAt.get(key);
  }

  // переслідувачів (кажан, павучок) здалеку збиває автострільба — як і людина, бот зважає на них лише поблизу.
  // Крім рою павучихи (controlled) — він окремо, swarmThreats нижче. До 2026-12-04 рій ішов як звичайні павучки: бот стрибав
  // в останню мить крізь хмару з розкидом ±70 px, а «проґавлені» скілом павучки строю були невидимі (люди 7/7 вбили павучиху, бот 13–38%).
  // Ельф (етап 3, 2026-12-04) — теж переслідувач: доворачує на гравця, доки не підлетить на homingStopPx (240), а далі летить
  // прямо. Лінійний прогноз тягнув далекого ельфа на 2,5 с уперед, і він разом із шипами закривав обидві стіни: у зимі 10% кадрів
  // були panic. Людина бачить, що ельф ще наводиться, і ухиляється, коли він «зважився» (≈1 с до удару на 250 px/с).
  const CHASER_RANGE = { bat: 250, smallSpider: 250, elf: 240 };
  // Кажан (етап «кажани», 2026-12-07): стрибок збиває приціл автострільби — бот, як людина, стоїть і ухиляється
  // лише за BAT_DODGE_SEC до контакту (scripts/bot/bats.js). Кажани ведмедя й 2-го кола — так само.
  const farChaser = (o, p) => {
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (o.type === 'bat' && o.body) return d > CHASER_RANGE.bat || batFar(d, Math.hypot(o.body.velocity.x, o.body.velocity.y + s.currentScroll * (o.scrollsWithWorld === false ? 0 : 1)));
    // ліхтарик — замість спрайта тіло, політ і вибух у своїх вікнах (lanternThreats нижче, scripts/bot/lanterns.js)
    if (o.type === 'lantern') return true;
    return CHASER_RANGE[o.type] !== undefined && d > CHASER_RANGE[o.type];
  };
  // Рій людина бачить як одну зграю: помічає її разом (ключ — center заходу, новий на кожен захід), годинник реакції — з вильоту.
  // Поки зграя доводиться, стрибок марний (вона поверне за гравцем) — бот, як людина, чекає, доки рій піде прямо (locked).
  // Розкид і тремтіння строю бот не прогнозує, тож павучок рою — ширший на SWARM_PAD з кожного боку.
  const SWARM_PAD = 16;
  function swarmThreats() {
    const sw = s.enemies.getChildren().find((e) => e.active && e.swarm)?.swarm;
    if (!sw || sw.state !== 'flying' || !sw.center || !noticed({ src: sw.center }) || !sw.locked) return [];
    return sw.spiders.filter((sp) => sp.active && sp.body).map((sp) => ({
      x: sp.x, y: sp.y, displayWidth: sp.displayWidth + 2 * SWARM_PAD, displayHeight: sp.displayHeight + 2 * SWARM_PAD,
      body: sp.body, scrollsWithWorld: false, active: true, type: 'smallSpider', controlled: true, src: sw.center,
    }));
  }
  let candidates = []; // усе, що бот розглядав у цьому кадрі, до відбору (для «сліпих ударів»)
  // назва джерела, як її дасть hurtPlayer: віртуальні загрози мають hitAs, шипи — 'spike'
  const nameOf = (o) => o.hitAs ?? (s.hazards.contains(o) ? hitName(o) ?? 'spike' : hitName(o.src && typeof o.src === 'object' && o.src.scene ? o.src : o) ?? o.type);
  /** Кадр трекера: чи влучить кожен кандидат у гравця на його стіні за HORIZON с. */
  function trackHits(list) {
    const listed = new Set(list);
    const x = s.player.wallX(s.player.side);
    const items = [];
    for (const o of [...candidates, ...list.filter((o) => o.controlled)]) {
      if (!o.active || o.visible === false) continue;
      let predicted = false;
      if (listed.has(o)) for (let t = 0; t <= HORIZON; t += 0.05) if (hitsAt(o, x, s.player.baseY, t, s.currentScroll)) { predicted = true; break; }
      items.push({ key: o.src && typeof o.src === 'object' ? o.src : o, name: nameOf(o), predicted, listed: listed.has(o) });
    }
    tracker.frame(s.elapsedSec, items);
  }
  const BALANCE_FALL = 950; // BALANCE.plaksiy.scream.fallSpeed (бот не імпортує баланс)
  function threats() {
    const p = s.player;
    // бомба Шкодька, що лежить, — небезпека розміром з радіус вибуху (стоїть і їде зі світом)
    const bombs = s.bombs.getChildren().filter((b) => b.landed).map((b) => ({ x: b.x, y: b.y, displayWidth: b.radius * 2, displayHeight: b.radius * 2, active: true, type: 'bomb', src: b, hitAs: 'bomb' }));
    const now = s.nowMs;
    // ліхтарик (2026-12-08): поруч — нерухоме тіло точного розміру, що зайнявся, — ще й вибух лише в мить вибуху
    // (до цього: летить — як куля, вибух — одразу й назавжди; бот усередині, panic, 23 удари на 3 бої в бамбуку)
    const lanterns = s.enemies.getChildren().filter((e) => e.active && e.type === 'lantern').flatMap((e) => lanternThreats(e, p, now, BALANCE.enemies.lantern, MARGIN));
    // струмінь саламандри — стовп уздовж її стіни (salamander.js); павучиха, Казан, потяг — нижче
    const W = s.scale.width;
    const virt = [];
    for (const e of s.enemies.getChildren()) {
      if (!e.active) continue;
      // тінь удару павучихи: людина бачить її весь telegraphMs. Сама павучиха в цей час ковзає вбік на висоті hangY,
      // і прогноз за швидкістю падіння не бачить — бот дізнавався про удар лише з початком падіння (~0,5 с до удару).
      // Небезпечна колона — від кінця тіні, поки павучиха падає й повертається вгору повз гравця.
      if (e.type === 'boss' && e.state === 'telegraph' && e.shadow?.visible) {
        const T = e.timings();
        const mul = e.speedMul(now) || 1;
        const from = Math.max(e.stateUntil - now, 0) / 1000;
        const drop = (e.strikeY() - e.y) / (T.dropSpeed * mul);
        const back = (e.strikeY() - s.player.baseY + s.player.displayHeight + e.displayHeight / 2) / (T.retreatSpeed * mul);
        virt.push({ x: e.strikeX, y: s.player.baseY, displayWidth: e.displayWidth, displayHeight: 2000, active: true, type: 'boss', scrollsWithWorld: false, from, to: from + drop + back, src: e, hitAs: 'spider' });
      }
      if (e.salamander) { const b = salamanderThreat(e, s.player, now, BALANCE.enemies.salamander); if (b) virt.push(b); }
      if (e.type === 'kazan' && e.pours) {
        for (const p of e.pours) {
          const busyTo = p.pourTo + (p.enhanced ? 2000 : 0);
          if (busyTo < now) continue;
          const pr = pourRectX(p.side, W, BALANCE.wallWidth, BALANCE.kazan.pour.widthPx); // фідбек-17: смуга з конфігу, небезпечна й у стрибку
          virt.push({ x: pr.x + pr.w / 2, y: s.player.baseY, displayWidth: pr.w, displayHeight: 2000, active: true, type: 'lava', scrollsWithWorld: false, from: (p.pourFrom - now) / 1000 - 0.05, to: (busyTo - now) / 1000, hitAs: 'kazanPour' });
        }
        if (e.lidWarn) virt.push({ x: W / 2, y: e.lidWarn.y, displayWidth: W, displayHeight: 40, active: true, type: 'lid', scrollsWithWorld: false, from: (e.lidWarn.at - now) / 1000, to: (e.lidWarn.at - now + 900) / 1000, hitAs: 'lid' }); // туди — на висоті гравця, назад — вище
      }
    }
    // етап 4: пірнання потяга Шкодька — людина бачить стрілку на стіні за warnPx шляху, далі сам потяг (див. trainDive.js)
    const tr = s.enemies.getChildren().find((e) => e.active && e.type === 'shkodko' && e.train && !e.train.finished)?.train;
    if (tr) {
      const N = BALANCE.shkodko.train;
      const cars = [tr.loco, ...tr.wagons];
      let last = 0;
      cars.forEach((c, i) => { if (c.active) last = i; });
      const wins = trainDiveWindows({
        dives: tr.snake.dives, headD: tr.snake.headD, length: last * tr.spacing + tr.layout.carW / 2,
        speed: N.speed * (tr.loco.speedMul?.(now) || 1), near: tr.layout.carW / 2 + s.player.displayHeight / 2 + 10,
        horiz: Math.abs(tr.layout.xEnd('left') - tr.layout.xUp('left')), warnPx: N.snake.warnPx,
      });
      for (const w of wins) virt.push({ x: s.player.wallX(w.side), y: s.player.baseY, displayWidth: 20, displayHeight: 40, active: true, type: 'wagon', scrollsWithWorld: false, from: w.from, to: w.to, hitAs: 'wagon' });
    }
    // біом 5: удар рукою мерця — смуга на стіні від замаху до кінця удару; Пшикач з ґнотом — коло вибуху
    for (const e of s.enemies.getChildren()) {
      if (e.active && e.type === 'zombie' && e.strike) {
        const z = e.strike.zone;
        virt.push({ x: z.x + z.w / 2, y: z.y + z.h / 2, displayWidth: z.w, displayHeight: z.h, active: true, type: 'hand', scrollsWithWorld: false, from: (e.strike.hitAt - now) / 1000 - 0.05, to: (e.strike.hitAt + 300 - now) / 1000, hitAs: 'zombieStrike' });
      }
      // біом 6: попередження каменя Плаксія — стіна небезпечна від приблизного удару каменя до його проходу
      if (e.active && e.type === 'plaksiy' && e.stones) {
        for (const st of [...e.stones.left, ...e.stones.right]) {
          if (!st.warning) continue;
          const side = st.x < W / 2 ? 'left' : 'right';
          const hit = (st.dropAt - now) / 1000 + (s.player.baseY + 40) / BALANCE_FALL;
          virt.push({ x: s.player.wallX(side), y: s.player.baseY, displayWidth: 20, displayHeight: 140, active: true, type: 'stone', scrollsWithWorld: false, from: hit - 0.2, to: hit + 0.15, hitAs: 'stalactite' });
        }
      }
      // 2-ге коло й лава (фідбек-14 4б): смуги вздовж стіни — гарячий слід ведмедя, гейзер Казана, повінь Плаксія.
      // Людина бачить бліде блимання warnMs до удару; бот (до 2026-12-05) зон не бачив зовсім. Зона б'є лише того, хто
      // сидить на її стіні в [yFrom, yTo] (гейзер росте знизу — беремо всю висоту, як обережна людина). Без шкоди (лід
      // ведмедя — лише попередження бурульок, ms 0; слиз Колі) — не загроза.
      const ZONE_HIT = { lavaBear: { hot: 'lavaBearTrail' }, kazan: { steam: 'kazanGeyser' }, plaksiy: { '*': 'plaksiyTears' } };
      const zoneHit = ZONE_HIT[e.type];
      if (e.active && zoneHit && e.zones?.list) {
        for (const z of e.zones.list) {
          const name = zoneHit[z.kind] ?? zoneHit['*'];
          if (!name || !(z.ms > 0)) continue;
          const on = (z.bornAt + z.warnMs - now) / 1000;
          const off = (z.bornAt + z.warnMs + z.ms - now) / 1000;
          if (off < 0) continue;
          virt.push({ x: s.player.wallX(z.side), y: (z.yFrom + z.yTo) / 2, displayWidth: 20, displayHeight: z.yTo - z.yFrom, active: true, type: 'zone', scrollsWithWorld: false, from: on, to: off, src: z, hitAs: name });
        }
      }
      if (e.active && e.puffball && e.fuseAt != null) virt.push({ x: e.x, y: e.y, displayWidth: 240, displayHeight: 240, active: true, type: 'puffBlast', scrollsWithWorld: false, src: e, hitAs: 'puffball' });
    }
    for (const l of s.enemyProjectiles.getChildren()) {
      if (l.active && l.type === 'lid') virt.push({ x: W / 2, y: l.y, displayWidth: W, displayHeight: 40, active: true, type: 'lid', scrollsWithWorld: false, from: 0, to: (1600 - (now - l.bornAt)) / 1000, src: l, hitAs: 'lid' });
    }
    const real = [...s.hazards.getChildren(), ...s.enemies.getChildren(), ...s.enemyProjectiles.getChildren().filter((o) => o.type !== 'lid')];
    // Годинник реакції — з першої появи на екрані (етап 3, 2026-12-04), як у людини: вона бачить кажана згори екрана
    // й пінгвіна, що блимає перед ривком. Раніше годинник стартував, лише коли об'єкт ставав загрозою: кажан — ближче
    // за 250 px (≈0,6 с до удару, і ще 250–650 мс реакції), пінгвін — після ривка.
    const H = s.scale.height;
    for (const o of real) if (o.active && o.visible !== false && o.y + (o.displayHeight || 0) / 2 > 0 && o.y - (o.displayHeight || 0) / 2 < H) noticed(o);
    candidates = [...real, ...bombs, ...lanterns, ...virt];
    return candidates.filter(
      (o) => o.active && !o.harmless && o.visible !== false && !o.controlled && !farChaser(o, p) && noticed(o),
    ).concat(swarmThreats());
  }

  /** Перший момент удару, якщо стояти на стіні side від t0 до t1. */
  function dangerOnWall(side, t0, t1, list) {
    const x = s.player.wallX(side);
    const y = s.player.baseY;
    for (let t = t0; t <= t1; t += 0.03) {
      for (const o of list) if (hitsAt(o, x, y, t, s.currentScroll)) return t;
    }
    return Infinity;
  }

  /** Скільки секунд безпечно, якщо стрибнути зараз: політ + стояння на іншій стіні. */
  function safeIfJump(list, horizon) {
    const from = s.player.wallX(s.player.side);
    const other = s.player.side === 'left' ? 'right' : 'left';
    const to = s.player.wallX(other);
    for (let t = 0; t <= jumpT(); t += 0.03) {
      const k = t / jumpT();
      const x = from + (to - from) * k;
      const y = s.player.baseY - 80 * Math.sin(Math.PI * k);
      for (const o of list) if (hitsAt(o, x, y, t, s.currentScroll)) return t;
    }
    return dangerOnWall(other, jumpT(), horizon, list);
  }

  const STEP = 0.05;
  const N = Math.round(2.5 / STEP);
  const LEAD_STEPS = Math.round(0.4 / STEP); // за скільки до удару по своїй стіні людина вже стрибає

  /** Прогноз на 2,5 с уперед над списком загроз: стояти, стрибати, а також шлях польоту (розворот). */
  function search(list) {
    const J = Math.round(jumpT() / STEP);
    const scroll = s.currentScroll;
    const y = s.player.baseY;
    const xs = { left: s.player.wallX('left'), right: s.player.wallX('right') };
    const hitWall = (side, i) => list.some((o) => hitsAt(o, xs[side], y, i * STEP, scroll));
    const hitJump = (side, i) => {
      const other = side === 'left' ? 'right' : 'left';
      // реальна затримка: твін зрушує слизака лише за 1–2 кадри — один крок він ще на стіні
      if (hitWall(side, i + 1)) return true;
      // нерухомий ліхтарик над ботом потрапляє між кроками — для нього дрібніші (scripts/bot/lanterns.js)
      const arc = (f) => [xs[side] + (xs[other] - xs[side]) * f, y - 80 * Math.sin(Math.PI * f)];
      if (lanternOnJumpPath(list, arc, J, (o, x, yy) => hitsAt(o, x, yy, 0, scroll))) return true;
      for (let k = 0; k <= J; k++) {
        const f = k / J;
        const x = xs[side] + (xs[other] - xs[side]) * f;
        const yy = y - 80 * Math.sin(Math.PI * f);
        if (list.some((o) => hitsAt(o, x, yy, (i + k) * STEP, scroll))) return true;
      }
      return false;
    };
    const memo = new Map();
    const ok = (side, i) => {
      if (i >= N) return true;
      const key = side + i;
      if (memo.has(key)) return memo.get(key);
      let r = false;
      if (!hitWall(side, i)) {
        r = ok(side, i + 1);
        if (!r && !hitJump(side, i)) r = ok(side === 'left' ? 'right' : 'left', i + J);
      }
      memo.set(key, r);
      return r;
    };
    /** Шлях польоту від стіни side: fs[i] — прогрес через i0+i кроків; потім стояти на стіні land (і далі як ok). */
    const pathOk = (side, fs, i0, land) => {
      const other = side === 'left' ? 'right' : 'left';
      for (let i = 0; i < fs.length; i++) {
        const f = fs[i];
        const x = xs[side] + (xs[other] - xs[side]) * f;
        const yy = y - 80 * Math.sin(Math.PI * f);
        if (list.some((o) => hitsAt(o, x, yy, (i0 + i) * STEP, scroll))) return false;
      }
      return ok(land, i0 + fs.length - 1);
    };
    /** Крок першого удару на шляху й далі стоячи на стіні land (Infinity — без удару до кінця прогнозу). */
    const pathDanger = (side, fs, land) => {
      const other = side === 'left' ? 'right' : 'left';
      for (let i = 0; i < fs.length; i++) {
        const x = xs[side] + (xs[other] - xs[side]) * fs[i];
        if (list.some((o) => hitsAt(o, x, y - 80 * Math.sin(Math.PI * fs[i]), i * STEP, scroll))) return i;
      }
      for (let i = fs.length - 1; i < N; i++) if (hitWall(land, i)) return i;
      return Infinity;
    };
    /** Для журналу: хто перший влучить на шляху (назва, тип, позиція й швидкість), як у pathDanger. */
    const pathWho = (side, fs, land) => {
      const other = side === 'left' ? 'right' : 'left';
      const d = (o, i) => ({ who: nameOf(o), type: o.type ?? null, step: i, o: [Math.round(o.x), Math.round(o.y)], v: o.body ? [Math.round(o.body.velocity.x), Math.round(o.body.velocity.y)] : null, sww: o.scrollsWithWorld ?? null, size: [Math.round(o.displayWidth || 0), Math.round(o.displayHeight || 0)] });
      for (let i = 0; i < fs.length; i++) {
        const x = xs[side] + (xs[other] - xs[side]) * fs[i];
        const yy = y - 80 * Math.sin(Math.PI * fs[i]);
        const o = list.find((q) => hitsAt(q, x, yy, i * STEP, scroll));
        if (o) return { ...d(o, i), p: [Math.round(x), Math.round(yy)] };
      }
      for (let i = fs.length - 1; i < N; i++) { const o = list.find((q) => hitsAt(q, xs[land], y, i * STEP, scroll)); if (o) return d(o, i); }
      return null;
    };
    return { J, hitWall, hitJump, ok, pathOk, pathDanger, pathWho };
  }

  /** Розворот (2026-12-06): стрибнути зараз і розвернутися на кроці r — чи є r, з яким виживаємо на своїй стіні. */
  function reverseRescue(list) {
    const { J, hitWall, pathOk } = search(list);
    const side = s.player.side;
    if (hitWall(side, 1)) return false; // реальна затримка старту, як у hitJump
    for (let r = 1; r < J; r++) if (pathOk(side, reversePlanPath(r, J).fs, 0, side)) return true;
    return false;
  }

  /** У польоті, як людина: сяду на удар (у польоті чи до REV_SOON після приземлення), а назад — безпечно або
   *  зворотний політ чистий і на своїй стіні є щонайменше REV_GAIN до удару → тап (розворот). Лише «вижити 2,5 с» (як ok) замало: у panic прогноз закриває
   *  обидві стіни, і перша версія не розвернулась жодного разу, навіть за мить до шипа (трава seed 2, 2026-12-06). */
  const REV_SOON = Math.round(0.3 / STEP);
  const REV_GAIN = 2;
  /** Чи влучить o на шляху fs від стіни side і далі стоячи на land до кроку until. */
  function objOnPath(o, side, fs, land, until) {
    const other = side === 'left' ? 'right' : 'left';
    const xa = s.player.wallX(side), xb = s.player.wallX(other), y = s.player.baseY, sc = s.currentScroll;
    for (let i = 0; i < fs.length; i++) if (hitsAt(o, xa + (xb - xa) * fs[i], y - 80 * Math.sin(Math.PI * fs[i]), i * STEP, sc)) return true;
    const xl = s.player.wallX(land);
    for (let i = fs.length - 1; i <= until; i++) if (hitsAt(o, xl, y, i * STEP, sc)) return true;
    return false;
  }

  /** Рішення про розворот над списком загроз: 'safe' | 'later' | null (+ журнал відмов). */
  function reverseDecision(list, js, tag) {
    const { J, pathOk, pathDanger, pathWho } = search(list);
    const fwd = flightPath(js.k, 1, J);
    if (pathOk(js.from, fwd.fs, 0, js.to)) return { why: null, fwd };
    const back = flightPath(js.k, -1, J);
    const fd = pathDanger(js.from, fwd.fs, js.to);
    const log = (why, bd) => (report.revLog ??= []).push({ t: +s.elapsedSec.toFixed(2), k: +js.k.toFixed(2), why: why + tag, fwd: fd, back: bd, fwdLen: fwd.fs.length, backLen: back.fs.length });
    if (pathOk(js.from, back.fs, 0, js.from)) { log('safe', null); return { why: 'safe' }; }
    if (fd > fwd.fs.length - 1 + REV_SOON) return { why: null, fwd, back, late: true }; // удар не скоро — ще встигнемо стрибнути далі
    const bd = pathDanger(js.from, back.fs, js.from);
    // удар на зворотному шляху в повітрі — не порятунок: другого розвороту немає, бот лише міняє один удар на інший
    // (трава seed 3, 2026-12-06: усі 4 удари в польоті прийшли після таких розворотів, саме тоді, коли казав прогноз).
    // Тож розворот «пізніше» — лише якщо назад летимо чисто й на стіні є REV_GAIN, щоб стрибнути знову.
    if (bd < back.fs.length - 1 + REV_GAIN || bd < fd + REV_GAIN) {
      // журнал відмов (розбір лави, 2026-12-06): хто, за прогнозом, вдарить уперед і назад — звірити з тим, що вдарило
      const rj = (report.revReject ??= []);
      if (rj.length < 300) rj.push({ t: +s.elapsedSec.toFixed(2), k: +js.k.toFixed(2), tag, fwd: fd, back: bd, backLen: back.fs.length, fWho: pathWho(js.from, fwd.fs, js.to), bWho: pathWho(js.from, back.fs, js.from) });
      return { why: null, fwd, back };
    }
    log('later', bd);
    return { why: 'later' };
  }

  function reverseInFlight(list) {
    const js = s.player.jumpState;
    if (!js || js.reversed) return false;
    const r = reverseDecision(list, js, '');
    if (r.why) return true;
    if (!r.back || r.late) return false;
    // Як людина (розбір лави, 2026-12-06): що влучить і вперед, і назад — неминуче, рішення не міняє. Струмінь
    // саламандри — смуга через увесь коридор — закривав обидва шляхи на тому ж кроці, і бот не тікав від шипа
    // на місці приземлення (5 з 6 ударів шипом при k ≈ 0,96). Відкладаємо спільні загрози й вирішуємо за рештою.
    const fu = r.fwd.fs.length - 1 + REV_SOON, bu = r.back.fs.length - 1 + REV_SOON;
    const common = new Set(list.filter((o) => objOnPath(o, js.from, r.fwd.fs, js.to, fu) && objOnPath(o, js.from, r.back.fs, js.from, bu)));
    if (!common.size) return false;
    return Boolean(reverseDecision(list.filter((o) => !common.has(o)), js, '-common').why);
  }

  /** Пошук на 2,5 с уперед: чи можна вижити, якщо зараз стояти / стрибнути. */
  function plan(list) {
    const { J, hitWall, hitJump, ok } = search(list);
    const sides = ['left', 'right'];
    const side = s.player.side;
    const jumpOk = () => !hitJump(side, 0) && ok(sides[sides.indexOf(side) ^ 1], J);
    const stayOk = !hitWall(side, 0) && ok(side, 1);
    if (stayOk) {
      // Як людина (етап 1, 2026-12-04): загроза на своїй стіні ближче за LEAD — стрибаємо зараз, якщо стрибок безпечний.
      // До цього бот стояв до останнього кадру, коли стрибок ще встигав: будь-яка неточність — удар, а кілька відкладань
      // поспіль закривали обидві стіни (panic) — 53% ударів до павучихи були шипи, які людина бачить здалеку.
      for (let i = 1; i <= LEAD_STEPS; i++) if (hitWall(side, i)) return jumpOk() ? 'jump' : 'stay';
      return 'stay';
    }
    return jumpOk() ? 'jump' : 'panic';
  }

  s.events.on('postupdate', () => {
    if (s.paused || s.dead) return;
    // хронологія біомів і кіл: де забіг був і коли (щоб бачити, на чому зупинився повний прохід)
    const where = `${s.loop}:${s.biome}`;
    if ((report.biomes ??= []).at(-1)?.at !== where) report.biomes.push({ at: where, t: +s.elapsedSec.toFixed(1), lvl: s.progression.level });
    if (s.bossActive && s.seg.boss) {
      // ключ запам'ятовуємо на появі: смерть Плаксія гра обробляє раніше за бота й уже перемикає коло (scene.loop)
      bossNow[s.seg.boss] = bossKey(s.seg.boss);
      const b = (report.bosses[bossNow[s.seg.boss]] ??= { reachedT: null, killedT: null });
      b.reachedT ??= +s.elapsedSec.toFixed(1);
    }
    // подарунки дощу людина бачить, щойно вони вилітають зі Шкодька, — годинник реакції стартує й під час стрибка
    const shk = s.enemies.getChildren().find((e) => e.active && e.type === 'shkodko' && e.state === 'rush');
    if (shk) for (const q of shk.rushGifts) if (q.active) noticed(q);
    if (s.player.isJumping) {
      if (s.player.jumpState.reversed) return;
      if (reverseInFlight(threats())) {
        s.player.press(); // те саме, що тап людини в польоті
        curJump = { why: 'reverse' };
        const rb = ((report.reverses ??= {})[s.biome] ??= 0);
        report.reverses[s.biome] = rb + 1;
      }
      return;
    }
    if (s.bossActive && report.bossStart === null) report.bossStart = +s.elapsedSec.toFixed(1);
    report.maxLevel = Math.max(report.maxLevel, s.progression.level);
    const list = threats();
    trackHits(list);
    let decision = plan(list);
    // як людина (етап 10): ведмідь присів і стрілка показує на нашу стіну — стрибаємо на іншу, якщо там безпечно
    const bear = s.enemies.getChildren().find((o) => (o.type === 'bear' || o.type === 'lavaBear') && o.act === 'warn' && o.target);
    if (bear && decision === 'stay' && Math.abs(bear.target.x - s.player.x) < 60 && safeIfJump(list, 1.2) > 0.8) decision = 'jump';
    // біом 5, як людина: тінь руки мерця на нашій стіні — стрибаємо на іншу (прогноз бачить старт стрибка в смузі й панікує)
    const hand = s.enemies.getChildren().find((o) => o.type === 'zombie' && o.strike && !o.strike.slammed && o.strike.zone.side === s.player.side);
    if (hand && decision !== 'jump') decision = 'jump';
    // етап 4, як людина: дощ подарунків — стрибаємо, коли стрибок зараз перетне подарунок, що падає (видно на екрані),
    // і стрибок безпечний. Зі стіни їх не взяти: лягають у середні 60% коридору. До цього бот ловив 0/6 (Шкодько +25% HP).
    if (shk && decision === 'stay') {
      const gifts = shk.rushGifts.filter((q) => q.active && q.body && q.y > 0 && noticed(q))
        .map((q) => ({ x: q.x, y: q.y, vx: q.body.velocity.x, vy: q.body.velocity.y, w: q.displayWidth, h: q.displayHeight }));
      const other = s.player.side === 'left' ? 'right' : 'left';
      if (gifts.length && giftsOnJump({ gifts, fromX: s.player.wallX(s.player.side), toX: s.player.wallX(other), baseY: s.player.y, jumpT: jumpT(), arcPx: BALANCE.jumpArcPx, halfP: HALF_P }) > 0 && safeIfJump(list, 1.2) > 0.8) {
        decision = 'jump';
        report.giftJumps = (report.giftJumps || 0) + 1;
      }
    }
    report.decisions = report.decisions || {};
    report.decisions[decision] = (report.decisions[decision] || 0) + 1;
    // те саме по біомах: частку panic у зимі не видно з суми за весь забіг (етап 3)
    const byB = ((report.decisionsBy ??= {})[s.biome] ??= {});
    byB[decision] = (byB[decision] || 0) + 1;
    if (window.__hitctx) report.lastDecision = `${decision}@${s.elapsedSec.toFixed(2)} n=${list.filter((o) => o.controlled).length}`;
    if (decision === 'jump') { curJump = { why: 'plan' }; s.player.jump(); }
    else if (decision === 'panic') {
      // хто заважає: типи об'єктів, що влучили б, якщо стояти, у найближчі 0.6 с
      const x = s.player.wallX(s.player.side);
      report.panicBy = report.panicBy || {};
      for (const o of list) {
        for (let t = 0; t < 2.5; t += 0.1) {
          if (hitsAt(o, x, s.player.baseY, t, s.currentScroll)) {
            const k = s.hazards.contains(o) ? 'spike' : o.type || 'bullet';
            report.panicBy[k] = (report.panicBy[k] || 0) + 1;
            const pb = ((report.panicByBiome ??= {})[s.biome] ??= {});
            pb[k] = (pb[k] || 0) + 1;
            break;
          }
        }
      }
      // жодного безпечного варіанту в прогнозі: обираємо, де небезпека пізніше
      const stay = dangerOnWall(s.player.side, 0, 2, list);
      const jump = safeIfJump(list, 2);
      // як людина: кнопка невидимості, коли удару не уникнути (стан кнопки, серця й бос — на екрані)
      const inv = s.buttons.invisHud();
      if (inv && wantInvis({ ready: inv.charge >= 1, invisible: inv.active, blinking: s.nowMs < s.health.invulnerableUntil, lives: s.health.lives, boss: Boolean(s.bossActive), hitInSec: Math.max(stay, jump) })) {
        s.events.emit('skill:invis'); // те саме, що тап по кнопці в HUD
        (report.invis ??= []).push({ t: +s.elapsedSec.toFixed(1), lives: s.health.lives, boss: Boolean(s.bossActive) });
      }
      // розворот у польоті: стрибок + тап назад рятує — стрибаємо, далі вирішує reverseInFlight
      const rescue = reverseRescue(list);
      if (rescue) { const pr = (report.panicRescue ??= {}); pr[s.biome] = (pr[s.biome] || 0) + 1; }
      if (rescue || jump > stay) { curJump = { why: 'panic' }; s.player.jump(); }
    }
  });

  s.events.on('enemy:killed', (e) => {
    if (e.type === 'boss') report.bossKilled = +s.elapsedSec.toFixed(1);
    if (e.type === 'shkodko') report.shkodkoKilled = +s.elapsedSec.toFixed(1);
    if (e.type === 'kolya') report.kolyaKilled = +s.elapsedSec.toFixed(1);
    if (e.type === 'bear') report.bearKilled = +s.elapsedSec.toFixed(1);
    if (e.type === 'kazan') report.kazanKilled = +s.elapsedSec.toFixed(1);
    if (e.type === 'zombie') report.zombieKilled = +s.elapsedSec.toFixed(1);
    if (e.type === 'plaksiy') report.plaksiyKilled = +s.elapsedSec.toFixed(1);
    const bossId = BOSS_OF[e.type] ?? e.type;
    const bk = bossNow[bossId] ?? bossKey(bossId);
    if (report.bosses[bk]) report.bosses[bk].killedT ??= +s.elapsedSec.toFixed(1);
    report.kills = report.kills || {};
    report.kills[e.type] = (report.kills[e.type] || 0) + 1;
  });

  // вибір картки — scripts/bot/policy.js pickCard (meta: урон > швидкість атаки > сповільнення)
  setInterval(() => {
    const lu = g.scene.getScene('LevelUp');
    if (!lu.sys.isActive()) return;
    const cards = lu.sys.settings.data.cards;
    const pick = pickCard(cards, picks, botRand, s.progression.arsenal?.pending ?? null, s.progression.picks); // трофеї павучихи — перший
    const rects = lu.children.list.filter((o) => o.type === 'Rectangle' && o.input && o.width < g.scale.width);
    const idx = cards.indexOf(pick);
    if (rects[idx]) {
      report.picks.push(pick);
      rects[idx].emit('pointerdown');
    }
  }, 400);
}

