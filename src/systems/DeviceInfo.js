// Пристрій для статистики забігів: модель, ОС, екран, пам'ять — щоб бачити, де гра гальмує чи ламається.
// Нічого, що вказує на людину: ні імені пристрою (Device.name дає власник — «Телефон Сергія»), ні ID, ні часового поясу.
// loadDeviceInfo() — раз на старті (нативний плагін асинхронний); deviceInfo() — те, що вже відомо, ніколи не кидає.
import { Capacitor } from '@capacitor/core';

const str = (x, max = 32) => (typeof x === 'string' && x ? x.slice(0, max) : null);
const num = (x, digits = 0) => (Number.isFinite(x) ? Math.round(x * 10 ** digits) / 10 ** digits : null);

/** Чиста функція: info — Device.getInfo() (або {} у браузері), nav/scr — navigator і screen, dpr — devicePixelRatio. */
export function buildDeviceInfo({ info = {}, nav = {}, scr = {}, dpr } = {}) {
  const w = num(scr.width);
  const h = num(scr.height);
  return {
    platform: str(info.platform) ?? 'web',
    maker: str(info.manufacturer),
    model: str(info.model),
    os: str(info.operatingSystem),
    osVer: str(info.osVersion, 16),
    webView: str(info.webViewVersion, 24),
    virtual: typeof info.isVirtual === 'boolean' ? info.isVirtual : null,
    screen: w && h ? `${Math.min(w, h)}x${Math.max(w, h)}` : null,
    dpr: num(dpr, 2),
    memGb: num(nav.deviceMemory, 2),
    cores: num(nav.hardwareConcurrency),
    lang: str(nav.language, 12),
  };
}

const browserSources = () => ({ nav: globalThis.navigator ?? {}, scr: globalThis.screen ?? {}, dpr: globalThis.devicePixelRatio });

let cached = null;

export function deviceInfo() {
  try {
    cached ??= buildDeviceInfo(browserSources());
  } catch {
    cached = null;
  }
  return cached;
}

/** Нативна частина (модель, Android): native/getInfo — для тестів. Збій плагіна — лишається браузерна частина. */
export async function loadDeviceInfo({ native, getInfo } = {}) {
  let info = {};
  try {
    const isNative = native ?? Capacitor.isNativePlatform();
    if (isNative) {
      const get = getInfo ?? (async () => (await import('@capacitor/device')).Device.getInfo());
      info = (await get()) ?? {};
    }
  } catch { /* плагіна нема або впав — без моделі */ }
  try {
    cached = buildDeviceInfo({ info, ...browserSources() });
  } catch {
    cached = null;
  }
  return cached;
}

export function resetDeviceInfoForTests() {
  cached = null;
}
