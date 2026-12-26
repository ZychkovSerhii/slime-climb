import * as Phaser from 'phaser';
import { installCrashGuard } from './systems/CrashGuard.js';
import { browserStorage } from './systems/HighScore.js';
import { BALANCE } from './config/balance.js';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { codex, codexOpen } from './codex/index.js';
import { leaderboard, leaderboardOpen } from './leaderboard/index.js';
import { patchNotes, patchNotesOpen } from './patchnotes/index.js';
import { bugReport, bugReportOpen } from './bugreport/index.js';
import { backAction } from './systems/Navigation.js';
import { registerSample, setAppBackground } from './systems/Audio.js';
import { SAMPLES } from './config/samples.js';
import { loadDeviceInfo } from './systems/DeviceInfo.js';
import { resetProgressOnNewVersion } from './systems/ProgressReset.js';
import { PROGRESS_VERSION } from './config/progressVersion.js';
import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';
import HudScene from './scenes/HudScene.js';
import GameOverScene from './scenes/GameOverScene.js';
import DeathScene from './scenes/DeathScene.js';
import LevelUpScene from './scenes/LevelUpScene.js';
import ShopScene from './scenes/ShopScene.js';
import AchievementsScene from './scenes/AchievementsScene.js';
import BossIntroScene from './scenes/BossIntroScene.js';
import FinaleScene from './scenes/FinaleScene.js'; // патч 2026-12-26: катсцена після пекла
import TuningScene from './scenes/TuningScene.js';
import SettingsScene from './scenes/SettingsScene.js'; // патч 2026-12-21: налаштування за гаєчним ключем

// записані звуки, якщо файли є (інакше — синтез)
for (const [name, url] of Object.entries(SAMPLES)) registerSample(name, url);
// статистика забігів: модель і Android з нативного плагіна — раз на старті (не кидає; до відповіді — браузерна частина)
loadDeviceInfo();
// нова версія гри — рекорд і Шаги з нуля (до будь-якої сцени: меню вже покаже 0)
resetProgressOnNewVersion(browserStorage(), PROGRESS_VERSION);

export const GAME_WIDTH = 720;
export const GAME_HEIGHT = 1280;

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#1b2a1b',
  physics: { default: 'arcade', arcade: { debug: false } },
  // кадр рушія не довший за maxDeltaMs: так фізика, твіни й таймери теж не «телепортуються» після підвисання
  fps: { min: 1000 / BALANCE.maxDeltaMs },
  scale: {
    // EXPAND: базова область 720×1280 завжди видна, а зайвий простір екрана (довший телефон — висота,
    // ширший екран — ширина) додається до гри, без чорних смуг. Сцени слухають подію resize.
    mode: Phaser.Scale.EXPAND,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, GameScene, HudScene, DeathScene, GameOverScene, LevelUpScene, ShopScene, AchievementsScene, BossIntroScene, FinaleScene, TuningScene, SettingsScene],
};

export const game = new Phaser.Game(config);

// Аварійний екран: виняток у кадрі зупиняє Phaser назавжди (фідбек-6, глухий GAME OVER) — показуємо помилку і «Перезапустити»
installCrashGuard({ frame: () => game.loop.frame, storage: browserStorage() });

// Debug-режим: лічильник fps у кутку. У браузері — параметр ?debug=1,
// на телефоні (APK) — тимчасово постав DEBUG = true і перезбери.
const DEBUG = false;
const debugEnabled = DEBUG || new URLSearchParams(window.location.search).get('debug') === '1';
const FPS_REFRESH_MS = 500;
if (debugEnabled) {
  const fps = document.createElement('div');
  fps.style.cssText =
    'position:fixed;left:4px;bottom:4px;z-index:10;padding:2px 6px;font:14px monospace;color:#0f0;background:#000a;pointer-events:none';
  document.body.appendChild(fps);
  setInterval(() => {
    fps.textContent = `${game.loop.actualFps.toFixed(1)} fps`;
  }, FPS_REFRESH_MS);
}

// Android: застосунок згорнули — пауза з кнопкою «Продовжити».
// (У браузері те саме робить visibilitychange у GameScene.)
function pauseGame() {
  const scene = game.scene.getScene('Game');
  if (scene && scene.sys.isActive()) scene.pauseWithOverlay('app');
}
if (Capacitor.isNativePlatform()) {
  // звук приспати на будь-якому екрані (меню, магазин, GAME OVER), а не лише в грі — баг «музика при вимкненому екрані».
  // pauseGame іде першим: на resume він ставить паузу гри, і тоді setAppBackground(false) звук не будить до «Продовжити»
  App.addListener('pause', () => {
    pauseGame();
    setAppBackground(true);
  });
  App.addListener('resume', () => {
    pauseGame();
    setAppBackground(false);
  });
  // Без цього слухача «Назад» закриває застосунок і забіг губиться
  App.addListener('backButton', () => {
    const active = game.scene.getScenes(true).map((s) => s.sys.settings.key);
    const gameScene = game.scene.getScene('Game');
    const action = backAction(active, Boolean(gameScene?.paused), codexOpen(), leaderboardOpen(), patchNotesOpen(), bugReportOpen());
    if (action === 'closeBugReport') bugReport().close();
    else if (action === 'closePatchNotes') patchNotes().close();
    else if (action === 'closeCodex') codex().close();
    else if (action === 'closeLeaderboard') leaderboard().close();
    else if (action === 'pause') gameScene.pauseWithOverlay('back');
    else if (action === 'menu') {
      for (const key of ['GameOver', 'Shop', 'Achievements', 'Tuning', 'Settings']) game.scene.stop(key);
      game.scene.start('Menu');
    } else if (action === 'exit') App.exitApp();
  });
}

// Доступ до гри з консолі браузера — лише в режимі розробки (npm run dev)
if (import.meta.env.DEV) window.game = game;
