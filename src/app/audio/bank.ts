// Fabriqué par tools/make-bank.mjs : ne pas modifier à la main

/** Début et durée dans bank.mp3 (s) */
export type Clip = readonly [at: number, length: number];

export const EFFECTS = {
  shot: [0, 0.6458],
  reload: [0.7658, 0.3025],
  bonk: [1.1883, 0.5175],
  blast: [1.8258, 1.8359],
  splash: [3.7817, 0.5441],
  crash: [4.4459, 2.0931],
  chain: [6.659, 0.2425],
  glass: [7.0214, 0.6165],
} as const satisfies Record<string, Clip>;

export const RELOAD = {
  open: [7.7579, 0.24],
  shells: [8.1179, 0.16],
  insert: [8.3979, 0.26],
} as const satisfies Record<string, Clip>;

export const WHIZZES = [
  [8.7779, 0.52],
  [9.4179, 0.46],
  [9.9979, 0.5],
  [10.6179, 0.59],
] as const satisfies readonly Clip[];

export const BREATHS = {
  shaky: [11.3279, 7.04],
  rough: [18.4879, 7],
  light: [25.6079, 5.2],
  deep: [30.9279, 4.22],
} as const satisfies Record<string, Clip>;

interface Voice {
  readonly hit: readonly Clip[];
  readonly fall: readonly Clip[];
}

export const CRIES = {
  cowboy: {
    hit: [
      [35.2679, 0.766],
      [36.1539, 0.8043],
      [37.0783, 0.5864],
      [37.7846, 1.4413],
      [39.3459, 0.8449],
    ],
    fall: [
      [40.3108, 1.0103],
      [41.4411, 0.9301],
    ],
  },
  rosa: {
    hit: [
      [42.4912, 0.9003],
      [43.5115, 0.8498],
      [44.4812, 0.6911],
      [45.2924, 0.4451],
      [45.8575, 0.6878],
      [46.6653, 0.7529],
    ],
    fall: [
      [47.5382, 0.9261],
      [48.5844, 1.0595],
    ],
  },
  rascasse: {
    hit: [
      [49.7639, 0.7078],
      [50.5916, 0.7673],
      [51.4789, 0.6194],
      [52.2183, 0.6433],
      [52.9816, 0.6129],
    ],
    fall: [
      [53.7144, 0.9346],
      [54.7691, 1.2351],
    ],
  },
  noel: {
    hit: [
      [56.1241, 0.5405],
      [56.7846, 0.7066],
      [57.6112, 0.8268],
      [58.558, 0.5274],
      [59.2054, 0.3836],
      [59.709, 0.6301],
    ],
    fall: [
      [60.459, 0.8309],
      [61.4099, 1.7745],
    ],
  },
  alba: {
    hit: [
      [63.3044, 0.7496],
      [64.1741, 0.807],
      [65.1011, 0.6864],
      [65.9075, 0.558],
    ],
    fall: [
      [66.5855, 0.7481],
      [67.4537, 1.0784],
    ],
  },
  anselme: {
    hit: [
      [68.652, 1.0996],
      [69.8716, 0.519],
      [70.5106, 0.5342],
    ],
    fall: [
      [71.1649, 1.3032],
      [72.5881, 1.2367],
    ],
  },
  johnny: {
    hit: [
      [73.9448, 0.6222],
      [74.687, 0.364],
      [75.171, 0.6006],
      [75.8915, 0.5151],
      [76.5266, 1.1806],
    ],
    fall: [
      [77.8272, 0.9264],
      [78.8736, 1.1016],
    ],
  },
  lady: {
    hit: [
      [80.0952, 0.7168],
      [80.932, 0.4636],
      [81.5156, 0.7586],
      [82.3942, 0.5388],
      [83.053, 0.6778],
    ],
    fall: [
      [83.8507, 1.0092],
      [84.9799, 1.1439],
    ],
  },
  lad: {
    hit: [
      [86.2439, 0.7012],
      [87.0651, 0.6949],
      [87.88, 0.6317],
      [88.6318, 0.401],
      [89.1527, 0.9565],
    ],
    fall: [
      [90.2293, 0.8537],
      [91.203, 1.2214],
    ],
  },
  lass: {
    hit: [
      [92.5444, 0.8951],
      [93.5595, 0.525],
      [94.2045, 0.7401],
      [95.0646, 0.4727],
      [95.6573, 0.6311],
    ],
    fall: [
      [96.4084, 0.7643],
      [97.2928, 1.021],
    ],
  },
} as const satisfies Record<string, Voice>;

