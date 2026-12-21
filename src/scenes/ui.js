// Спільні дрібниці інтерфейсу меню-сцен (текст і кнопки). Без логіки гри.
import { L } from '../i18n/index.js';

export const textStyle = (size, color = '#ffffff') => ({ fontFamily: 'sans-serif', fontSize: `${size}px`, color, align: 'center' });

/** Текстова кнопка з підкладкою. onTap викликається на pointerdown. */
export function button(scene, x, y, label, onTap, color = '#cfe8cf', size = 36) {
  const b = scene.add
    .text(x, y, label, { ...textStyle(size, color), backgroundColor: '#00000066', padding: { x: 24, y: 12 } })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true });
  // фідбек-10: баг «Лідери → Назад відкриває Що нового». Phaser ловить дотик і поза полотном (по HTML-шару), і
  // б'є ним по об'єктах під тим самим місцем — кнопка «Що нового» лежить рівно під «← Назад» шару «Лідери».
  b.on('pointerdown', (pointer, ...rest) => {
    if (fromCanvas(scene, pointer)) onTap(pointer, ...rest);
  });
  return b;
}

/** Чи натиск почався на полотні гри, а не на HTML-шарі поверх нього (довідник, «Лідери», «Що нового»). */
export function fromCanvas(scene, pointer) {
  return !pointer?.downElement || pointer.downElement === scene.game.canvas;
}

/** Кнопка «Назад» знизу екрана — у меню (або в сцену to, напр. 'Settings'). */
export function backButton(scene, to = 'Menu') {
  const { width, height } = scene.scale;
  return button(scene, width / 2, height * 0.92, L('← Назад', '← Back'), () => scene.scene.start(to));
}

/** Перебудувати сцену при зміні розміру екрана. */
export function rebuildOnResize(scene, Phaser) {
  const onResize = () => scene.scene.restart(scene.sys.settings.data);
  scene.scale.once(Phaser.Scale.Events.RESIZE, onResize);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.scale.off(Phaser.Scale.Events.RESIZE, onResize));
}

/**
 * Патч 2026-12-21: кнопка-іконка лаконічного меню (спрайт key, кадр 'icon'). onTap — на pointerdown, лише з полотна
 * (див. button). Натиск — коротке «присідання» іконки.
 */
export function iconButton(scene, x, y, key, onTap, scale = 2) {
  const img = scene.add.image(x, y, key, 0).setScale(scale).setInteractive({ useHandCursor: true });
  img.on('pointerdown', (pointer, ...rest) => {
    if (!fromCanvas(scene, pointer)) return;
    scene.tweens.add({ targets: img, scale: scale * 0.88, duration: 70, yoyo: true });
    onTap(pointer, ...rest);
  });
  return img;
}

/** Патч 2026-12-21: кружечок-лічильник у правому верхньому куті об'єкта target (напр. «2» на медалі досягнень). */
export function badge(scene, target, text, color = 0xffd84a) {
  const x = target.x + target.displayWidth * 0.38;
  const y = target.y - target.displayHeight * 0.38;
  const r = text ? 20 : 11;
  const dot = scene.add.circle(x, y, r, color).setStrokeStyle(3, 0x0b1610);
  const label = text ? scene.add.text(x, y, text, { fontFamily: 'sans-serif', fontSize: '26px', color: '#0b1610', fontStyle: 'bold' }).setOrigin(0.5) : null;
  return { dot, label };
}
