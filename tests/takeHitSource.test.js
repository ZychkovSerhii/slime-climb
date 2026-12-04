// Сторож статистики шкоди (запис v4): кожен виклик takeHit у src передає джерело 4-м аргументом
// (зброя, скіл, трофей, форма або 'none'). Без нього шкода у звіті — '?', і нову зброю не видно.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

function files(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') ? [p] : [];
  });
}

/** Аргументи виклику з позиції відкривної дужки: верхньорівневі коми до парної закривної. */
function argCount(src, open) {
  let depth = 0;
  let args = 1;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) {
      depth--;
      if (depth === 0) return src.slice(open + 1, i).trim() ? args : 0;
    } else if (c === ',' && depth === 1) args++;
  }
  return -1;
}

export function callsWithoutSource(code) {
  const bad = [];
  for (const m of code.matchAll(/\.takeHit\(/g)) {
    const open = m.index + m[0].length - 1;
    if (argCount(code, open) < 4) bad.push(code.slice(0, m.index).split('\n').length);
  }
  return bad;
}

test('сам сторож: ловить виклик без джерела, пропускає з джерелом і вкладеними дужками', () => {
  expect(callsWithoutSource('e.takeHit(d, null, now);')).toEqual([1]);
  expect(callsWithoutSource("e.takeHit(Math.min(a, b), { burn: f(x, y) }, now, 'fire');")).toEqual([]);
  expect(callsWithoutSource('super.takeHit(damage, fx, nowMs, src);')).toEqual([]);
});

test('усі виклики takeHit у src мають джерело шкоди', () => {
  const bad = files('src').flatMap((f) => callsWithoutSource(readFileSync(f, 'utf8')).map((line) => `${f}:${line}`));
  expect(bad).toEqual([]);
});
