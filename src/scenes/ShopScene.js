import * as Phaser from 'phaser';
import { browserStorage } from '../systems/HighScore.js';
import { loadMeta, saveMeta, skinSprite, wornSprites } from '../systems/Meta.js';
import { applyShop, itemState, shopAction, shopItems } from '../systems/Shop.js';
import { accessoryOffset } from '../systems/Accessories.js';
import { sfx } from '../systems/Audio.js';
import { AD_MODE, REWARD_STEPS } from '../config/ads.js';
import { grantReward } from '../systems/Ads.js';
import { showRewarded } from '../ads/AdService.js';
import { animKey } from '../art/sprites/index.js';
import AccessoryView from '../game/AccessoryView.js';
import { backButton, button, fromCanvas, rebuildOnResize, textStyle } from './ui.js';
import { L, tn } from '../i18n/index.js';

// Верстка (частки висоти екрана) — не баланс. Патч 2026-12-21, етап Г: примірочна вгорі, вкладки, сітка карток.
const Y = { title: 0.05, gold: 0.1, preview: 0.215, name: 0.3, action: 0.35, tabs: 0.415, gridTop: 0.455, gridBottom: 0.83, ad: 0.87 };
const COLS = 3;
const PREVIEW_SCALE = 3;

/** Магазин: скіни й аксесуари за Кроки. Тап по картці — примірка, кнопка під слизаком — купити / вдягнути / зняти. */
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
    this.sel = { skins: this.meta.skin, acc: Object.values(this.meta.acc)[0] ?? shopItems('acc')[0].id };
    this.draw();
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

  /** Перемалювати весь екран (після купівлі, вибору чи вкладки). */
  draw() {
    this.children.removeAll(true);
    this.accessories?.destroy();
    const { width, height } = this.scale;
    const cx = width / 2;
    this.add.text(cx, height * Y.title, L('Магазин', 'Shop'), textStyle(60, '#9cff57')).setOrigin(0.5);
    this.add.image(cx - 70, height * Y.gold, 'iconCoin', 0).setScale(0.9);
    this.add.text(cx - 38, height * Y.gold, String(this.meta.steps), { ...textStyle(40, '#ffd84a'), align: 'left' }).setOrigin(0, 0.5);
    this.drawPreview(cx, height);
    this.drawTabs(cx, height);
    this.drawGrid(width, height);
    if (AD_MODE !== 'off') button(this, cx, height * Y.ad, L(`Реклама: +${REWARD_STEPS} Кроків`, `Ad: +${REWARD_STEPS} gold`), () => this.watchAd(), '#ffd84a', 28);
    backButton(this);
  }

  drawPreview(cx, height) {
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(cx - 170, height * (Y.preview - 0.085), 340, height * 0.17, 24);
    const { skin, worn } = this.tryOn();
    const slime = this.add.sprite(cx, height * Y.preview, skin).setScale(PREVIEW_SCALE);
    slime.play(animKey(skin, 'idle'));
    this.accessories = new AccessoryView(this, slime, worn);
    const item = shopItems(this.tab).find((i) => i.id === this.sel[this.tab]);
    this.add.text(cx, height * Y.name, tn(item.name), textStyle(34)).setOrigin(0.5);
    const action = shopAction(this.meta, this.tab, item.id);
    const label = {
      buy: L(`Купити · ${item.price}`, `Buy · ${item.price}`),
      poor: L(`Купити · ${item.price}`, `Buy · ${item.price}`),
      wear: L('Вдягнути', 'Wear'),
      off: L('Зняти', 'Take off'),
      worn: L('✓ Вдягнено', '✓ Worn'),
    }[action];
    const color = { buy: '#ffd84a', poor: '#6a6a6a', wear: '#cfe8cf', off: '#cfe8cf', worn: '#9cff57' }[action];
    button(this, cx, height * Y.action, label, () => this.act(item.id), color, 32);
  }

  drawTabs(cx, height) {
    const tabs = [['skins', L('Скіни', 'Skins')], ['acc', L('Аксесуари', 'Accessories')]];
    tabs.forEach(([id, label], i) => {
      const on = this.tab === id;
      const b = button(this, cx + (i - 0.5) * 250, height * Y.tabs, label, () => this.setTab(id), on ? '#9cff57' : '#8a9a8a', 32);
      if (on) b.setBackgroundColor('#2a4a2acc');
    });
  }

  drawGrid(width, height) {
    const items = shopItems(this.tab);
    const margin = 30;
    const gap = 14;
    const cellW = (width - 2 * margin - (COLS - 1) * gap) / COLS;
    const rows = Math.ceil(items.length / COLS);
    const top = height * Y.gridTop;
    const cellH = Math.min(150, (height * (Y.gridBottom - Y.gridTop) - (rows - 1) * gap) / rows);
    items.forEach((item, i) => {
      const x = margin + (i % COLS) * (cellW + gap) + cellW / 2;
      const y = top + Math.floor(i / COLS) * (cellH + gap) + cellH / 2;
      this.drawCard(item, x, y, cellW, cellH);
    });
  }

  drawCard(item, x, y, w, h) {
    const state = itemState(this.meta, this.tab, item.id);
    const selected = this.sel[this.tab] === item.id;
    const g = this.add.graphics();
    g.fillStyle(state === 'worn' ? 0x2a4a2a : 0x000000, state === 'worn' ? 0.8 : 0.4).fillRoundedRect(x - w / 2, y - h / 2, w, h, 16);
    if (selected) g.lineStyle(4, 0xffd84a, 1).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 16);
    const iconScale = Math.min(1.8, (h - 40) / 48);
    const iconY = y - 14;
    if (this.tab === 'acc') {
      // аксесуар показуємо на маленькому слизаку вдягнутого скіна; дрібніше за скін, бо капелюх вищий за голову
      const skin = skinSprite(this.meta);
      const scale = iconScale * 0.8;
      const slimeY = iconY + (item.slot === 'scarf' ? -8 : 6); // кінець шарфа звисає — не на ціну
      this.add.image(x, slimeY, skin, 0).setScale(scale).setAlpha(0.85);
      const o = accessoryOffset(skin, 0, false, item.slot, item.sprite);
      this.add.image(x + o.dx * scale, slimeY + o.dy * scale, item.sprite, 0).setScale(scale);
    } else {
      this.add.image(x, iconY, item.sprite, 0).setScale(iconScale).setAlpha(state === 'locked' ? 0.75 : 1);
    }
    const foot = y + h / 2 - 20;
    if (state === 'locked') this.add.text(x, foot, `${item.price}`, textStyle(24, this.meta.steps >= item.price ? '#ffd84a' : '#8a8a6a')).setOrigin(0.5);
    else this.add.text(x, foot, state === 'worn' ? '✓' : L('куплено', 'owned'), textStyle(22, state === 'worn' ? '#9cff57' : '#bdbdbd')).setOrigin(0.5);
    const hit = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', (pointer) => {
      if (fromCanvas(this, pointer)) this.select(item.id);
    });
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
    sfx('jump');
    this.draw();
  }

  act(id) {
    const action = shopAction(this.meta, this.tab, id);
    if (action === 'worn') return;
    const r = applyShop(this.meta, this.tab, id);
    if (!r.ok) {
      sfx('hurt'); // не вистачає Кроків
      return;
    }
    sfx(action === 'buy' ? 'levelUp' : 'gift');
    this.update_(r.meta);
  }

  /** Кнопка «Реклама: +50 Кроків» (фідбек-7). Без ліміту частоти. */
  watchAd() {
    if (this.adBusy) return; // під час ролика повторний тап ігноруємо
    this.adBusy = true;
    showRewarded(this).then((ok) => {
      this.adBusy = false;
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
