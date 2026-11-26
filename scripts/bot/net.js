// Бот ніколи не ходить у мережу поза локальним Vite: адреса таблиці лідерів у src/config — бойова.
export function isExternal(url, origin) {
  if (url.startsWith('data:') || url.startsWith('blob:')) return false;
  try {
    return new URL(url).origin !== new URL(origin).origin;
  } catch {
    return true;
  }
}
