// Трофеї-5: база ефектів нових карток одного боса. LootEffects тримає по екземпляру на боса й кличе хуки;
// усі хуки за замовчуванням нічого не роблять. Підклас вмикає ефект лише для взятих карток (this.has(id)).
// Від сцени брати те саме, що LootEffects (див. її коментар), плюс scene.loot — сам LootEffects (lootShot, throwFriendlyBombs).
export default class LootPart {
  constructor(scene) {
    this.scene = scene;
  }

  /** Чи взято трофей id у цьому забігу. */
  has(id) {
    return this.scene.progression.relics.includes(id);
  }

  /** Картку id щойно взято (кличеться для будь-якого трофея — перевіряй id). */
  onLoot(_id) {}

  /** Щокадру поза паузою (час — scene.nowMs). */
  step() {}

  /** Ворог загинув: { type, x, y, obj, src (чим добили), isBoss }. */
  onEnemyKilled(_ev) {}

  /** Бос чи міні-бос загинув (після анімації смерті, перед вікном трофеїв): type — 'spider', 'bear'… */
  onBossKilled(_type) {}

  /** Удар по гравцю, коли він не невразливий, до кожуха: true — поглинуто, життя не знімається. src — хто б'є (об'єкт або null). */
  blockHit(_src) {
    return false;
  }

  /** Гравець втратив життя чи кожух від src. */
  onHurt(_src) {}

  /** Удар мав убити: true — врятовано (частина сама ставить scene.health). */
  revive() {
    return false;
  }

  /** Множник шкоди гравця по enemy (damage — до множників, src — джерело для статистики). 1 — без змін. */
  damageMul(_enemy, _damage, _src) {
    return 1;
  }

  /** Після влучання гравця по enemy (hp вже зменшено, може бути ≤ 0). */
  onEnemyHit(_enemy, _src, _nowMs) {}

  /** Множник досвіду (from — kill, boss, gift…). 1 — без змін. */
  xpMul(_from) {
    return 1;
  }
}
