// Записані звуки, які замінюють синтез (патч 2026-12-26b). Ключ — ім'я ефекту з SOUNDS (systems/Audio.js).
// Немає файлу — грає синтез. «Йо-хо-хо» Санти: поклади файл сюди —
//   incoming/santa-clauss-passing-sound-fx.mp3 (або будь-який incoming/*santa*.mp3|ogg|wav|m4a) — щоб послухати локально;
//   src/assets/sounds/hohoho.mp3 — щоб він потрапив у репозиторій і в збірку на GitHub (лише коли ліцензію перевірено).
const hohoho = Object.values(import.meta.glob(['/src/assets/sounds/hohoho.{mp3,ogg,wav,m4a}', '/incoming/*santa*.{mp3,ogg,wav,m4a}'], { eager: true, query: '?url', import: 'default' }))[0] ?? null;

export const SAMPLES = { hohoho };
