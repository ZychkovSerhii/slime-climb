// Версія збірки для статистики забігів: короткий коміт (CI, GITHUB_SHA) або 'dev'. Підставляє vite.config.js (define).
/* global __BUILD__ */
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';
