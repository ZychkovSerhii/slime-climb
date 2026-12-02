// Одне вікно ніку на застосунок: створюється при першому відкритті (як src/patchnotes/index.js).
import { createFirstNick } from './FirstNickOverlay.js';

let instance = null;
export function firstNick() {
  instance ??= createFirstNick();
  return instance;
}
export const firstNickOpen = () => Boolean(instance?.isOpen());
