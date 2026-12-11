import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';

// base './' потрібен, щоб зібраний dist працював усередині Capacitor (file://)
// __BUILD__ — короткий коміт збірки для статистики забігів (src/config/build.js): CI — GITHUB_SHA,
// локальний APK — BUILD_SHA (ставить scripts/build-apk.ps1), інакше (npm run dev) — 'dev'
const sha = process.env.GITHUB_SHA || process.env.BUILD_SHA || 'dev';
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
  define: { __BUILD__: JSON.stringify(sha.slice(0, 7).toLowerCase()) },
  // .claude/worktrees — git worktree агентів Claude з власними копіями tests/: не ганяти їх разом з цим деревом
  test: { exclude: [...configDefaults.exclude, '.claude/**'] },
});
