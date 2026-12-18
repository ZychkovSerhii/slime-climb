// Трофеї-5: спільне форматування чисел для текстів карток босів (як num у CardText.js).
export const num = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
export const pct = (x) => Math.round(x * 100);
