import * as Phaser from 'phaser';
import { browserStorage } from '../systems/HighScore.js';
import { loadMeta, saveMeta, skinSprite, wornSprites } from '../systems/Meta.js';
import { ACC_GROUPS, applyShop, itemState, shopAction, shopItems } from '../systems/Shop.js';
import { accessoryOffset } from '../systems/Accessories.js';
import { sfx } from '../systems/Audio.js';
import { AD_MODE, REWARD_STEPS } from '../config/ads.js';
import { grantReward } from '../systems/Ads.js';
import { showRewarded } from '../ads/AdService.js';
import { animKey } from '../art/sprites/index.js';
import AccessoryView from '../game/AccessoryView.js';
import { rebuildOnResize } from './ui.js';
import { FOOTER_H, HEADER_H, UI, bold, card, footerBack, header, pill, screenBackground, segments, tapZone } from './widgets.js';
import ScrollArea from './ScrollArea.js';
import { L, tn } from '../i18n/index.js';

// Верстка, px гри. Патч 2026-12-26: вітрина під смугастим навісом, вкладки-сегменти, підкатегорії аксесуарів, сітка з прокруткою.
const PAD = 28;
const STAGE_H = 292;
const AWNING_H = 44;
const TABS_H = 68;
const GROUPS_H = 100;
const GAP = 14;
const COLS = 3;
const CELL_H = 196;
const PREVIEW_SCALE = 3.4;

const GROUP_LABELS = {
  all: () => L('Усі', 'All'),
  hats: () => L('Капелюхи', 'Hats'),
  glasses: () => L('Окуляри', 'Glasses'),
  ears: () => L('Вуха', 'Ears'),
  scarves: () => L('Шарфи', 'Scarves'),
  noses: () => L('Ніс', 'Nose'),
};

/** Магазин: скіни й аксесуари за Шаги. Тап по картці — примірка, кнопка біля слизака — купити / вдягнути / зняти. */
export default class ShopScene extends Phaser.Scene {
  constructor() {
    super('Shop');
  }

  create() {
    rebuildOnResize(this, Phaser);
    this.storage = browserStorage();
    this.adBusy = false;
    this.meta = loadMeta(this.storage);
    this.tab = 'skins';
    this.group = 'all';
    this.sel = { skins: this.meta.skin, acc: this.wornOrFirst('all') };
    this.area = new ScrollArea(this, 0, 1);
    this.draw();
  }

  /** Вдягнутий аксесуар підкатегорії, а немає — перший у ній. */
  wornOrFirst(group) {
    const items = shopItems('acc', group);
    return (items.find((a) => itemState(this.meta, 'acc', a.id) === 'worn') ?? items[0]).id;
  }

  /** Що приміряємо: вибраний скін (на вкладці скінів) або вдягнутий; вдягнуті аксесуари й поверх них вибраний (на вкладці аксесуарів). */
  tryOn() {
    const skin = this.tab === 'skins' ? shopItems('skins').find((s) => s.id === this.sel.skins).sprite : skinSprite(this.meta);
    const worn = wornSprites(this.meta);
    if (this.tab === 'acc') {
      const item = shopItems('acc').find((a) => a.id === this.sel.acc);
      worn[item.slot] = item.sprite;
    }
    return { skin, worn };
  }

  /** Перемалювати весь екран (після купівлі, вибору чи вкладки). Прокрутка лишається. */
  draw() {
    this.children.removeAll(true);
    this.accessories?.destroy();
    const { width, height } = this.scale;
    screenBackground(this);
    header(this, L('Магазин', 'Shop'), this.meta.steps);
    this.drawStage(width);
    let y = HEADER_H + STAGE_H + GAP;
    segments(this, PAD, y, width - 2 * PAD, TABS_H, [
      { id: 'skins', label: L('Скіни', 'Skins'), icon: 'slime' },
      { id: 'acc', label: L('Аксесуари', 'Accessories'), icon: 'accTopHat' },
    ], this.tab, (id) => this.setTab(id), 30);
    y += TABS_H + GAP;
    if (this.tab === 'acc') {
      this.drawGroups(width, y);
      y += GROUPS_H + GAP;
    }
    const cx = width / 2;
    if (AD_MODE === 'off') footerBack(this);
    else {
      const w = (Math.min(width, 900) - 2 * PAD - GAP) / 2;
      footerBack(this, { cx: cx - (w + GAP) / 2, w });
      pill(this, cx + (w + GAP) / 2, height - FOOTER_H / 2 - 6, w, 74, L(`Реклама +${REWARD_STEPS}`, `Ad +${REWARD_STEPS}`), () => this.watchAd(), { kind: 'gold', size: 28, icon: 'iconCoin' });
    }
    this.area.resize(y, height - FOOTER_H);
    this.area.begin();
    const contentH = this.drawGrid(width);
    this.area.end(contentH);
    this.area.commit();
  }

