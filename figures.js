// Ilustraciones de los ejercicios: figura de palitos animada entre la posición
// inicial (a) y la final (b), y mapa muscular de frente y de espalda.
//
// Articulaciones (vista lateral, mirando a la derecha, suelo en y=140):
//   H cabeza, N hombro, P cadera, eN/hN codo/mano cercanos, eF/hF lejanos,
//   kN/fN rodilla/tobillo cercanos, kF/fF lejanos. Si falta un lado lejano se
//   dibuja igual que el cercano, un poco desplazado.

const STAND = { H: [101, 20], N: [100, 34], P: [100, 76], eN: [100, 56], hN: [101, 78], kN: [101, 108], fN: [100, 139] };
const pose = (over) => ({ ...STAND, ...over });

const POSES = {
  goblet: {
    a: pose({ eN: [106, 54], hN: [111, 43] }),
    b: { H: [109, 53], N: [102, 66], P: [84, 104], eN: [112, 78], hN: [117, 62], kN: [112, 108], fN: [100, 139] },
    props: [{ t: 'dbv', at: 'hN' }],
  },
  jalon: {
    a: { H: [98, 42], N: [97, 56], P: [95, 98], eN: [100, 33], hN: [102, 12], kN: [125, 96], fN: [127, 132] },
    b: { H: [97, 42], N: [96, 56], P: [95, 98], eN: [86, 72], hN: [102, 50], kN: [125, 96], fN: [127, 132] },
    props: [
      { t: 'line', p: [78, 102, 114, 102], w: 7 }, { t: 'line', p: [96, 102, 96, 140], w: 4 },
      { t: 'pad', at: 'kN', dx: -6, dy: -12, w: 14, h: 7 },
      { t: 'cable', from: [102, 0], at: 'hN' }, { t: 'bar', at: 'hN' },
    ],
  },
  hipthrust: {
    a: { H: [56, 82], N: [64, 92], P: [90, 124], eN: [76, 108], hN: [88, 114], kN: [118, 104], fN: [126, 139] },
    b: { H: [51, 90], N: [64, 92], P: [98, 96], eN: [80, 90], hN: [96, 88], kN: [128, 100], fN: [126, 139] },
    props: [{ t: 'line', p: [36, 98, 66, 98], w: 9 }, { t: 'line', p: [42, 98, 42, 140], w: 4 }, { t: 'line', p: [60, 98, 60, 140], w: 4 }, { t: 'plate', at: 'P', dy: -11, r: 10 }],
  },
  'press-hombro': {
    a: { H: [97, 40], N: [96, 54], P: [96, 96], eN: [104, 72], hN: [104, 50], kN: [126, 96], fN: [128, 139] },
    b: { H: [97, 40], N: [96, 54], P: [96, 96], eN: [100, 32], hN: [101, 10], kN: [126, 96], fN: [128, 139] },
    props: [{ t: 'line', p: [80, 100, 114, 100], w: 7 }, { t: 'line', p: [84, 40, 84, 100], w: 6 }, { t: 'line', p: [97, 100, 97, 140], w: 4 }, { t: 'db', at: 'hN' }],
  },
  'remo-mancuerna': {
    a: { H: [126, 76], N: [112, 80], P: [70, 82], eN: [110, 102], hN: [110, 124], eF: [113, 87], hF: [114, 95], kN: [66, 112], fN: [64, 139], kF: [72, 94], fF: [48, 94] },
    b: { H: [126, 76], N: [112, 80], P: [70, 82], eN: [92, 70], hN: [94, 92], eF: [113, 87], hF: [114, 95], kN: [66, 112], fN: [64, 139], kF: [72, 94], fF: [48, 94] },
    props: [{ t: 'line', p: [44, 100, 122, 100], w: 7 }, { t: 'line', p: [52, 100, 52, 140], w: 4 }, { t: 'line', p: [116, 100, 116, 140], w: 4 }, { t: 'db', at: 'hN' }],
  },
  deadbug: {
    a: { H: [48, 126], N: [62, 128], P: [104, 128], eN: [62, 106], hN: [62, 84], eF: [64, 106], hF: [64, 84], kN: [104, 96], fN: [134, 96], kF: [106, 96], fF: [136, 96] },
    b: { H: [48, 126], N: [62, 128], P: [104, 128], eN: [40, 126], hN: [18, 124], eF: [64, 106], hF: [64, 84], kN: [104, 96], fN: [134, 96], kF: [134, 126], fF: [164, 128] },
    props: [],
  },
  deadhang: {
    a: { H: [103, 46], N: [100, 58], P: [100, 100], eN: [100, 36], hN: [100, 14], kN: [100, 124], fN: [98, 138] },
    b: { H: [103, 40], N: [100, 52], P: [100, 94], eN: [100, 33], hN: [100, 14], kN: [100, 118], fN: [98, 132] },
    props: [{ t: 'line', p: [70, 12, 130, 12], w: 5 }],
  },
  rdl: {
    a: pose({}),
    b: { H: [136, 54], N: [124, 60], P: [86, 74], eN: [124, 82], hN: [123, 104], kN: [92, 106], fN: [96, 139] },
    props: [{ t: 'db', at: 'hN' }],
  },
  'press-banca': {
    a: { H: [44, 94], N: [56, 96], P: [98, 96], eN: [58, 112], hN: [60, 92], kN: [124, 110], fN: [128, 139] },
    b: { H: [44, 94], N: [56, 96], P: [98, 96], eN: [57, 74], hN: [58, 52], kN: [124, 110], fN: [128, 139] },
    props: [{ t: 'line', p: [36, 104, 112, 104], w: 7 }, { t: 'line', p: [46, 104, 46, 140], w: 4 }, { t: 'line', p: [100, 104, 100, 140], w: 4 }, { t: 'db', at: 'hN' }],
  },
  'remo-polea': {
    a: { H: [92, 60], N: [88, 74], P: [86, 116], eN: [110, 82], hN: [132, 90], kN: [112, 104], fN: [136, 118] },
    b: { H: [90, 60], N: [88, 74], P: [86, 116], eN: [72, 92], hN: [96, 96], kN: [112, 104], fN: [136, 118] },
    props: [{ t: 'line', p: [70, 122, 100, 122], w: 7 }, { t: 'line', p: [142, 102, 142, 130], w: 5 }, { t: 'cable', from: [152, 92], at: 'hN' }],
  },
  zancada: {
    a: pose({ kF: [99, 108], fF: [98, 139] }),
    b: { H: [99, 40], N: [98, 54], P: [96, 96], eN: [98, 76], hN: [98, 98], kN: [122, 106], fN: [124, 139], kF: [84, 130], fF: [60, 138] },
    props: [{ t: 'db', at: 'hN' }],
  },
  'face-pull': {
    a: pose({ H: [98, 22], N: [96, 36], eN: [118, 40], hN: [140, 42] }),
    b: pose({ H: [98, 22], N: [96, 36], eN: [74, 32], hN: [94, 22] }),
    props: [{ t: 'line', p: [170, 10, 170, 140], w: 5 }, { t: 'cable', from: [166, 40], at: 'hN' }],
  },
  aductores: {
    front: true,
    a: { H: [100, 24], N: [100, 38], P: [100, 84], eN: [118, 66], hN: [116, 88], eF: [82, 66], hF: [84, 88], kN: [128, 98], fN: [134, 134], kF: [72, 98], fF: [66, 134] },
    b: { H: [100, 24], N: [100, 38], P: [100, 84], eN: [118, 66], hN: [116, 88], eF: [82, 66], hF: [84, 88], kN: [107, 100], fN: [107, 136], kF: [93, 100], fF: [93, 136] },
    props: [{ t: 'line', p: [70, 106, 130, 106], w: 8 }, { t: 'line', p: [100, 106, 100, 140], w: 4 }, { t: 'pad', at: 'kN', dx: 4, dy: -6, w: 7, h: 16 }, { t: 'pad', at: 'kF', dx: -11, dy: -6, w: 7, h: 16 }],
  },
  'rodillas-colgado': {
    a: { H: [103, 46], N: [100, 58], P: [100, 100], eN: [100, 36], hN: [100, 14], kN: [100, 124], fN: [98, 138] },
    b: { H: [102, 46], N: [100, 58], P: [102, 98], eN: [100, 36], hN: [100, 14], kN: [124, 82], fN: [124, 112] },
    props: [{ t: 'line', p: [70, 12, 130, 12], w: 5 }],
  },
  asistidas: {
    a: { H: [103, 52], N: [100, 64], P: [100, 104], eN: [100, 42], hN: [100, 20], kN: [108, 130], fN: [82, 132] },
    b: { H: [103, 22], N: [100, 36], P: [100, 76], eN: [110, 44], hN: [100, 20], kN: [108, 102], fN: [82, 104] },
    props: [{ t: 'line', p: [70, 18, 130, 18], w: 5 }, { t: 'pad', at: 'kN', dx: -30, dy: 4, w: 40, h: 6 }],
  },
  prensa: {
    a: { H: [48, 70], N: [56, 80], P: [80, 110], eN: [70, 100], hN: [86, 108], kN: [100, 82], fN: [110, 96] },
    b: { H: [48, 70], N: [56, 80], P: [80, 110], eN: [70, 100], hN: [86, 108], kN: [106, 90], fN: [130, 72] },
    props: [{ t: 'line', p: [40, 72, 86, 120], w: 8 }, { t: 'line', p: [92, 132, 160, 64], w: 4 }, { t: 'plateLine', at: 'fN' }],
  },
  flexiones: {
    a: { H: [143, 90], N: [130, 94], P: [86, 114], eN: [130, 116], hN: [130, 138], kN: [63, 125], fN: [40, 136] },
    b: { H: [137, 120], N: [124, 122], P: [82, 128], eN: [108, 124], hN: [130, 138], kN: [60, 132], fN: [40, 136] },
    props: [],
  },
  'puente-una': {
    a: { H: [40, 128], N: [52, 130], P: [92, 132], eN: [70, 134], hN: [90, 136], kN: [114, 110], fN: [124, 138], kF: [120, 122], fF: [146, 112] },
    b: { H: [40, 128], N: [52, 130], P: [96, 108], eN: [70, 134], hN: [90, 136], kN: [122, 104], fN: [124, 138], kF: [126, 96], fF: [152, 86] },
    props: [],
  },
  curl: {
    a: pose({}),
    b: pose({ hN: [112, 40] }),
    props: [{ t: 'db', at: 'hN' }],
  },
  pallof: {
    a: pose({ eN: [112, 60], hN: [110, 50], kN: [106, 108], fN: [110, 139], kF: [94, 108], fF: [90, 139] }),
    b: pose({ eN: [122, 50], hN: [142, 50], kN: [106, 108], fN: [110, 139], kF: [94, 108], fF: [90, 139] }),
    props: [{ t: 'line', p: [34, 10, 34, 140], w: 5 }, { t: 'cable', from: [38, 50], at: 'hN' }],
  },
  'press-hombro-maq': {
    a: { H: [97, 40], N: [96, 54], P: [96, 96], eN: [104, 72], hN: [104, 50], kN: [126, 96], fN: [128, 139] },
    b: { H: [97, 40], N: [96, 54], P: [96, 96], eN: [100, 32], hN: [101, 10], kN: [126, 96], fN: [128, 139] },
    props: [{ t: 'line', p: [80, 100, 114, 100], w: 7 }, { t: 'line', p: [84, 30, 84, 100], w: 6 }, { t: 'line', p: [97, 100, 97, 140], w: 4 }, { t: 'line', p: [70, 6, 70, 140], w: 5 }, { t: 'cable', from: [70, 8], at: 'hN' }, { t: 'bar', at: 'hN' }],
  },
  'press-pecho-maq': {
    a: { H: [97, 40], N: [96, 54], P: [96, 96], eN: [82, 68], hN: [102, 64], kN: [126, 96], fN: [128, 139] },
    b: { H: [97, 40], N: [96, 54], P: [96, 96], eN: [118, 58], hN: [140, 60], kN: [126, 96], fN: [128, 139] },
    props: [{ t: 'line', p: [80, 100, 114, 100], w: 7 }, { t: 'line', p: [84, 34, 84, 100], w: 6 }, { t: 'line', p: [97, 100, 97, 140], w: 4 }, { t: 'line', p: [170, 30, 170, 140], w: 5 }, { t: 'cable', from: [170, 60], at: 'hN' }, { t: 'pad', at: 'hN', dx: -2, dy: -8, w: 4, h: 16 }],
  },
  'curl-femoral': {
    front: true,
    a: { H: [146, 92], N: [132, 98], P: [90, 98], eN: [150, 104], hN: [162, 100], kN: [58, 100], fN: [26, 100] },
    b: { H: [146, 92], N: [132, 98], P: [90, 98], eN: [150, 104], hN: [162, 100], kN: [58, 100], fN: [66, 68] },
    props: [{ t: 'line', p: [40, 108, 160, 108], w: 8 }, { t: 'line', p: [60, 108, 60, 140], w: 4 }, { t: 'line', p: [140, 108, 140, 140], w: 4 }, { t: 'pad', at: 'fN', dx: -4, dy: -4, w: 8, h: 8 }],
  },
  'remo-maq': {
    a: { H: [100, 44], N: [98, 58], P: [88, 100], eN: [118, 64], hN: [140, 68], kN: [116, 102], fN: [118, 139] },
    b: { H: [100, 44], N: [98, 58], P: [88, 100], eN: [76, 70], hN: [98, 72], kN: [116, 102], fN: [118, 139] },
    props: [{ t: 'line', p: [74, 104, 104, 104], w: 7 }, { t: 'line', p: [88, 104, 88, 140], w: 4 }, { t: 'line', p: [112, 50, 112, 88], w: 7 }, { t: 'line', p: [150, 40, 150, 140], w: 5 }, { t: 'cable', from: [150, 68], at: 'hN' }],
  },
  pajaros: {
    a: { H: [136, 54], N: [124, 60], P: [86, 74], eN: [124, 82], hN: [123, 104], kN: [92, 106], fN: [96, 139] },
    b: { H: [136, 54], N: [124, 60], P: [86, 74], eN: [126, 40], hN: [128, 18], kN: [92, 106], fN: [96, 139] },
    props: [{ t: 'db', at: 'hN' }],
  },
  plancha: {
    a: { H: [146, 108], N: [132, 112], P: [88, 123], eN: [132, 136], hN: [152, 136], kN: [64, 130], fN: [40, 136] },
    b: { H: [146, 106], N: [132, 110], P: [88, 120], eN: [132, 136], hN: [152, 136], kN: [64, 128], fN: [40, 136] },
    props: [],
  },
  hiperextension: {
    a: { H: [122, 128], N: [116, 116], P: [96, 94], eN: [110, 112], hN: [116, 104], kN: [78, 112], fN: [58, 130] },
    b: { H: [136, 54], N: [126, 66], P: [96, 94], eN: [118, 80], hN: [126, 74], kN: [78, 112], fN: [58, 130] },
    props: [{ t: 'line', p: [62, 132, 100, 100], w: 6 }, { t: 'line', p: [82, 116, 82, 140], w: 4 }, { t: 'line', p: [48, 124, 60, 140], w: 5 }],
  },
  'step-up': {
    a: { H: [104, 24], N: [103, 38], P: [100, 78], eN: [103, 58], hN: [104, 80], kN: [122, 92], fN: [124, 119], kF: [99, 110], fF: [98, 139] },
    b: { H: [122, 0], N: [121, 14], P: [120, 56], eN: [121, 36], hN: [122, 58], kN: [123, 88], fN: [122, 119], kF: [114, 90], fF: [108, 118] },
    props: [{ t: 'line', p: [112, 130, 146, 130], w: 20 }, { t: 'db', at: 'hN' }],
  },
  'silla-romana': {
    a: { H: [97, 30], N: [96, 44], P: [96, 86], eN: [98, 64], hN: [120, 62], kN: [98, 110], fN: [97, 132] },
    b: { H: [97, 30], N: [96, 44], P: [98, 84], eN: [98, 64], hN: [120, 62], kN: [122, 72], fN: [124, 100] },
    props: [{ t: 'line', p: [88, 22, 88, 140], w: 6 }, { t: 'line', p: [92, 68, 128, 68], w: 6 }],
  },
  hollow: {
    a: { H: [62, 124], N: [72, 128], P: [110, 134], eN: [52, 124], hN: [32, 120], kN: [138, 132], fN: [166, 128] },
    b: { H: [66, 114], N: [76, 120], P: [110, 134], eN: [56, 112], hN: [36, 106], kN: [138, 124], fN: [166, 114] },
    props: [],
  },
  'plancha-lateral': {
    a: { H: [146, 100], N: [132, 106], P: [88, 130], eN: [132, 136], hN: [150, 136], eF: [118, 112], hF: [100, 124], kN: [62, 134], fN: [40, 137] },
    b: { H: [146, 92], N: [132, 100], P: [86, 118], eN: [132, 136], hN: [150, 136], eF: [116, 104], hF: [96, 112], kN: [62, 128], fN: [40, 137] },
    props: [],
  },
  'aguante-arriba': {
    a: { H: [103, 22], N: [100, 36], P: [100, 76], eN: [110, 44], hN: [100, 20], kN: [108, 102], fN: [82, 104] },
    b: { H: [103, 26], N: [100, 40], P: [100, 80], eN: [110, 47], hN: [100, 20], kN: [108, 106], fN: [82, 108] },
    props: [{ t: 'line', p: [70, 18, 130, 18], w: 5 }, { t: 'pad', at: 'kN', dx: -30, dy: 4, w: 40, h: 6 }],
  },
  retraccion: {
    a: { H: [103, 50], N: [100, 60], P: [100, 102], eN: [100, 37], hN: [100, 14], kN: [100, 126], fN: [98, 140] },
    b: { H: [103, 42], N: [100, 52], P: [100, 94], eN: [100, 33], hN: [100, 14], kN: [100, 118], fN: [98, 132] },
    props: [{ t: 'line', p: [70, 12, 130, 12], w: 5 }],
  },
  // ---------- Flexibilidad ----------
  estocada: {
    a: { H: [100, 52], N: [98, 66], P: [96, 108], eN: [112, 84], hN: [122, 98], kN: [122, 104], fN: [126, 139], kF: [70, 136], fF: [46, 138] },
    b: { H: [102, 58], N: [100, 72], P: [102, 114], eN: [114, 90], hN: [124, 100], kN: [126, 106], fN: [126, 139], kF: [72, 137], fF: [48, 138] },
    props: [],
  },
  'media-split': {
    a: { H: [102, 56], N: [96, 68], P: [84, 108], eN: [104, 92], hN: [112, 116], kN: [112, 124], fN: [140, 136], kF: [84, 138], fF: [58, 138] },
    b: { H: [130, 80], N: [118, 82], P: [84, 108], eN: [122, 104], hN: [124, 128], kN: [112, 124], fN: [140, 136], kF: [84, 138], fF: [58, 138] },
    props: [],
  },
  paloma: {
    a: { H: [102, 68], N: [100, 82], P: [96, 124], eN: [108, 104], hN: [112, 128], kN: [126, 134], fN: [104, 136], kF: [63, 131], fF: [30, 138] },
    b: { H: [144, 114], N: [130, 112], P: [96, 124], eN: [124, 134], hN: [148, 136], kN: [126, 134], fN: [104, 136], kF: [63, 131], fF: [30, 138] },
    props: [],
  },
  pike: {
    a: { H: [76, 78], N: [74, 92], P: [70, 134], eN: [90, 110], hN: [108, 128], kN: [102, 136], fN: [134, 136] },
    b: { H: [118, 118], N: [104, 116], P: [70, 134], eN: [118, 126], hN: [136, 130], kN: [102, 136], fN: [134, 136] },
    props: [],
  },
  'pike-activo': {
    a: { H: [82, 80], N: [78, 94], P: [70, 134], eN: [88, 116], hN: [96, 136], kN: [102, 136], fN: [134, 136] },
    b: { H: [86, 80], N: [80, 94], P: [70, 134], eN: [88, 116], hN: [96, 136], kN: [102, 128], fN: [132, 120] },
    props: [],
  },
  mariposa: {
    front: true,
    a: { H: [100, 74], N: [100, 88], P: [100, 130], eN: [112, 110], hN: [104, 132], eF: [88, 110], hF: [96, 132], kN: [128, 118], fN: [104, 136], kF: [72, 118], fF: [96, 136] },
    b: { H: [100, 80], N: [100, 94], P: [100, 130], eN: [114, 114], hN: [104, 132], eF: [86, 114], hF: [96, 132], kN: [132, 128], fN: [104, 136], kF: [68, 128], fF: [96, 136] },
    props: [],
  },
  cosaca: {
    front: true,
    a: { H: [100, 24], N: [100, 38], P: [100, 80], eN: [112, 58], hN: [104, 74], eF: [88, 58], hF: [96, 74], kF: [126, 110], fF: [140, 139], kN: [74, 110], fN: [60, 139] },
    b: { H: [110, 54], N: [112, 68], P: [118, 108], eN: [122, 86], hN: [114, 100], eF: [102, 86], hF: [110, 100], kF: [144, 108], fF: [140, 139], kN: [86, 124], fN: [56, 139] },
    props: [],
  },
  pancake: {
    front: true,
    a: { H: [100, 76], N: [100, 90], P: [100, 132], eN: [116, 108], hN: [122, 130], eF: [84, 108], hF: [78, 130], kN: [130, 136], fN: [160, 138], kF: [70, 136], fF: [40, 138] },
    b: { H: [100, 102], N: [100, 112], P: [100, 132], eN: [122, 122], hN: [140, 132], eF: [78, 122], hF: [60, 132], kN: [130, 136], fN: [160, 138], kF: [70, 136], fF: [40, 138] },
    props: [],
  },
  lateral: {
    front: true,
    a: { H: [36, 124], N: [50, 130], P: [92, 130], eN: [66, 118], hN: [70, 136], eF: [34, 136], hF: [22, 130], kN: [124, 128], fN: [156, 128], kF: [124, 136], fF: [156, 136] },
    b: { H: [36, 124], N: [50, 130], P: [92, 130], eN: [66, 118], hN: [70, 136], eF: [34, 136], hF: [22, 130], kN: [122, 114], fN: [150, 96], kF: [124, 136], fF: [156, 136] },
    props: [],
  },
  dislocaciones: {
    a: pose({ eN: [112, 54], hN: [122, 74] }),
    b: pose({ eN: [102, 12], hN: [104, -10] }),
    props: [{ t: 'bar', at: 'hN' }],
  },
  cachorro: {
    a: { H: [142, 128], N: [130, 124], P: [96, 108], eN: [150, 130], hN: [172, 134], kN: [96, 138], fN: [66, 138] },
    b: { H: [142, 134], N: [128, 132], P: [96, 108], eN: [150, 134], hN: [174, 134], kN: [96, 138], fN: [66, 138] },
    props: [],
  },
  cobra: {
    front: true,
    a: { H: [144, 102], N: [132, 112], P: [96, 134], eN: [132, 136], hN: [152, 136], kN: [64, 136], fN: [32, 136] },
    b: { H: [140, 82], N: [130, 96], P: [98, 132], eN: [132, 116], hN: [134, 136], kN: [64, 136], fN: [32, 136] },
    props: [],
  },
  puente: {
    a: { H: [40, 130], N: [52, 132], P: [90, 132], eN: [54, 112], hN: [48, 136], kN: [112, 108], fN: [126, 138] },
    b: { H: [52, 110], N: [60, 100], P: [100, 82], eN: [54, 118], hN: [48, 138], kN: [120, 104], fN: [128, 139] },
    props: [],
  },
  'pike-una': {
    a: { H: [82, 80], N: [78, 94], P: [70, 134], eN: [88, 116], hN: [96, 136], kN: [102, 136], fN: [134, 136], kF: [102, 137], fF: [134, 137] },
    b: { H: [86, 80], N: [80, 94], P: [70, 134], eN: [88, 116], hN: [96, 136], kN: [101, 126], fN: [131, 114], kF: [102, 137], fF: [134, 137] },
    props: [],
  },
  'pinza-pie': {
    a: pose({}),
    b: { H: [118, 120], N: [114, 106], P: [90, 72], eN: [118, 124], hN: [120, 139], kN: [94, 106], fN: [98, 139] },
    props: [],
  },
  'split-tacos': {
    a: { H: [92, 54], N: [88, 68], P: [80, 108], eN: [92, 92], hN: [96, 116], kN: [108, 110], fN: [110, 139], kF: [76, 138], fF: [52, 138] },
    b: { H: [94, 68], N: [90, 82], P: [84, 122], eN: [94, 100], hN: [96, 116], kN: [112, 128], fN: [140, 136], kF: [58, 134], fF: [32, 138] },
    props: [{ t: 'pad', at: 'hN', dx: -7, dy: 3, w: 14, h: 21 }],
  },
  'pierna-pie': {
    a: pose({ eF: [86, 50], hF: [74, 56] }),
    b: pose({ eF: [86, 50], hF: [74, 56], kN: [131, 72], fN: [162, 68] }),
    props: [{ t: 'line', p: [68, 20, 68, 140], w: 5 }],
  },
  'cuadriceps-pie': {
    a: pose({ eF: [118, 46], hF: [138, 50], kN: [101, 108], fN: [92, 128], eN: [96, 58], hN: [92, 98] }),
    b: pose({ eF: [118, 46], hF: [138, 50], kN: [100, 110], fN: [84, 84], eN: [94, 58], hN: [86, 82] }),
    props: [{ t: 'line', p: [144, 20, 144, 140], w: 5 }],
  },
  chaturanga: {
    a: { H: [143, 90], N: [130, 94], P: [86, 114], eN: [130, 116], hN: [130, 138], kN: [63, 125], fN: [40, 136] },
    b: { H: [137, 116], N: [124, 118], P: [82, 124], eN: [106, 122], hN: [128, 138], kN: [60, 130], fN: [40, 136] },
    props: [],
  },
};

