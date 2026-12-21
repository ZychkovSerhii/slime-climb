# Операційні деталі (перенесено з CLAUDE.md 2026-12-21)

- **Після кожного злиття — `npm run apk` (локально, ~20–60 с) і надіслати файл з `apk/` користувачу** (SendUserFile). `scripts/build-apk.ps1` бере JDK 21 з `~/.jdks` (JBR Android Studio тепер Java 25 — Gradle 8.14 на ній падає), ставить `BUILD_SHA` = HEAD — збирай з чистого дерева. Debug-ключ — локальний (`~/.android/debug.keystore`), локальні APK ставляться поверх.
- Worker вручну: у `server/` `npx.cmd wrangler@4 deploy` (`npx.cmd`, бо політика PowerShell блокує `npx.ps1`; користувач уже зробив `wrangler login`). Зазвичай це робить `leaderboard-deploy.yml` на пуш у `main`, а APK — `android-apk.yml` (реліз `apk-dev`, але CI-APK підписані випадковим ключем і поверх не ставляться).
- Сервер локально: у `server/` `npx.cmd wrangler@4 d1 execute slime-climb --local --file schema.sql`, потім `npx.cmd wrangler@4 dev --local --port 8787` і тимчасово `LEADERBOARD_URL = 'http://localhost:8787'`.