  /** Вітрина: навіс, полиця зі слизаком у примірці, праворуч назва, стан і кнопка. */
  drawStage(width) {
    const x = PAD;
    const y = HEADER_H;
    const w = width - 2 * PAD;
    card(this, x, y, w, STAGE_H, { fill: 0x1a3325, line: 0x3b7a4d, lineW: 3, r: 26 });
    const g = this.add.graphics();
    const sx = x + w * 0.27; // центр полиці
    const floor = y + STAGE_H - 44;
    // промінь світла, подіум
    g.fillStyle(0xfff3b0, 0.07).fillTriangle(sx, y, sx - 150, floor, sx + 150, floor);
    g.fillStyle(0x0b1610, 0.45).fillEllipse(sx, floor + 8, 230, 40);
    g.fillStyle(0x8a5a2c, 1).fillRoundedRect(sx - 104, floor, 208, 20, 8);
    g.fillStyle(0xb9803f, 1).fillRoundedRect(sx - 104, floor, 208, 8, 4);
    // смугастий навіс із хвилястим краєм
    const n = Math.max(8, Math.round(w / 66));
    const sw = (w + 16) / n;
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? 0xf4f0dc : 0x3ccf6a;
      const ax = x - 8 + i * sw;
      g.fillStyle(0x000000, 0.25).fillCircle(ax + sw / 2, y + AWNING_H - 8, sw / 2);
      g.fillStyle(c, 1).fillRect(ax, y - 12, sw, AWNING_H - 2).fillCircle(ax + sw / 2, y + AWNING_H - 14, sw / 2);
    }
    g.fillStyle(0x0b1610, 0.18).fillRect(x - 8, y - 12, w + 16, 7);

    const { skin, worn } = this.tryOn();
    const slime = this.add.sprite(sx, floor - 24 * PREVIEW_SCALE, skin).setScale(PREVIEW_SCALE);
    slime.play(animKey(skin, 'idle'));
    this.accessories = new AccessoryView(this, slime, worn);

