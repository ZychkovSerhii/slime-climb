import { clampScroll, isDrag } from '../systems/ScrollList.js';
import { fromCanvas } from './ui.js';

const WHEEL_STEP = 0.6;
const BAR_W = 6;

/**
 * Прокрутна ділянка екрана top…bottom (патч 2026-12-26, з AchievementsScene): список малює окрема камера, вона ж його обрізає.
 * Порядок: begin() → малювати список від y = 0 → end(висота) → малювати решту екрана → commit().
 * Натиск на список — tap(зона, fn): спрацьовує на відпусканні й лише якщо палець не протягував.
 */
export default class ScrollArea {
  constructor(scene, top, bottom) {
    this.scene = scene;
    this.scroll = 0;
    this.contentH = 0;
    this.drag = null;
    this.list = [];
    this.cam = scene.cameras.add(0, top, scene.scale.width, bottom - top);
    this.resize(top, bottom);
    const { input } = scene;
    input.on('pointerdown', (p) => {
      if (this.inView(p.y) && fromCanvas(scene, p)) this.drag = { downY: p.y, start: this.scroll, moved: false };
    });
    input.on('pointermove', (p) => {
      if (!this.drag || !p.isDown) return;
      if (isDrag(this.drag.downY, p.y)) this.drag.moved = true;
      if (this.drag.moved) this.set(this.drag.start + this.drag.downY - p.y);
    });
    // обнуляємо після зон списку (вони теж слухають pointerup), тому — на наступному кроці
    input.on('pointerup', () => scene.time.delayedCall(0, () => (this.drag = null)));
    input.on('wheel', (_p, _o, _dx, dy) => this.set(this.scroll + dy * WHEEL_STEP));
  }

  resize(top, bottom) {
    Object.assign(this, { top, bottom, h: bottom - top });
    this.cam.setViewport(0, top, this.scene.scale.width, this.h);
  }

  inView(y) {
    return y >= this.top && y <= this.bottom;
  }

  begin() {
    this.before = new Set(this.scene.children.list);
  }

  end(contentH) {
    this.contentH = contentH;
    this.list = this.scene.children.list.filter((o) => !this.before.has(o));
    this.bar = this.scene.add.graphics();
  }

  /** Розвести об'єкти по камерах: список — лише своїй, решта екрана — головній. */
  commit() {
    const own = new Set(this.list);
    this.scene.cameras.main.ignore(this.list);
    this.cam.ignore(this.scene.children.list.filter((o) => !own.has(o)));
    this.set(this.scroll);
  }

  tap(zone, fn) {
    zone.setInteractive({ useHandCursor: true }).on('pointerup', (p) => {
      if (!this.drag || this.drag.moved || !this.inView(p.y)) return;
      fn();
    });
  }

  set(v) {
    this.scroll = clampScroll(v, this.contentH, this.h);
    this.cam.scrollY = this.scroll;
    const max = this.contentH - this.h;
    this.bar?.clear();
    if (max <= 0) return;
    const len = Math.max(50, (this.h * this.h) / this.contentH);
    this.bar?.fillStyle(0x9cff57, 0.45).fillRoundedRect(this.scene.scale.width - BAR_W - 6, this.top + (this.scroll / max) * (this.h - len), BAR_W, len, BAR_W / 2);
  }
}