const JOINTS = ['H', 'N', 'P', 'eN', 'hN', 'eF', 'hF', 'kN', 'fN', 'kF', 'fF'];

function withFar(p) {
  const q = { ...p };
  for (const [far, near] of [['eF', 'eN'], ['hF', 'hN'], ['kF', 'kN'], ['fF', 'fN']]) {
    if (!q[far]) q[far] = [q[near][0] - 3, q[near][1]];
  }
  return q;
}

function lerpPose(a, b, t) {
  const out = {};
  for (const j of JOINTS) out[j] = [a[j][0] + (b[j][0] - a[j][0]) * t, a[j][1] + (b[j][1] - a[j][1]) * t];
  return out;
}

const seg = (a, b, cls) => `<line class="${cls}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`;

function propsMarkup(def, j) {
  return def.props.map((p) => {
    const at = p.at ? j[p.at] : null;
    switch (p.t) {
      case 'line': return `<line class="eq" stroke-width="${p.w}" x1="${p.p[0]}" y1="${p.p[1]}" x2="${p.p[2]}" y2="${p.p[3]}"/>`;
      case 'db': return `<g class="db"><line x1="${at[0] - 8}" y1="${at[1]}" x2="${at[0] + 8}" y2="${at[1]}"/><rect x="${at[0] - 11}" y="${at[1] - 5}" width="5" height="10" rx="1.5"/><rect x="${at[0] + 6}" y="${at[1] - 5}" width="5" height="10" rx="1.5"/></g>`;
      case 'dbv': return `<g class="db"><line x1="${at[0]}" y1="${at[1] - 8}" x2="${at[0]}" y2="${at[1] + 8}"/><rect x="${at[0] - 5}" y="${at[1] - 12}" width="10" height="5" rx="1.5"/><rect x="${at[0] - 5}" y="${at[1] + 7}" width="10" height="5" rx="1.5"/></g>`;
      case 'cable': return `<line class="cable" x1="${p.from[0]}" y1="${p.from[1]}" x2="${at[0]}" y2="${at[1]}"/><circle class="eq-fill" cx="${p.from[0]}" cy="${p.from[1]}" r="4"/>`;
      case 'bar': return `<line class="eq" stroke-width="5" x1="${at[0] - 14}" y1="${at[1]}" x2="${at[0] + 14}" y2="${at[1]}"/>`;
      case 'plate': return `<circle class="plate" cx="${at[0] + (p.dx || 0)}" cy="${at[1] + (p.dy || 0)}" r="${p.r}"/>`;
      case 'plateLine': return `<line class="eq" stroke-width="6" x1="${at[0] - 9}" y1="${at[1] - 11}" x2="${at[0] + 9}" y2="${at[1] + 11}"/>`;
      case 'pad': return `<rect class="eq-fill" x="${at[0] + p.dx}" y="${at[1] + p.dy}" width="${p.w}" height="${p.h}" rx="3"/>`;
      default: return '';
    }
  }).join('');
}

