import { BALANCE } from '../config/balance.js';
import { acidBig, acidMarks, acidPoison, acidStats, inRadius, splashDamage, withAcidPoison } from '../systems/Weapons.js';
import { sfx } from '../systems/Audio.js';
import AcidBlob from '../entities/AcidBlob.js';
import AcidPuddle from '../entities/AcidPuddle.js';

const VENOM_TINT = 0x9cff3a; // як VENOM_SHOT_TINT у Combat (там не експортується)
const MAX_PUDDLES = 6;
const MERGE_PX = 30; // нова калюжа ближче за це до старої — оновлює її, а не лягає поверх

/**
 * Контент-18: Кислотний плювач. Плюнути (spit) — одна чи дві краплі в напрямку angle; влучила (burst) — бризки по живих
 * навколо й, з puddleAt, калюжа на місці влучання. Калюжі живуть тут (step кличе Combat.stepHelpers).
 * Клони «Я КОЛЯ» плюють тим самим шляхом (origin), лише src 'clones'.
 */
export default class AcidWeapon {
  constructor(scene, combat) {
    this.scene = scene;
    this.combat = combat;
    this.puddles = [];
    this.shots = 0;
  }

  /** Постріл від origin під кутом angle; damage вже з прокачкою. */
  spit(origin, angle, damage, upgrades, fx, view) {
    const scene = this.scene;
    const A = BALANCE.weaponUpgrades.acid;
    const st = acidStats(upgrades);
    fx = withAcidPoison(fx, acidPoison(upgrades)); // патч 2026-12-21: яд — лише прямим влучанням, не бризками
    const big = acidBig(upgrades, ++this.shots);
    const dmg = big ? damage * A.bigMul : damage;
    const d = (A.twinDeg * Math.PI) / 180;
    const angles = st.count === 2 ? [angle - d, angle + d] : [angle];
    for (const a of angles) {
      const blob = new AcidBlob(scene, origin.x, origin.y, {
        damage: dmg, fx, src: view ? 'acid' : 'clones',
        acid: { splashPx: st.splashPx, puddle: st.puddle, sticky: st.sticky, big, damage: dmg, shot: this.shots, mark: acidMarks(this.shots) },
      });
      if (scene.progression.relics.includes('venom')) blob.setTint(VENOM_TINT); // «Отруйна морда»: той самий зелений відтінок, що в решти пострілів
      scene.playerProjectiles.add(blob);
      blob.launch(origin.x + Math.cos(a) * 100, origin.y + Math.sin(a) * 100, BALANCE.weapons.acid.speed, BALANCE.projectileHitboxMul);
    }
    if (view) sfx('shoot');
  }

  /** Патч 2026-12-25: чи крапля б'є по мітці (мітку знято). Друга крапля того самого пострілу власну мітку не зриває. */
  takeMark(blob, hit) {
    if (hit.acidMark === null || hit.acidMark === blob.acid.shot) return false;
    hit.acidMark = null;
    return true;
  }

  /** Крапля влучила в hit: бризки по живих навколо (без самого hit) і калюжа. Снаряд знищує Combat. */
  burst(blob, hit) {
    const scene = this.scene;
    const { splashPx, puddle, sticky, damage } = blob.acid;
    if (blob.acid.mark && hit.active && hit.hp > 0) hit.acidMark = blob.acid.shot;
    const near = this.combat.visibleEnemies().filter((t) => t !== hit && t.active && t.hp > 0);
    for (const t of inRadius(blob, near, splashPx)) t.takeHit(splashDamage(damage), null, scene.nowMs, blob.src);
    if (puddle) this.addPuddle(blob.x, blob.y, damage, sticky, blob.src);
  }

  addPuddle(x, y, damage, sticky, src) {
    const old = this.puddles.find((p) => Math.hypot(p.x - x, p.y - y) < MERGE_PX);
    if (old) old.destroy();
    this.puddles = this.puddles.filter((p) => p.active);
    while (this.puddles.length >= MAX_PUDDLES) this.puddles.shift().destroy();
    this.puddles.push(new AcidPuddle(this.scene, x, y, { damage, sticky, src }));
  }

  /** Крок калюж: їдуть зі світом (dy — скрол кадру). */
  step(dt) {
    if (!this.puddles.length) return;
    const dy = (this.scene.currentScroll * dt) / 1000;
    const targets = this.combat.visibleEnemies();
    this.puddles = this.puddles.filter((p) => p.active && p.step(dt, targets, dy));
  }
}
