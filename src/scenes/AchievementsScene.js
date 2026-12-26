import * as Phaser from 'phaser';
import { browserStorage } from '../systems/HighScore.js';
import { achievementList, claimAchievement, loadMeta, saveMeta } from '../systems/Meta.js';
import { sfx } from '../systems/Audio.js';
import { rebuildOnResize } from './ui.js';
import { FOOTER_H, HEADER_H, UI, bold, card, footerBack, header, pill, screenBackground } from './widgets.js';
import ScrollArea from './ScrollArea.js';
import { cachedShares, fetchShares, shareLine } from '../systems/AchievementStats.js';
import { LEADERBOARD_URL, REQUEST_TIMEOUT_MS } from '../config/leaderboard.js';
import { L, tn } from '../i18n/index.js';

const PAD = 28;
const SUMMARY_H = 92;
const ROW_H = 156;
const GAP = 14;
const TEXT_X = 132; // від краю картки: праворуч від медалі
const CLAIM_W = 168;

/**
 * Досягнення: неотримані — «???» без опису; отримані — назва, підпис, пігулка «+N» забирає нагороду.
 * Патч 2026-12-26: підсумок зі смугою, картки з медалями, спершу — ті, де чекає нагорода.
 * Над кожним — який відсоток гравців його отримав (systems/AchievementStats.js); немає даних — рядка немає.
 * Прокрутка — ScrollArea.
 */
export default class AchievementsScene extends Phaser.Scene {
  constructor() {
    super('Achievements');
  }

  create() {
    rebuildOnResize(this, Phaser);
    this.storage = browserStorage();
    this.meta = loadMeta(this.storage);
    this.area = new ScrollArea(this, HEADER_H + SUMMARY_H + GAP, this.scale.height - FOOTER_H);
    this.shares = cachedShares(this.storage);
    this.draw();
    fetchShares(this.storage, { url: LEADERBOARD_URL, timeoutMs: REQUEST_TIMEOUT_MS }).then((pct) => {
      if (!pct || !this.sys.isActive() || JSON.stringify(pct) === JSON.stringify(this.shares)) return;
      this.shares = pct;
      this.draw();
    });
  }

  draw() {
    this.children.removeAll(true);
    const { width } = this.scale;
    const all = achievementList(this.meta);
    // чекають нагороди → забрані → ще не отримані; у межах групи порядок сталий
    const rank = (a) => (a.hidden ? 2 : a.claimed ? 1 : 0);
    const rows = [...all].sort((a, b) => rank(a) - rank(b));

    screenBackground(this);
    header(this, L('Досягнення', 'Achievements'), this.meta.steps);
    this.drawSummary(width, all);
    footerBack(this);
    this.area.begin();
    rows.forEach((a, i) => this.drawRow(a, 4 + i * (ROW_H + GAP), width));
    this.area.end(rows.length * (ROW_H + GAP) + 8);
    this.area.commit();
  }

  drawSummary(width, all) {
    const got = all.filter((a) => !a.hidden).length;
    const y = HEADER_H;
    const w = width - 2 * PAD;
    card(this, PAD, y, w, SUMMARY_H - 8);
    this.add.text(PAD + 24, y + 28, L('Отримано', 'Unlocked'), bold(26, UI.dim)).setOrigin(0, 0.5);
    this.add.text(PAD + w - 24, y + 28, `${got} / ${all.length}`, bold(30, UI.lime)).setOrigin(1, 0.5);
    const g = this.add.graphics();
    const bw = w - 48;
    g.fillStyle(UI.ink, 1).fillRoundedRect(PAD + 24, y + 52, bw, 16, 8);
    if (got) g.fillStyle(UI.green, 1).fillRoundedRect(PAD + 24, y + 52, Math.max(16, (bw * got) / all.length), 16, 8);
  }

  drawRow(a, y, width) {
    const w = width - 2 * PAD;
    const cy = y + ROW_H / 2;
    const waiting = !a.hidden && !a.claimed;
    card(this, PAD, y, w, ROW_H, { fill: waiting ? UI.cardLit : UI.card, line: waiting ? UI.gold : UI.line, lineW: waiting ? 3 : 2, alpha: a.hidden ? 0.6 : 0.92 });
    const mx = PAD + 66;
    const g = this.add.graphics();
    g.fillStyle(a.hidden ? 0x24332a : 0x3d3512, 1).fillCircle(mx, cy, 44);
    g.lineStyle(3, a.hidden ? UI.off : UI.gold, a.hidden ? 1 : 0.8).strokeCircle(mx, cy, 44);
    const medal = this.add.image(mx, cy, 'iconMedal', 0).setScale(1.25);
    if (a.hidden) medal.setTint(0x33443a).setAlpha(0.8);

    const textW = w - TEXT_X - 24 - (a.hidden ? 0 : CLAIM_W + 12);
    const line = (txt, ty, style) => {
      const t = this.add.text(PAD + TEXT_X, ty, txt, { ...style, align: 'left', wordWrap: { width: textW } }).setOrigin(0, 0.5);
      if (t.height > 52) t.setScale(52 / t.height);
      return t;
    };
    const share = shareLine(this.shares, a.id, !a.hidden);
    const dy = share ? 14 : 0; // рядок з відсотком — угорі, решта трохи нижче
    if (share) this.add.text(PAD + TEXT_X, y + 24, share, bold(20, UI.goldText)).setOrigin(0, 0.5).setAlpha(a.hidden ? 0.7 : 1);
    if (a.hidden) line('???', cy + dy, bold(36, '#71877a'));
    else {
      line(tn(a.title), cy - 24 + dy, bold(share ? 27 : 29));
      line(tn(a.caption), cy + 24 + dy, { ...bold(22, UI.dim), fontStyle: 'italic' });
      const bx = PAD + w - 20 - CLAIM_W / 2;
      if (a.claimed) this.add.text(bx, cy, L('✓ Забрано', '✓ Claimed'), bold(24, '#7fae86')).setOrigin(0.5);
      else {
        const t = pill(this, bx, cy, CLAIM_W, 66, `+${a.reward}`, null, { kind: 'gold', size: 30, icon: 'iconCoin' });
        this.area.tap(this.add.zone(bx, cy, CLAIM_W, 80), () => this.claim(a.id));
        t.setName(`claim:${a.id}`);
      }
    }
  }

  claim(id) {
    const r = claimAchievement(this.meta, id);
    if (r.reward <= 0) return;
    sfx('levelUp');
    this.meta = r.meta;
    saveMeta(this.storage, r.meta);
    this.draw();
  }
}
