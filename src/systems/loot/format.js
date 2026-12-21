// Трофеї-5: спільне форматування чисел для текстів карток босів (як num у CardText.js).
import { isEn } from '../../i18n/index.js';

export { L } from '../../i18n/index.js'; // патч 2026-12-21: тексти карток UK/EN
export const num = (x) => String(Math.round(x * 100) / 100).replace('.', isEn() ? '.' : ',');
export const pct = (x) => Math.round(x * 100);
