-- Таблиця лідерів (етап 12). Один рядок на пристрій — найкращий результат.
-- Застосовується повторно без шкоди (IF NOT EXISTS). Стара таблиця (до версій прогресу) — тепер див. leaders нижче.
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

-- Таблиця лідерів з версіями прогресу (2026-12-04, src/config/progressVersion.js): рядок на (версія, пристрій).
-- Worker пише й читає лише поточну версію; старі лишаються історією. `scores` вище більше не пишеться.
-- Окрема таблиця, а не ALTER scores: схема застосовується на кожен деплой, а ADD COLUMN удруге падає.
CREATE TABLE IF NOT EXISTS leaders (
  pv INTEGER NOT NULL,
  id TEXT NOT NULL,
  nick TEXT NOT NULL,
  height INTEGER NOT NULL DEFAULT 0,
  time_sec INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  last_submit_at INTEGER NOT NULL,
  nick_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (pv, id)
);
CREATE INDEX IF NOT EXISTS leaders_height ON leaders (pv, height DESC, updated_at ASC);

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

-- Досягнення гравців (патч 2026-12-26): рядок на (версія прогресу, пристрій), ids — JSON-масив id досягнень.
-- Пише POST /runs, читає GET /achievements (лише відсотки). device — той самий ID, що в runs. Стерти перед релізом: DELETE FROM achievements;
CREATE TABLE IF NOT EXISTS achievements (
  pv INTEGER NOT NULL, device TEXT NOT NULL, ids TEXT NOT NULL, updated_at INTEGER NOT NULL,
  PRIMARY KEY (pv, device)
);

-- Звіти «Баг?» з меню паузи (фідбек-14, етап 0б): текст гравця, стан забігу, журнал останніх 30 с, скриншот.
-- device — той самий ID, що в runs (без ніка й IP); data — JSON {state, log, dev, shotDropped}; shot — JPEG data URL або NULL.
-- Перегляд: node scripts/reports.mjs. Стерти перед релізом: DELETE FROM reports;
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device TEXT NOT NULL, build TEXT NOT NULL, t REAL, biome TEXT, loop INTEGER, text TEXT NOT NULL,
  data TEXT NOT NULL, shot TEXT, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reports_device ON reports (device, created_at);
CREATE INDEX IF NOT EXISTS reports_created ON reports (created_at);