function figureMarkup(def, j) {
  const foot = (f) => (def.front ? '' : `<line x1="${f[0].toFixed(1)}" y1="${f[1].toFixed(1)}" x2="${(f[0] + 9).toFixed(1)}" y2="${f[1].toFixed(1)}"/>`);
  return `<g class="far">${seg(j.N, j.eF, '')}${seg(j.eF, j.hF, '')}${seg(j.P, j.kF, '')}${seg(j.kF, j.fF, '')}${foot(j.fF)}</g>
    <g class="near">${seg(j.N, j.P, 'torso')}${seg(j.P, j.kN, '')}${seg(j.kN, j.fN, '')}${foot(j.fN)}${seg(j.N, j.eN, '')}${seg(j.eN, j.hN, '')}</g>
    <circle class="head" cx="${j.H[0].toFixed(1)}" cy="${j.H[1].toFixed(1)}" r="9"/>
    ${propsMarkup(def, j)}`;
}

// Encuadre ajustado a lo que ocupan la figura (en ambas posiciones) y el equipamiento fijo.
function frame(def, a, b) {
  const xs = [], ys = [141];
  for (const p of [a, b]) for (const j of JOINTS) { xs.push(p[j][0]); ys.push(p[j][1]); }
  for (const p of def.props) {
    if (p.p) { xs.push(p.p[0], p.p[2]); ys.push(p.p[1], p.p[3]); }
    if (p.from) { xs.push(p.from[0]); ys.push(p.from[1]); }
  }
  const top = Math.min(...ys) - 16;
  const h = 146 - top;
  let x0 = Math.min(...xs) - 16, w = Math.max(...xs) + 18 - x0;
  if (w < h * 1.25) { x0 -= (h * 1.25 - w) / 2; w = h * 1.25; }
  return { x0, top, w, h };
}

