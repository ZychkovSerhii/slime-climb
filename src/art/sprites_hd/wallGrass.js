// HD-трав'яна стіна (етап 5, перемальована): 30×32 по 2 px — земля з камінцями, корінцями й піском, внутрішній край — трава.
// Як wall.js: внутрішній край праворуч, права стіна віддзеркалюється; тайлиться по вертикалі.
// Генератор — docs/art-upscale/mobs/grass.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/wallGrass.js';

export default {
  ...base,
  cell: 2,
  palette: { d: 0x34220f, D: 0x553820, l: 0x6e4c2a, r: 0x281808, s: 0xb8965c, P: 0x5a564e, p: 0x8a857a, q: 0xb8b2a4, g: 0x3e5e1e, G: 0x5e7f24, L: 0x9ab840, y: 0xe8c838, Y: 0xf4efd8 },
  frames: {
    tile: [
      'sllDDDDdddDDDddDDDDlldDggGGLL.',
      'lllDDDDddDDsdddDDDDllddgGGL...',
      'llDDlDDdDlDDddddddDlggdgGgGGgL',
      'DDDrDDDDllDDDDdddDDDsddggGLL..',
      'DDDrDsDlllDDDDdPpPDDddDgGGgGL.',
      'DDDrddDlllDDDDdPqpDddddgGL....',
      'DDDdrDDllDDlDDD.PPDddddggGGgLL',
      'DDdrdsDDDDDDDDDllDDDDddgGGgL..',
      'DDdPpPDDDDDDdDlllDDDDdDgGgGLL.',
      'DddPqpDDDDdddDllDDDDDddggGL...',
      'DdD.PPDDDdddDDlDDlDDggdgGGgGGL',
      'DDDlrDDDDdddDDDDDDDDDddgGgYL..',
      'DDllDllDdddDDDDDDDddDdDggYyYL.',
      'sDlDlllDdddDDDDDDddDlddgGLY...',
      'DDDDllDDDPpPDDDDdddDDddgGgGGLL',
      'DDDDllDDDPqpDDsddddDDddggGGL..',
      'ddDDDDdDD.PPllDdddDsDdDgGGgLL.',
      'dDDDDddDDDDllsDrDDDDDddgGgL...',
      'DDDDdddDDDDllDDrDlDDggdggGGgGL',
      'DlDddddDDDDlDDDrllDDlddgGGLL..',
      'llDdddDddDDDddDDrlllldDgGgGGL.',
      'llDdDDDdDDDdddDrDDldlddggL....',
      'lDDDDDDDDDddddDrDDPpPddgGGgGLL',
      'DDDDDDDllDdddDddrDPqpddgGgGL..',
      'DDDDDslsrDddDDdDrD.PPdDggGGLL.',
      'dDDDDlllrDDDDDDDDDdddddgGGL...',
      'dDddDdllrDDDDDDlDdddggdgGgGGgL',
      'ddddPpPDDrDDDDllDdddDddggGLL..',
      'dddDPqpdrDDDDdllDdDDddDgGGgGL.',
      'ddDD.PPdrDDDPpPDDDDDDddgGL....',
      'dDDDDddddddsPqpDDDDDDddggGGgLL',
      'DDlDDdddddDD.PPDDDDDlddgGGgL..',
    ],
  },
};
