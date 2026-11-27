// HD-крижана стіна (етап 2, перемальована): 30×32 по 2 px, блоки льоду з відблисками й тріщинами, край — сніг.
// Як wall.js: внутрішній край праворуч, права стіна віддзеркалюється; тайлиться по вертикалі (4 ряди по 8).
// Генератор — docs/art-upscale/mobs/winter.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/wallIce.js';

export default {
  ...base,
  cell: 2,
  palette: { s: 0x2a4664, i: 0x3a5e80, I: 0x456f92, h: 0x6d9cc0, b: 0xb4dcf0, c: 0x2e4f70, w: 0xeaf6ff, W: 0xa9c4d8 },
  frames: {
    tile: [
      'shhhhhhhhhhhshhhhhhhhhhhs.bWww',
      'shIIIIIIIIIcshIIIIIIIIIis..www',
      'shIIhbIIIIIichIIIIIIIIIis..Www',
      'shIIIhIIIIIichIIIhbIIIIis..Www',
      'shIIIIhIIIIichIIIIhIIIIis..www',
      'shIIIIIIIIIcshIIIIIhIIIis..wWw',
      'siiiiiiiiiiisiiiiiiiiiiiww.Www',
      'sssssssssssssssssssssssws..Www',
      'hhhhhhsshhhhhhhhhhhshhhbW.bwww',
      'hIIIIisshIIIIIIIIIishIIbi..Www',
      'hIIIIisshhbIIIIIIIishIIbi..Www',
      'hIIIIisshIhIIIIIIIishhbIi..www',
      'hIIIIcsshIIhIIIIIIishIhIi..wWw',
      'hIIIIicccIIIIIIIIIishIIhi..Www',
      'iiiiiissiiiiiiiiiiisiiiii..Www',
      'sssssssssssssssssssssssss..www',
      'shhhhhhhhhhhshhhhhhhhhhhs.bWww',
      'shIIIIIIIIIishIIIIIIIIIis..Www',
      'shIhbIIIIIIishIIIIIIIIIis..www',
      'shIIhIIIIIIishIhbIIIIIIis..www',
      'shIIIhIIIIIishIIhIcIIIIis..Www',
      'shIIIIIIIIIishIIIhcIIIIis..WWw',
      'siiiiiiiiiiisiiiiciiiiiiww.www',
      'sssssssssssssssssscssssws..Www',
      'hhhhhhsshhhhhhhhhhcshhhbW.bWww',
      'hIIIIisshIIIIIIIIIishIIbi..www',
      'hIIIIisshbIIIIIIIIishIIbi..www',
      'hIIIIisshhIIIIIIIIishbIIi..Www',
      'hIIIIisshIhIIcIIIIishhIIi..WWw',
      'hIIIIisshIIIIIccIIishIhIi..www',
      'iiiiiissiiiiiiiiiiisiiiii..Www',
      'sssssssssssssssssssssssss..Www',
    ],
  },
};