// SVG estático (posición final). Con `ghost`, dibuja también la inicial difuminada.
function exerciseFigure(id, { ghost = false } = {}) {
  const def = POSES[id];
  if (!def) return '';
  const a = withFar(def.a), b = withFar(def.b);
  const f = frame(def, a, b);
  return `<svg class="fig" viewBox="${f.x0.toFixed(1)} ${f.top.toFixed(1)} ${f.w.toFixed(1)} ${f.h.toFixed(1)}" aria-hidden="true" data-fig="${id}">
    <line class="ground" x1="${f.x0 + 4}" y1="141" x2="${f.x0 + f.w - 4}" y2="141"/>
    ${ghost ? `<g class="ghost">${figureMarkup(def, a)}</g>` : ''}
    <g class="pose">${figureMarkup(def, b)}</g>
  </svg>`;
}

// Anima una figura entre las dos posiciones mientras siga en la página.
function animateFigure(svg) {
  const def = POSES[svg.dataset.fig];
  if (!def || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = withFar(def.a), b = withFar(def.b);
  const g = svg.querySelector('.pose');
  const ghost = svg.querySelector('.ghost');
  if (ghost) ghost.remove();
  const CYCLE = 3200;
  const start = performance.now();
  const ease = (x) => (1 - Math.cos(Math.PI * x)) / 2;
  function step(now) {
    if (!svg.isConnected) return;
    const t = ((now - start) % CYCLE) / CYCLE;
    // pausa en a, sube, pausa en b, baja
    const k = t < 0.15 ? 0 : t < 0.5 ? ease((t - 0.15) / 0.35) : t < 0.65 ? 1 : 1 - ease((t - 0.65) / 0.35);
    g.innerHTML = figureMarkup(def, lerpPose(a, b, k));
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ---------- Mapa muscular ----------
// Formas de la mitad izquierda de cada figura, centradas en x=0; se reflejan para la derecha.
const BODY_FRONT = [
  ['pecho', 8, 46, 9, 7, 0], ['hombros', 19, 38, 7, 6, 0], ['biceps', 23, 56, 4.5, 10, -10],
  ['antebrazos', 27, 82, 4, 11, -8], ['abdomen', 4.5, 72, 4, 15, 0], ['oblicuos', 13, 72, 3.5, 11, 0],
  ['cuadriceps', 10, 122, 7, 19, 3], ['aductores', 3.5, 114, 2.8, 11, 0], ['gemelos', 10, 160, 4, 11, 0],
  ['flexores', 12, 97, 4, 6, -35],
];
const BODY_BACK = [
  ['trapecio', 7, 38, 8, 8, -20], ['hombrosPost', 19, 39, 7, 6, 0], ['triceps', 23, 56, 4.5, 10, -10],
  ['antebrazos', 27, 82, 4, 11, -8], ['espaldaMedia', 7, 52, 6, 7, 0], ['dorsal', 14, 62, 6, 13, 12],
  ['lumbar', 5, 82, 4.5, 7, 0], ['gluteos', 9, 100, 9, 9, 0], ['isquios', 10, 126, 6.5, 16, 3],
  ['gemelos', 10, 158, 5, 12, 0],
];

function silhouette(cx) {
  const cap = (x1, y1, x2, y2, w) => `<line class="body" stroke-width="${w}" x1="${cx + x1}" y1="${y1}" x2="${cx + x2}" y2="${y2}"/>`;
  let s = `<circle class="body-fill" cx="${cx}" cy="16" r="10"/>`;
  s += cap(0, 26, 0, 30, 8);
  s += `<path class="body-fill" d="M${cx - 22} 34 Q${cx} 28 ${cx + 22} 34 L${cx + 17} 76 L${cx + 18} 98 L${cx - 18} 98 L${cx - 17} 76 Z"/>`;
  for (const sgn of [-1, 1]) {
    s += cap(sgn * 21, 38, sgn * 25, 66, 11) + cap(sgn * 25, 66, sgn * 29, 96, 9);
    s += cap(sgn * 10, 100, sgn * 10, 142, 15) + cap(sgn * 10, 142, sgn * 10, 182, 11);
  }
  return s;
}

function muscleShapes(list, cx, prim, sec, alt) {
  return list.map(([id, x, y, rx, ry, rot]) => {
    const cls = prim.includes(id) ? 'm prim' : alt.includes(id) ? 'm alt' : sec.includes(id) ? 'm sec' : 'm';
    return [-1, 1].map((sgn) => `<ellipse class="${cls}" cx="${cx + sgn * x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${sgn * rot} ${cx + sgn * x} ${y})"/>`).join('');
  }).join('');
}

// prim/sec: principal y secundario; alt: segundo color (en estiramientos, lo que se fortalece).
function bodyMap(prim = [], sec = [], alt = []) {
  return `<svg class="bodymap" viewBox="0 0 220 200" role="img" aria-label="Músculos trabajados">
    ${silhouette(55)}${muscleShapes(BODY_FRONT, 55, prim, sec, alt)}
    ${silhouette(165)}${muscleShapes(BODY_BACK, 165, prim, sec, alt)}
    <text x="55" y="198" text-anchor="middle">Frente</text>
    <text x="165" y="198" text-anchor="middle">Espalda</text>
  </svg>`;
}
