import { defineConfig } from 'vite';

// base './' потрібен, щоб зібраний dist працював усередині Capacitor (file://)
// __BUILD__ — короткий коміт збірки для статистики забігів (src/config/build.js); поза CI — 'dev'
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
  define: { __BUILD__: JSON.stringify((process.env.GITHUB_SHA ?? 'dev').slice(0, 7).toLowerCase()) },
});
