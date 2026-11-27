// Бот ніколи не ходить у мережу поза локальним Vite: адреса таблиці лідерів у src/config — бойова.
export function isExternal(url, origin) {
  if (url.startsWith('data:') || url.startsWith('blob:')) return false;
  try {
    return new URL(url).origin !== new URL(origin).origin;
  } catch {
    return true;
  }
}

/** Обіцяння з лімітом: зависла сторінка (swiftshader, нескінченний цикл) не тримає воркер до кінця job. */
export function withTimeout(promise, ms, label) {
  let timer;
  const t = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label}: немає відповіді ${ms} мс`)), ms);
  });
  return Promise.race([promise, t]).finally(() => clearTimeout(timer));
}
