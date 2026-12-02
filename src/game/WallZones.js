import { BALANCE } from '../config/balance.js';
import { zoneHits, zonePhase, zoneTop } from '../systems/WallZone.js';

// Вигляд зон за видом (kind): колір смуги. Шкода чи слиз — onHit боса.
const LOOK = {
  hot: { color: 0xff6a20, warn: 0xffb060 }, // гарячий слід Вулканічного ведмедя
  slime: { color: 0xf080c0, warn: 0xf0a8d8 }, // слиз Колі
  steam: { color: 0xf4f4f4, warn: 0xffd080 }, // гейзер Казана
  tears: { color: 0x7fc8ff, warn: 0xb8e0ff }, // сльози Плаксія
  ice: { color: 0xcfefff, warn: 0xcfefff }, // лише попередження бурульок білого ведмедя (ms 0)
};

/**
 * Фідбек-14 етап 4б: смуги небезпеки вздовж стін (логіка — systems/WallZone.js). Їх тримає бос і кличе update(now)
 * щокадру; зона спершу warnMs блимає блідо (не діє), далі діє ms, і поки гравець на ній — onHit(zone).
 * Смуги прив'язані до екрана, не до світу: слизак завжди на тій самій висоті, тож світ, що їде, нічого не змінює.
 */
export default class WallZones {
  constructor(scene, onHit) {
    this.scene = scene;
    this.onHit = onHit;
    this.list = [];
    this.g = scene.add.graphics().setDepth(-0.5); // над стінами (-1), під слизаком (0)
  }

  /** zone: { side, yFrom, yTo, warnMs, ms, kind, widthPx?, rise? } — bornAt ставиться зараз. */
  add(zone) {
    this.list.push({ widthPx: 46, ...zone, bornAt: this.scene.nowMs });
  }

  update(nowMs) {
    const scene = this.scene;
    const p = scene.player;
    this.list = this.list.filter((z) => zonePhase(z, nowMs) !== 'done');
    const me = { side: p.side, y: p.y, jumping: p.isJumping };
    if (!scene.dead && !scene.paused) for (const z of this.list) if (zoneHits(z, nowMs, me)) this.onHit(z);
    this.draw(nowMs);
  }

  draw(nowMs) {
    const g = this.g;
    g.clear();
    const { width } = this.scene.scale;
    const pulse = 0.5 + 0.5 * Math.abs(Math.sin(nowMs / 70));
    for (const z of this.list) {
      const look = LOOK[z.kind] ?? LOOK.hot;
      const x = z.side === 'left' ? BALANCE.wallWidth - 8 : width - BALANCE.wallWidth - z.widthPx + 8;
      if (zonePhase(z, nowMs) === 'warn') {
        const k = (nowMs - z.bornAt) / z.warnMs;
        g.fillStyle(look.warn, 0.1 + 0.25 * k * pulse).fillRect(x, z.yFrom, z.widthPx, z.yTo - z.yFrom);
        g.lineStyle(3, look.warn, 0.4 + 0.5 * pulse).strokeRect(x, z.yFrom, z.widthPx, z.yTo - z.yFrom);
        continue;
      }
      const top = zoneTop(z, nowMs);
      g.fillStyle(look.color, 0.55 + 0.2 * pulse).fillRect(x, top, z.widthPx, z.yTo - top);
      // «крапельки» вздовж смуги — видно, що вона жива, а не намальована
      for (let i = 0; i < 4; i++) {
        const y = top + ((nowMs / 4 + i * 71) % Math.max(z.yTo - top, 1));
        g.fillStyle(0xffffff, 0.5 * pulse).fillRect(x + 6 + ((i * 13) % (z.widthPx - 12)), y, 5, 5);
      }
    }
  }

  clear() {
    this.list = [];
    this.g.clear();
  }

  destroy() {
    this.g.destroy();
    this.list = [];
  }
}
