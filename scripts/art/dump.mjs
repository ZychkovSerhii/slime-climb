// Друкує JSON зі спрайтами (стара й HD-версія) для прев'ю-скриптів: node scripts/art/dump.mjs slime wall
import { SPRITES } from '../../src/art/sprites/index.js';
import { HD_SPRITES } from '../../src/art/sprites_hd/index.js';
const keys = process.argv.slice(2);
const pick = (list) => Object.fromEntries(list.filter((s) => !keys.length || keys.includes(s.key)).filter((s) => s.frames).map((s) => [s.key, { w: s.w, h: s.h, cell: s.cell, palette: s.palette, frames: s.frames }]));
process.stdout.write(JSON.stringify({ old: pick(SPRITES), hd: pick(HD_SPRITES) }));