    const item = shopItems(this.tab).find((i) => i.id === this.sel[this.tab]);
    const action = shopAction(this.meta, this.tab, item.id);
    const rx = x + w * 0.76;
    const rw = w * 0.42;
    const name = this.add.text(rx, y + 112, tn(item.name), { ...bold(32), wordWrap: { width: rw } }).setOrigin(0.5);
    if (name.height > 84) name.setScale(84 / name.height);
    const short = item.price - this.meta.steps;
    const status = {
      buy: L('Можна купити', 'You can buy it'),
      poor: L(`Бракує ${short}`, `${short} short`),
      wear: L('Куплено', 'Owned'),
      off: L('Вдягнено', 'Worn'),
      worn: L('Вдягнено', 'Worn'),
    }[action];
    this.add.text(rx, y + 172, status, bold(24, { poor: '#ff9a8a', off: UI.lime, worn: UI.lime }[action] ?? UI.dim)).setOrigin(0.5);
    const buying = action === 'buy' || action === 'poor';
    const label = buying ? String(item.price) : { wear: L('Вдягнути', 'Wear'), off: L('Зняти', 'Take off'), worn: L('✓ Твій вибір', '✓ Your pick') }[action];
    const kind = { buy: 'gold', poor: 'off', wear: 'green', off: 'dark', worn: 'off' }[action];
    pill(this, rx, y + 232, Math.min(rw, 280), 72, label, () => this.act(item.id), { kind, size: 32, icon: buying ? 'iconCoin' : null });
  }

  /** Підкатегорії аксесуарів: іконка й підпис; крапка — у підкатегорії щось вдягнено. */
  drawGroups(width, y) {
    const gap = 8;
    const w = (width - 2 * PAD - gap * (ACC_GROUPS.length - 1)) / ACC_GROUPS.length;
    ACC_GROUPS.forEach((grp, i) => {
      const x = PAD + i * (w + gap);
      const on = grp.id === this.group;
      card(this, x, y, w, GROUPS_H, { fill: on ? 0x2a5a38 : UI.card, line: on ? UI.lineLit : UI.line, lineW: on ? 3 : 2, r: 18 });
      const icon = this.add.image(x + w / 2, y + 38, grp.icon, 0);
      icon.setScale(Math.min(2.4, 52 / icon.height, (w - 14) / icon.width)).setAlpha(on ? 1 : 0.8);
      const t = this.add.text(x + w / 2, y + GROUPS_H - 20, GROUP_LABELS[grp.id](), bold(20, on ? UI.text : UI.dim)).setOrigin(0.5);
      if (t.width > w - 8) t.setScale((w - 8) / t.width);
      if (grp.id !== 'all' && grp.slots.some((s) => this.meta.acc[s])) this.add.circle(x + w - 16, y + 16, 6, UI.lineLit);
      tapZone(this, x, y, w, GROUPS_H, () => this.setGroup(grp.id));
    });
  }

  drawGrid(width) {
    const items = shopItems(this.tab, this.group);
    const cols = Math.max(COLS, Math.floor((width - 2 * PAD) / 260)); // планшет — більше стовпців
    const w = (width - 2 * PAD - (cols - 1) * GAP) / cols;
    items.forEach((item, i) => this.drawCard(item, PAD + (i % cols) * (w + GAP), 4 + Math.floor(i / cols) * (CELL_H + GAP), w, CELL_H));
    return Math.ceil(items.length / cols) * (CELL_H + GAP) + 8;
  }

  drawCard(item, x, y, w, h) {
    const state = itemState(this.meta, this.tab, item.id);
    const selected = this.sel[this.tab] === item.id;
    const worn = state === 'worn';
    card(this, x, y, w, h, { fill: worn ? UI.cardLit : UI.card, line: selected ? UI.gold : worn ? UI.lineLit : UI.line, lineW: selected ? 4 : 2 });
    const cx = x + w / 2;
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.05).fillCircle(cx, y + 68, 56); // підсвітка за товаром
    g.fillStyle(0x000000, 0.3).fillEllipse(cx, y + 110, 84, 14);
    if (this.tab === 'acc') {
      // аксесуар показуємо на маленькому слизаку вдягнутого скіна; дрібніше за скін, бо капелюх вищий за голову
      const skin = skinSprite(this.meta);
      const scale = 1.45;
      const slimeY = y + 76;
      const o = accessoryOffset(skin, 0, false, item.slot, item.sprite);
      this.add.image(cx, slimeY, skin, 0).setScale(scale).setAlpha(0.85);
      this.add.image(cx + o.dx * scale, slimeY + o.dy * scale, item.sprite, 0).setScale(scale);
    } else {
      this.add.image(cx, y + 66, item.sprite, 0).setScale(1.8);
    }
    const name = this.add.text(cx, y + 136, tn(item.name), bold(21, UI.text)).setOrigin(0.5);
    if (name.width > w - 16) name.setScale((w - 16) / name.width);
    const foot = y + h - 26;
    if (state === 'locked') {
      const can = this.meta.steps >= item.price;
      const price = this.add.text(cx + 14, foot, String(item.price), bold(25, can ? UI.goldText : '#9a9a80')).setOrigin(0.5);
      this.add.image(price.x - price.width / 2 - 20, foot, 'iconCoin', 0).setScale(0.6).setAlpha(can ? 1 : 0.55);
    } else this.add.text(cx, foot, worn ? L('✓ Вдягнено', '✓ Worn') : L('Куплено', 'Owned'), bold(21, worn ? UI.lime : UI.dim)).setOrigin(0.5);
    this.area.tap(this.add.zone(cx, y + h / 2, w, h), () => this.select(item.id));
  }

  select(id) {
    if (this.sel[this.tab] === id) return;
    this.sel[this.tab] = id;
    sfx('jump');
    this.draw();
  }

  setTab(tab) {
    if (this.tab === tab) return;
    this.tab = tab;
    this.area.scroll = 0;
    sfx('jump');
    this.draw();
  }

  setGroup(group) {
    if (this.group === group) return;
    this.group = group;
    this.area.scroll = 0;
    // вибране лишається, якщо воно є в новій підкатегорії
    if (!shopItems('acc', group).some((a) => a.id === this.sel.acc)) this.sel.acc = this.wornOrFirst(group);
    sfx('jump');
    this.draw();
  }

  act(id) {
    const action = shopAction(this.meta, this.tab, id);
    if (action === 'worn') return;
    const r = applyShop(this.meta, this.tab, id);
    if (!r.ok) {
      sfx('hurt'); // не вистачає Шагів
      return;
    }
    sfx(action === 'buy' ? 'levelUp' : 'gift');
    this.update_(r.meta);
  }

  /** Кнопка «Реклама: +50 Шагів» (фідбек-7). Без ліміту частоти. */
  watchAd() {
    if (this.adBusy) return; // під час ролика повторний тап ігноруємо
    this.adBusy = true;
    this.area.cam.setVisible(false); // ролик — поверх усього екрана, а сітку малює своя камера
    showRewarded(this).then((ok) => {
      this.adBusy = false;
      if (this.sys.isActive()) this.area.cam.setVisible(true);
      // перебудова екрана посеред ролика дає false — нагороди немає; активна сцена й ok — нараховуємо раз
      if (ok && this.sys.isActive()) {
        sfx('levelUp');
        this.update_(grantReward(this.meta));
      }
    });
  }

  update_(meta) {
    this.meta = meta;
    saveMeta(this.storage, meta);
    this.draw();
  }
}
