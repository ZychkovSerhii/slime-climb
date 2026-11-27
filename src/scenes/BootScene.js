import * as Phaser from 'phaser';
import { buildArt, preloadArt } from '../art/textures.js';
import { setArtHd, wantHd } from '../art/artMode.js';

/** Готує арт (src/art): PNG-заміни, текстури спрайтів і фонів, анімації. Далі — меню. */
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    preloadArt(this);
  }

  create() {
    // апскейл графіки: HD-спрайти, якщо гравець увімкнув у меню (або ?hd=1)
    setArtHd(wantHd(window.location.search));
    buildArt(this);
    this.scene.start('Menu');
  }
}
