-- Таблиця лідерів (етап 12). Один рядок на пристрій — найкращий результат.
-- Застосовується повторно без шкоди (IF NOT EXISTS). Стерти все перед релізом: DELETE FROM scores;
CREATE TABLE IF NOT EXISTS scores (
  id TEXT PRIMARY KEY,
  nick TEXT NOT NULL,
  height INTEGER NOT NULL DEFAULT 0,
  time_sec INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  last_submit_at INTEGER NOT NULL,
  nick_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS scores_height ON scores (height DESC, updated_at ASC);

-- Статистика забігів гравців: один рядок на смерть, data — увесь запис (формат бота балансу, src/systems/RunRecord.js).
-- Без ніка й IP; device — окремий ID статистики. Стерти перед релізом: DELETE FROM runs;
CREATE TABLE IF NOT EXISTS runs (
  device TEXT NOT NULL, rid TEXT NOT NULL, build TEXT NOT NULL, variant TEXT NOT NULL,
  t REAL NOT NULL, distance_px INTEGER NOT NULL, biome TEXT, loop INTEGER, killer TEXT,
  max_level INTEGER, fps INTEGER, data TEXT NOT NULL, created_at INTEGER NOT NULL,
  PRIMARY KEY (device, rid)
);
CREATE INDEX IF NOT EXISTS runs_build ON runs (build, variant);
CREATE INDEX IF NOT EXISTS runs_created ON runs (created_at);
