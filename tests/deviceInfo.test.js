import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => false } }));
const { buildDeviceInfo, deviceInfo, loadDeviceInfo, resetDeviceInfoForTests } = await import('../src/systems/DeviceInfo.js');

const INFO = {
  name: 'Телефон Сергія', model: 'SM-A525F', platform: 'android', operatingSystem: 'android', osVersion: '14',
  manufacturer: 'samsung', isVirtual: false, webViewVersion: '131.0.6778.39',
};

describe('buildDeviceInfo', () => {
  test('модель, ОС, екран, пам\'ять; імені пристрою немає', () => {
    const d = buildDeviceInfo({ info: INFO, nav: { deviceMemory: 4, hardwareConcurrency: 8, language: 'uk-UA' }, scr: { width: 412, height: 915 }, dpr: 2.625 });
    expect(d).toEqual({
      platform: 'android', maker: 'samsung', model: 'SM-A525F', os: 'android', osVer: '14', webView: '131.0.6778.39',
      virtual: false, screen: '412x915', dpr: 2.63, memGb: 4, cores: 8, lang: 'uk-UA',
    });
    expect(JSON.stringify(d)).not.toContain('Сергія');
  });
  test('браузер без плагіна → web, невідоме = null; екран завжди «менший x більший»', () => {
    const d = buildDeviceInfo({ nav: {}, scr: { width: 1920, height: 1080 } });
    expect(d).toMatchObject({ platform: 'web', model: null, virtual: null, screen: '1080x1920', memGb: null, dpr: null });
  });
  test('сміття й довгі рядки обрізаються', () => {
    const d = buildDeviceInfo({ info: { model: 'x'.repeat(100), osVersion: 7 }, nav: { language: 42 } });
    expect(d.model).toHaveLength(32);
    expect(d.osVer).toBeNull();
    expect(d.lang).toBeNull();
  });
});

describe('loadDeviceInfo', () => {
  beforeEach(() => resetDeviceInfoForTests());
  test('нативний плагін → модель у кеші', async () => {
    await loadDeviceInfo({ native: true, getInfo: async () => INFO });
    expect(deviceInfo().model).toBe('SM-A525F');
  });
  test('плагін кинув → браузерна частина, не кидає', async () => {
    const d = await loadDeviceInfo({ native: true, getInfo: async () => { throw new Error('no plugin'); } });
    expect(d.model).toBeNull();
    expect(deviceInfo()).toBe(d);
  });
  test('до завантаження deviceInfo() дає браузерну частину', () => {
    expect(deviceInfo()).toMatchObject({ platform: 'web' });
  });
});
