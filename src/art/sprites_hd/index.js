// HD-версії спрайтів (апскейл ×2, docs/art-upscale/PLAN.md): сітка cell 2 замість 4 у тому самому полотні.
// Правила (тест tests/artHd.test.js): той самий key, w, h, ті самі назви й порядок кадрів і ті самі анімації,
// що в sprites/<key>.js. Старий файл не видаляємо, поки користувач не погодить перехід.
// Новий HD-спрайт: файл <key>.js у цій папці + рядок тут. Перевірка в грі — меню «Графіка: HD» або ?hd=1.

import slime from './slime.js';
import wall from './wall.js';
import spike from './spike.js';
import bat from './bat.js';
import plant from './plant.js';
import lion from './lion.js';
import heart from './heart.js';
import heartArmor from './heartArmor.js';
import projectile from './projectile.js';

export const HD_SPRITES = [slime, wall, spike, bat, plant, lion, heart, heartArmor, projectile];