interface Groan {
  readonly rale: Clip;
  readonly gag: Clip;
  readonly cri?: Clip;
  /** Dame Rancune : avant de plonger, et quand son masque se fend */
  readonly sanglot?: Clip;
  readonly masque?: Clip;
  /** Veuve Filandre : elle pend et tombe, et trois fois ses ongles */
  readonly chute?: Clip;
  readonly pas1?: Clip;
  readonly pas2?: Clip;
  readonly pas3?: Clip;
}

/** Les morts-vivants : un râle, un gag, et un cri avant d'attaquer */
export const GROANS = {
  suaire: { rale: [98.4337, 1.26], gag: [99.8137, 1.66] },
  compost: {
    rale: [101.5937, 1.26],
    gag: [102.9737, 1.41],
    cri: [104.5037, 1.06],
  },
  canape: {
    rale: [105.6837, 1.26],
    gag: [107.0637, 2.26],
    cri: [109.4437, 0.96],
  },
  rogaton: {
    rale: [110.5237, 1.26],
    gag: [111.9037, 1.76],
    cri: [113.7837, 1.9602],
  },
  demesure: {
    rale: [115.864, 2.06],
    gag: [118.044, 1.76],
    cri: [119.924, 1.26],
  },
  girolle: {
    rale: [121.304, 2.06],
    gag: [123.484, 1.66],
    cri: [125.264, 1.16],
  },
  frisson: {
    rale: [126.544, 2.06],
    gag: [128.724, 1.91],
    cri: [130.754, 1.86],
  },
  personne: {
    rale: [132.734, 1.46],
    gag: [134.314, 1.56],
    cri: [135.9939, 1.86],
  },
  pepin: {
    rale: [137.9739, 1.26],
    gag: [139.3539, 1.66],
    cri: [141.1339, 1.66],
  },
  glouglou: {
    rale: [142.9139, 1.46],
    gag: [144.4939, 1.66],
    cri: [146.2739, 1.66],
  },
  etirette: {
    rale: [148.0539, 1.66],
    gag: [149.8339, 1.66],
    cri: [151.6139, 1.76],
  },
  rancune: {
    rale: [153.4939, 1.9602],
    gag: [155.5742, 2.06],
    cri: [157.7542, 1.46],
    sanglot: [159.3342, 1.66],
    masque: [161.1142, 1.76],
  },
  filandre: {
    rale: [162.9942, 1.56],
    gag: [164.6742, 1.9602],
    cri: [166.7544, 1.56],
    chute: [168.4344, 1.86],
    pas1: [170.4144, 0.38],
    pas2: [170.9144, 0.38],
    pas3: [171.4144, 0.38],
  },
} as const satisfies Record<string, Groan>;

/** Une balle dans la tôle, puis une voiture qui fume, brûle, explose et refroidit */
export const DENTS = [
  [171.9144, 0.5],
  [172.5344, 0.5],
  [173.1544, 0.5],
  [173.7744, 0.5],
] as const satisfies readonly Clip[];

export const CARS = {
  steam: [174.3944, 3.8],
  kindle: [178.3144, 2.3],
  blast: [180.7344, 3.3],
  scrap: [184.1544, 2.1],
  embers: [186.3744, 5.2],
} as const satisfies Record<string, Clip>;

/** Les coups de feu, tous de la même force, et trois coups du fusil à vapeur */
export const GUNS = {
  pump: [191.6944, 1.5],
  sawed: [193.3144, 1.5],
  nine: [194.9344, 0.9],
  burst: [195.9544, 0.3],
  assault: [196.3744, 0.3],
  sniper: [196.7944, 1.88],
  flintlock: [198.7944, 1.3],
  musket: [200.2144, 1.9],
  blunderbuss: [202.2344, 1.9],
} as const satisfies Record<string, Clip>;

export const PUFFS = [
  [204.2544, 1.2],
  [205.5744, 1.2],
  [206.8944, 1.2],
] as const satisfies readonly Clip[];
