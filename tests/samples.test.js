// Патч 2026-12-26b: записаний звук замість синтезу («йо-хо-хо» Санти).
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const node = () => ({ connect: (n) => n, gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, start: vi.fn(), stop: vi.fn() });
let played;

class FakeContext {
  currentTime = 1;
  sampleRate = 100;
  state = 'running';
  destination = node();
  createGain = node;
  createOscillator = () => { played.push('synth'); return node(); };
  createBuffer = () => ({ getChannelData: () => new Float32Array(4) });
  createBufferSource = () => { const n = node(); n.start = () => played.push(n.buffer); return n; };
  decodeAudioData = async (data) => { if (data === 'bad') throw new Error('зламаний файл'); return 'SAMPLE'; };
}

const setup = async (data, name = 'hohoho') => {
  vi.stubGlobal('fetch', async () => ({ arrayBuffer: async () => data }));
  const audio = await import('../src/systems/Audio.js');
  audio.registerSample(name, 'x.mp3');
  audio.sfx('jump'); // створює контекст і запускає завантаження
  await new Promise((r) => setTimeout(r, 0));
  played = [];
  return audio;
};

beforeEach(() => {
  vi.resetModules();
  played = [];
  vi.stubGlobal('AudioContext', FakeContext);
});
afterEach(() => vi.unstubAllGlobals());

test('файл завантажився — грає він, без синтезу', async () => {
  (await setup('good')).sfx('hohoho');
  expect(played).toEqual(['SAMPLE']);
});
test('файл зламаний — лишається синтез', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  (await setup('bad')).sfx('hohoho');
  expect(played).toContain('synth');
  expect(played).not.toContain('SAMPLE');
  expect(warn).toHaveBeenCalled();
});
test('файлу немає — синтез', async () => {
  const audio = await import('../src/systems/Audio.js');
  audio.registerSample('hohoho', null);
  audio.sfx('hohoho');
  expect(played).toContain('synth');
});
