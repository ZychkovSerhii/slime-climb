// Аксесуари поверх спрайта (слизак у грі, у меню, у магазині): окуляри з патча 2026-12-21, ніс, шарф і капелюх — 2026-12-25.
// Ідуть за ціллю щокадру після оновлення сцени ('postupdate'): позиція, дзеркало, кадр (стрибок — свій зсув),
// видимість і прозорість (невидимість слизака ховає й аксесуари). Де вони сидять — systems/Accessories.js.
import { ACC_SLOTS, accessoryOffset } from '../systems/Accessories.js';

export default class AccessoryView {
  /** target — спрайт зі скіном; worn — { слот: ключ спрайта } (порожньо — без аксесуарів). */
  constructor(scene, target, worn = {}) {
    this.scene = scene;
    this.target = target;
    this.images = [];
    this.setWorn(worn);
    this.onPost = () => this.sync();
    scene.events.on('postupdate', this.onPost);
    scene.events.once('shutdown', () => this.destroy());
  }

  setWorn(worn) {
    this.clear();
    // порядок слотів = порядок шарів: капелюх поверх окулярів
    this.images = ACC_SLOTS.filter((slot) => worn[slot]).map((slot) => ({ slot, img: this.scene.add.image(0, 0, worn[slot], 0) }));
    this.sync();
  }

  sync() {
    const t = this.target;
    this.images.forEach(({ slot, img }, i) => {
      if (!t?.active) {
        img.setVisible(false);
        return;
      }
      const { dx, dy, sx } = accessoryOffset(t.texture?.key, t.frame?.name, t.flipX, slot, img.texture.key);
      img
        .setPosition(t.x + dx * t.scaleX, t.y + dy * t.scaleY)
        .setFlipX(t.flipX)
        .setDepth(t.depth + 0.5 + i * 0.01)
        .setVisible(t.visible)
        .setAlpha(t.alpha)
        .setScale(t.scaleX * sx, t.scaleY);
    });
  }

  clear() {
    for (const { img } of this.images) img.destroy();
    this.images = [];
  }

  destroy() {
    this.scene?.events.off('postupdate', this.onPost);
    this.clear();
  }
}
