// Патч 2026-12-21, етап Г: окуляри поверх спрайта (слизак у грі, у меню, у магазині).
// Іде за ціллю щокадру після оновлення сцени ('postupdate'): позиція, дзеркало, кадр (стрибок — свій зсув),
// видимість і прозорість (невидимість слизака ховає й окуляри). Де очі — systems/Accessories.js.
import { accessoryOffset } from '../systems/Accessories.js';

export default class AccessoryView {
  /** target — спрайт зі скіном; key — ключ спрайта окулярів або null (без окулярів); scale — масштаб цілі. */
  constructor(scene, target, key, scale = 1) {
    this.scene = scene;
    this.target = target;
    this.scale = scale;
    this.image = null;
    this.setKey(key);
    this.onPost = () => this.sync();
    scene.events.on('postupdate', this.onPost);
    scene.events.once('shutdown', () => this.destroy());
  }

  setKey(key) {
    this.image?.destroy();
    this.image = key ? this.scene.add.image(0, 0, key, 0).setScale(this.scale) : null;
    this.sync();
  }

  /** Ключ текстури цілі без префікса HD тощо — так само, як у таблиці очей. */
  skinKey() {
    return this.target.texture?.key;
  }

  sync() {
    const t = this.target;
    const img = this.image;
    if (!img || !t?.active) {
      img?.setVisible(false);
      return;
    }
    const { dx, dy } = accessoryOffset(this.skinKey(), t.frame?.name, t.flipX);
    img
      .setPosition(t.x + dx * t.scaleX, t.y + dy * t.scaleY)
      .setFlipX(t.flipX)
      .setDepth(t.depth + 0.5)
      .setVisible(t.visible)
      .setAlpha(t.alpha)
      .setScale(t.scaleX, t.scaleY);
  }

  destroy() {
    this.scene?.events.off('postupdate', this.onPost);
    this.image?.destroy();
    this.image = null;
  }
}
