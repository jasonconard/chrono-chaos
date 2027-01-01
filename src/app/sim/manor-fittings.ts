/**
 * Les meubles de la Villa Sépulcre : ce qui arrête un corps ou une balle, et la pièce de décor
 * qui remplit chaque boîte (design/manor/, par son nom). Une seule liste pour les deux.
 */
type Point = readonly [x: number, y: number, z: number];
type Box = readonly [min: Point, max: Point];

export interface Fitting {
  /** La pièce de décor, dans design/manor/pieces.json */
  readonly piece: string;
  readonly min: Point;
  readonly max: Point;
  /** Vers où il regarde (degrés) : 0 au sud, 90 à l'est, 180 au nord, 270 à l'ouest */
  readonly turn: number;
  /** Ses parties pleines, s'il est ouvert ; sans elles, il est plein */
  readonly parts?: readonly Box[];
}

/** Le labo et l'étage, comme dans manor.ts */
const [L, U] = [-3.4, 3.8];

const put = (
  piece: string,
  min: Point,
  max: Point,
  turn = 0,
  parts?: readonly Box[],
): Fitting => ({ piece, min, max, turn, ...(parts ? { parts } : {}) });

/** Un plateau sur des pieds : on tire dessous, à partir de la hauteur `from` */
const raised = (
  piece: string,
  min: Point,
  max: Point,
  turn: number,
  from: number,
): Fitting => put(piece, min, max, turn, [[[min[0], from, min[2]], max]]);

/** Une partie pleine, au milieu du meuble : il regarde le sud, le sol est à 0 */
type Slice = readonly [
  ...[x0: number, x1: number, y0: number, y1: number],
  ...[z0: number, z1: number],
];

/** Un meuble élancé : les balles ne s'arrêtent que sur ses parties pleines */
const slim = (
  piece: string,
  min: Point,
  max: Point,
  turn: number,
  slices: readonly Slice[],
): Fitting => {
  const [cx, cz] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
  // (des quarts de tour seulement)
  const [c, s] = [[1, 0, -1, 0][turn / 90]!, [0, 1, 0, -1][turn / 90]!];
  const keep = (v: number, k: 0 | 1 | 2) =>
    Math.min(max[k], Math.max(min[k], v));
  const parts = slices.map(([x0, x1, y0, y1, z0, z1]): Box => {
    const [ax, bx] = [cx + x0 * c + z0 * s, cx + x1 * c + z1 * s];
    const [az, bz] = [cz - x0 * s + z0 * c, cz - x1 * s + z1 * c];
    return [
      [
        ...[keep(Math.min(ax, bx), 0), keep(min[1] + y0, 1)],
        keep(Math.min(az, bz), 2),
      ] as unknown as Point,
      [
        ...[keep(Math.max(ax, bx), 0), keep(min[1] + y1, 1)],
        keep(Math.max(az, bz), 2),
      ] as unknown as Point,
    ];
  });
  return put(piece, min, max, turn, parts);
};

/** Ce qu'il y a de plein dans chaque meuble élancé (design/manor/salons.py, dehors.py) */
const SHAPES = {
  // Le socle, les jambes, le torse et les bras, le heaume
  armure: [
    [-0.4, 0.4, 0, 0.2, -0.4, 0.4],
    [-0.22, 0.22, 0.2, 0.9, -0.12, 0.2],
    [-0.36, 0.36, 0.9, 1.55, -0.24, 0.24],
    [-0.15, 0.15, 1.55, 1.95, -0.14, 0.16],
  ],
  // La colonne, son chapiteau, les épaules, la tête
  buste: [
    [-0.25, 0.25, 0, 0.1, -0.25, 0.25],
    [-0.18, 0.18, 0.1, 1.05, -0.18, 0.18],
    [-0.23, 0.23, 1.05, 1.14, -0.23, 0.23],
    [-0.19, 0.19, 1.14, 1.4, -0.19, 0.19],
    [-0.13, 0.13, 1.4, 1.7, -0.13, 0.13],
  ],
  // Trois chaises : l'assise et le dossier
  concert: [-0.72, 0, 0.72].flatMap((x): Slice[] => [
    [x - 0.21, x + 0.21, 0.38, 0.5, -0.18, 0.24],
    [x - 0.21, x + 0.21, 0.62, 1.06, -0.21, -0.15],
  ]),
  banc: [
    [-1, 1, 0.08, 0.53, -0.3, 0.3],
    [-1, 1, 0.53, 0.9, -0.3, -0.12],
  ],
  // Les accoudoirs, puis le dossier
  fauteuil: [
    [-0.45, 0.45, 0.1, 0.62, -0.45, 0.45],
    [-0.45, 0.45, 0.62, 1.2, -0.45, -0.16],
  ],
  globe: [
    [-0.34, 0.34, 0, 0.07, -0.34, 0.34],
    [-0.34, 0.34, 0.42, 1.14, -0.34, 0.34],
  ],
  lutrin: [
    [-0.35, 0.35, 0, 0.08, -0.3, 0.3],
    [-0.1, 0.1, 0.08, 0.85, -0.1, 0.1],
    [-0.35, 0.35, 0.85, 1.25, -0.3, 0.3],
  ],
  gramophone: [
    [-0.35, 0.35, 0, 0.85, -0.35, 0.35],
    [-0.1, 0.34, 0.95, 1.5, -0.2, 0.34],
  ],
  harpe: [
    [-0.5, 0.5, 0, 0.12, -0.2, 0.2],
    [-0.5, -0.22, 0.12, 0.8, -0.13, 0.13],
    [-0.3, -0.02, 0.8, 1.35, -0.1, 0.1],
    [0.34, 0.47, 0.12, 1.75, -0.06, 0.06],
    [-0.06, 0.34, 1.35, 1.65, -0.06, 0.06],
  ],
  contrebasse: [
    [-0.31, 0.31, 0.08, 1.1, -0.24, 0.16],
    [-0.07, 0.07, 1.1, 1.9, -0.3, 0.1],
  ],
  television: [[-0.5, 0.5, 0.34, 1.05, -0.4, 0.4]],
  planetaire: [
    [-0.4, 0.4, 0, 0.08, -0.4, 0.4],
    [-0.07, 0.07, 0.08, 0.62, -0.07, 0.07],
    [-0.46, 0.46, 0.62, 0.76, -0.46, 0.46],
    [-0.14, 0.14, 0.95, 1.25, -0.14, 0.14],
  ],
  "plante-geante": [
    [-0.48, 0.48, 0, 0.55, -0.48, 0.48],
    [-0.1, 0.1, 0.55, 1.5, -0.1, 0.1],
  ],
  // La dalle, puis son arrondi
  tombe: [
    [-0.6, 0.6, 0, 0.1, -0.2, 0.2],
    [-0.55, 0.55, 0.1, 0.9, -0.13, 0.13],
    [-0.34, 0.34, 0.9, 1.17, -0.13, 0.13],
  ],
  "arbre-mort": [
    [-0.3, 0.3, 0, 0.35, -0.3, 0.3],
    [-0.22, 0.22, 0.35, 1.4, -0.22, 0.22],
    [-0.17, 0.17, 1.4, 4, -0.17, 0.17],
  ],
  // Le pied, le fût, la lanterne
  lampadaire: [
    [-0.2, 0.2, 0, 0.12, -0.2, 0.2],
    [-0.1, 0.1, 0.12, 0.6, -0.1, 0.1],
    [-0.05, 0.05, 0.6, 2.54, -0.05, 0.05],
    [-0.18, 0.18, 2.54, 3.2, -0.18, 0.18],
  ],
  statue: [
    [-0.4, 0.4, 0, 0.7, -0.4, 0.4],
    [-0.3, 0.3, 0.7, 1.3, -0.3, 0.3],
    [-0.26, 0.36, 1.3, 2.28, -0.24, 0.36],
  ],
  // Le pot ; à travers le feuillage, on tire
  "grand-pot": [[-0.26, 0.26, 0, 0.46, -0.26, 0.26]],
  paravent: [[-0.85, 0.85, 0.1, 1.7, -0.05, 0.05]],
  // La caisse, au-dessus des roues
  wagonnet: [[-0.7, 0.7, 0.28, 0.95, -0.45, 0.45]],
  "porte-manteau": [
    [-0.25, 0.25, 0, 0.08, -0.25, 0.25],
    [-0.04, 0.04, 0.08, 1.85, -0.04, 0.04],
  ],
} satisfies Record<string, readonly Slice[]>;

/** Le même meuble dans les deux ailes, l'un en face de l'autre */
const both = (one: Fitting): Fitting[] => [
  one,
  {
    ...one,
    min: [-one.max[0], one.min[1], one.min[2]],
    max: [-one.min[0], one.max[1], one.max[2]],
    ...(one.parts && {
      parts: one.parts.map(([low, high]): Box => [
        [-high[0], low[1], low[2]],
        [-low[0], high[1], high[2]],
      ]),
    }),
    turn: (360 - one.turn) % 360,
  },
];

const HALL: readonly Fitting[] = [
  ...both(
    slim("armure", [1.9, 0, -12.95], [2.6, 2.1, -12.35], 0, SHAPES.armure),
  ),
  put("horloge-parquet", [-6.6, 0, -12.95], [-5.9, 2.4, -12.45]),
  put("console", [5.4, 0, -12.95], [6.8, 0.85, -12.5]),
];

const DINING: readonly Fitting[] = [
  // (la boîte comprend les chaises, rentrées sous la table)
  put("table-banquet", [-21.9, 0, -3.35], [-10.6, 1.1, -0.45], 0, [
    [
      [-21.5, 0.83, -3],
      [-11, 0.95, -0.8],
    ],
    ...[-19.9, -16.25, -12.6].map((x): Box => [
      [x - 0.25, 0, -2.4],
      [x + 0.25, 0.83, -1.4],
    ]),
  ]),
  put("cheminee", [-25.6, 0, -3.6], [-24.95, 3.4, -0.4], 90),
  put("buffet", [-17.2, 0, -7.4], [-14.8, 1, -6.85]),
  put("vaisselier", [-9.6, 0, -7.4], [-7.8, 2.2, -6.9]),
  put("horloge-parquet", [-25.5, 0, 3.05], [-24.8, 2.3, 3.55], 180),
  put("desserte", [-14.6, 0, 3], [-13.2, 0.9, 3.55], 180),
];

const LIBRARY: readonly Fitting[] = [
  put("rayonnage", [10, 0, -4.6], [14.6, 2.6, -3.8]),
  put("rayonnage", [10, 0, -0.6], [14.6, 2.6, 0.2]),
  put("rayonnage", [17.4, 0, -4.6], [21, 2.6, -3.8]),
  put("bibliotheque-murale", [7.9, 0, -7.4], [18.9, 2.9, -7.05]),
  put("cheminee", [7.4, 0, -4.4], [8.05, 3.4, -1.4], 90),
  raised("table-lecture", [16.4, 0, -1.9], [18.2, 0.8, -0.5], 0, 0.7),
  slim("fauteuil", [20.2, 0, -2.6], [21.1, 1.1, -1.7], 270, SHAPES.fauteuil),
  slim("fauteuil", [20.2, 0, -0.9], [21.1, 1.1, 0], 270, SHAPES.fauteuil),
  slim("globe", [13.9, 0, 2.7], [14.7, 1.2, 3.5], 180, SHAPES.globe),
  slim("lutrin", [18.9, 0, 2.95], [19.6, 1.25, 3.5], 180, SHAPES.lutrin),
];

const NORTH: readonly Fitting[] = [
  // Le salon de musique
  put("piano", [-13.4, 0, -15.6], [-11, 1.3, -13.8]),
  put("tabouret-piano", [-12.5, 0, -13.7], [-11.9, 0.5, -13.3]),
  put("canape", [-15.4, 0, -11.95], [-13.1, 0.9, -11.05], 180),
  slim(
    "gramophone",
    [-15.55, 0, -18.2],
    [-14.85, 1.5, -17.5],
    90,
    SHAPES.gramophone,
  ),
  slim("harpe", [-9.9, 0, -18.3], [-8.9, 1.8, -17.7], 0, SHAPES.harpe),
  slim(
    "chaises-concert",
    [-9.7, 0, -12.2],
    [-7.7, 1, -11.5],
    180,
    SHAPES.concert,
  ),
  slim(
    "contrebasse",
    [-8.2, 0, -14.1],
    [-7.5, 1.9, -13.4],
    270,
    SHAPES.contrebasse,
  ),
  // Les trophées : la bête empaillée sur son socle, et ce qu'on n'aurait pas dû chasser
  put("bete-empaillee", [9.6, 0, -15.9], [12, 2.3, -14.1], 180, [
    [
      [9.6, 0, -15.9],
      [12, 0.5, -14.1],
    ],
    [
      [10.2, 0.5, -15.4],
      [11.4, 2.3, -14.6],
    ],
  ]),
  put("vitrine", [7.45, 0, -14.2], [7.95, 1.9, -12.2], 90),
  put("vitrine", [15.05, 0, -17.6], [15.55, 1.9, -15.4], 270),
  put("canape", [13.4, 0, -11.95], [15.5, 0.9, -11.05], 180),
  // Le bureau
  put("bureau", [20, 0, -17.6], [23.4, 0.95, -15.8]),
  slim("fauteuil", [21.2, 0, -18.8], [22.1, 1.2, -17.9], 0, SHAPES.fauteuil),
  slim("fauteuil", [21.2, 0, -14.8], [22.1, 1.1, -13.9], 180, SHAPES.fauteuil),
  slim(
    "porte-manteau",
    ...([[19.5, 0, -21.5], [20, 1.9, -21], 0] as const),
    SHAPES["porte-manteau"],
  ),
  put("bibliotheque-murale", [20.6, 0, -21.6], [25.5, 2.6, -21.2]),
  put("classeur", [25.05, 0, -17], [25.6, 1.35, -15], 270),
  put("coffre-fort", [24.7, 0, -19.6], [25.55, 1.1, -18.7], 270),
  // La cuisine
  put("ilot", [-21.8, 0, -17], [-20.2, 0.95, -13.4]),
  put("fourneau", [-18.3, 0, -11.9], [-16.05, 0.95, -11.05], 180),
  put("frigo", [-25.5, 0, -11.95], [-24.6, 1.9, -11.05], 180),
  put("evier", [-24.5, 0, -11.75], [-22.5, 0.95, -11.05], 180),
  put("garde-corps", [-23.4, 0, -19.4], [-23.3, 0.9, -13.3], 0, []),
  put("garde-corps", [-25.6, 0, -13.4], [-23.4, 0.9, -13.3], 0, []),
  // Le couloir du nord, sous le regard des fenêtres
  ...both(put("console", [6, 0, -19.2], [8, 0.85, -18.8], 180)),
  ...both(
    slim("buste", [3.4, 0, -19.35], [3.9, 1.7, -18.85], 180, SHAPES.buste),
  ),
  ...both(
    slim("armure", [10.4, 0, -19.4], [11, 2.1, -18.85], 180, SHAPES.armure),
  ),
  put("fauteuil-roulant", [-15.5, 0, -19.7], [-14.75, 1, -18.9], 90),
  // Les couloirs des ailes
  ...both(put("console", [15.8, 0, -8.2], [17.6, 0.85, -7.8], 180)),
  ...both(slim("banc", [9.6, 0, -8.25], [11.4, 0.9, -7.8], 180, SHAPES.banc)),
  ...both(put("radiateur", [16.4, 0, -10.6], [17.8, 0.9, -10.35])),
];

const UPSTAIRS: readonly Fitting[] = [
  // La chambre bleue
  put("lit-baldaquin", [-25.55, U, -8.8], [-23.3, U + 2.2, -6.6], 90, [
    [
      [-25.55, U + 0.25, -8.8],
      [-23.3, U + 0.65, -6.6],
    ],
  ]),
  put("armoire", [-18.6, U, -9.35], [-16.7, U + 2.2, -8.75]),
  put("coiffeuse", [-20.6, U, 2.95], [-19.1, U + 0.8, 3.55], 180),
  put("malle", [-25.5, U, -1.7], [-24.7, U + 0.55, -0.3], 90),
  // La chambre rouge
  put("lit-rond", [-9.9, U, -6.7], [-7.45, U + 0.55, -4.2], 270),
  put("armoire", [-16.15, U, -8.2], [-15.55, U + 2.2, -6.2], 90),
  put("meridienne", [-15.9, U, 1.5], [-14, U + 0.8, 2.4]),
  slim(
    "television",
    [-8.1, U, -1.7],
    [-7.45, U + 1.05, -0.7],
    270,
    SHAPES.television,
  ),
  put("coiffeuse", [-9.4, U, 2.95], [-7.9, U + 0.8, 3.55], 180),
  // La chambre verte
  put("lit", [7.45, U, -6.3], [9.7, U + 0.6, -4.3], 90),
  put("armoire", [14, U, -9.35], [15.9, U + 2.2, -8.75]),
  raised(
    ...(["table-botanique", [14.9, U, 0.4], [16.15, U + 0.85, 2.6]] as const),
    ...([270, U + 0.72] as const),
  ),
  slim(
    "plante-geante",
    [7.6, U, -1.7],
    [8.6, U + 1.9, -0.7],
    0,
    SHAPES["plante-geante"],
  ),
  // La chambre du maître
  put("lit-cercueil", [23.2, U, -6.7], [25.55, U + 0.8, -4.2], 270),
  put("armoire", [16.7, U, -9.35], [18.6, U + 2.2, -8.75]),
  put("rocking-chair", [18, U, 1.3], [18.9, U + 1.2, 2.5], 0, []),
  put("secretaire", [20.2, U, 2.95], [21.8, U + 1.3, 3.55], 180),
  put("malle", [24.7, U, -2.5], [25.5, U + 0.55, -1.1], 270),
  // La chambre d'enfant
  put("lit-enfant", [-20.25, U, -21.5], [-19.05, U + 0.6, -19.4]),
  put("maison-poupee", [-25.5, U, -18], [-24.5, U + 1.35, -16.4], 90),
  put("cheval-bascule", [-25.3, U, -21.3], [-24.1, U + 1.1, -20.6], 90),
  // La salle de bains
  put("baignoire", [-15.7, U, -17.6], [-14.75, U + 0.65, -15.6], 90),
  put("douche", [-15.75, U, -21.55], [-14.6, U + 2.1, -20.4], 0, []),
  put("toilettes", [-8.6, U, -21.5], [-8, U + 0.95, -20.8]),
  put("lavabos", [-10, U, -13.6], [-7.9, U + 0.9, -13.05], 180),
  // (le canard de garde, un paravent, le ballon d'eau chaude, qui n'en donne plus)
  put("canard", [-12.6, U, -17.7], [-11.3, U + 1.2, -16.5], 0, [
    [
      [-12.5, U, -17.6],
      [-11.4, U + 0.7, -16.6],
    ],
    [
      [-12.25, U + 0.7, -17.1],
      [-11.65, U + 1.2, -16.5],
    ],
  ]),
  slim(
    ...(["paravent", [-14.9, U, -15.15], [-13.2, U + 1.75, -14.8], 0] as const),
    SHAPES.paravent,
  ),
  put("chauffe-eau", [-8.05, U, -20.2], [-7.4, U + 2.1, -19.55], 270),
  // La lingerie
  put("machines-laver", [7.6, U, -21.55], [11, U + 0.95, -20.85]),
  raised(
    ...([
      "planche-repasser",
      [10.2, U, -18.2],
      [11.7, U + 0.95, -17.7],
    ] as const),
    ...([0, U + 0.85] as const),
  ),
  put("etagere-linge", [15.25, U, -20.8], [15.75, U + 2, -17.6], 270),
  put("calandre", [13.6, U, -13.65], [15.4, U + 1.1, -13.05], 180),
  // L'observatoire
  put("telescope", [21.4, U, -18.2], [23.2, U + 2.6, -16.2], 0, [
    [
      [21.9, U, -17.6],
      [22.7, U + 1.1, -16.8],
    ],
  ]),
  slim(
    "planetaire",
    [19.2, U, -21.4],
    [20.2, U + 1.3, -20.4],
    0,
    SHAPES.planetaire,
  ),
  put("table-cartes", [24.7, U, -19.8], [25.55, U + 0.85, -17.6], 270),
  put("bibliotheque-murale", [19.05, U, -16.6], [19.4, U + 2.4, -13.6], 90),
  // La salle aux horloges
  put("grande-horloge", [-1.5, U, -21.55], [1.5, U + 3.2, -20.9]),
  ...both(put("horloge-parquet", [2, U, -21.55], [2.7, U + 2.4, -21.05])),
  put("horloge-parquet", [-6.6, U, -13.95], [-5.9, U + 2.3, -13.45], 180),
  put("horloge-parquet", [-4.9, U, -13.95], [-4.2, U + 2.4, -13.45], 180),
  put("etabli-horloger", [4.2, U, -14.15], [6.6, U + 0.9, -13.45], 180),
  put("sablier-geant", [2.6, U, -18.8], [4.2, U + 2.3, -17.2]),
];

const BELOW: readonly Fitting[] = [
  // La cave
  put("casier-vin", [-22.8, L, -7.95], [-17.8, L + 2.2, -7.45], 180),
  put("foudres", [-21.8, L, -13.35], [-17.4, L + 1.9, -12.1]),
  put("caisses-vin", [-15.4, L, -13.3], [-14.2, L + 1, -12.2]),
  // Le tunnel : un wagonnet garé là, des caisses au bout (on passe à côté)
  slim(
    "wagonnet",
    ...([[-4, L, -11.55], [-2.6, L + 1, -10.7], 0] as const),
    SHAPES.wagonnet,
  ),
  put("caisses-vin", [-7.6, L, -9.75], [-6.4, L + 0.95, -9.05], 180),
  // Les cuves
  put("paillasse", [8.4, L, -12.4], [12.6, L + 1, -10.8]),
  put("cuves", [9.6, L, -16.95], [13, L + 2.5, -15.7]),
  put("cuves", [6.4, L, -6.1], [10.6, L + 2.5, -4.85], 180),
  put("alambic", [5.7, L, -16.8], [6.6, L + 1.7, -14.4], 90),
  // Le labo
  put("machine", [18, L, -13.6], [20, L + 2.4, -11.6]),
  put("ordinateur", [15.85, L, -12.9], [16.45, L + 2.1, -10], 90),
  raised(
    ...([
      "table-operation",
      [20.6, L, -16.7],
      [22.6, L + 0.95, -15.7],
    ] as const),
    ...([0, L + 0.8] as const),
  ),
  put("etagere-bocaux", [25.1, L, -12.4], [25.57, L + 2.2, -7.4], 270),
  put("cage-hamster", [16.4, L, -5.9], [18.4, L + 2, -4.85], 180),
  // La crypte
  put("sarcophage", [23.4, 0, 14.6], [25, 0.95, 18]),
];

const OUTSIDE: readonly Fitting[] = [
  put("fontaine", [-2.6, 0, 11.4], [2.6, 0.9, 16.6]),
  put("fontaine-statue", [-0.7, 0.9, 13.3], [0.7, 3, 14.7]),
  // (la berline en panne : son modèle est dans design/vehicles)
  put("voiture", [-10.56, 0, 18.6], [-9.28, 1, 20.6]),
  put("voiture", [-9.28, 0, 18.6], [-7.2, 1.4, 20.6]),
  put("voiture", [-7.2, 0, 18.6], [-5.64, 1, 20.6]),
  put("haie", [-13, 0, 9.6], [-7, 1.2, 10.8]),
  put("haie", [6.4, 0, 9.6], [12.4, 1.2, 10.8]),
  put("etabli-serre", [-28.1, 0, 9.7], [-24.6, 0.95, 11]),
  put("etabli-serre", [-28.1, 0, 19], [-19.4, 0.95, 20.3], 180),
  // (les grands pots, le long des vitres)
  ...(
    [
      [-27.7, 13.6],
      [-27.7, 17.5],
      [-17.7, 12.9],
      [-20.4, 10.1],
    ] as const
  ).map(([x, z]) =>
    slim(
      "grand-pot",
      ...([[x - 0.27, 0, z - 0.27], [x + 0.27, 1.05, z + 0.27], 0] as const),
      SHAPES["grand-pot"],
    ),
  ),
  put("plante-carnivore", [-18.7, 0, 9.9], [-17.6, 2.1, 11.1], 270),
  ...(
    [
      [14, 13],
      [16.4, 15.4],
      [13.6, 18],
      [16.2, 21],
      [28, 10],
    ] as const
  ).map(([x, z]) =>
    slim(
      "tombe",
      [x - 0.6, 0, z - 0.2],
      [x + 0.6, 1.2, z + 0.2],
      0,
      SHAPES.tombe,
    ),
  ),
  ...both(
    slim("lampadaire", [4.9, 0, 7.2], [5.3, 3.2, 7.6], 0, SHAPES.lampadaire),
  ),
  ...both(
    slim("lampadaire", [3.2, 0, 22.8], [3.6, 3.2, 23.2], 0, SHAPES.lampadaire),
  ),
  slim("arbre-mort", [9.7, 0, 17], [10.3, 4, 17.6], 0, SHAPES["arbre-mort"]),
  slim(
    "arbre-mort",
    [-15.2, 0, 21.8],
    [-14.6, 4, 22.4],
    0,
    SHAPES["arbre-mort"],
  ),
  slim("arbre-mort", [-28.9, 0, 5.2], [-28.3, 4, 5.8], 0, SHAPES["arbre-mort"]),
  slim("banc", [10.4, 0, 22.8], [12.4, 0.9, 23.3], 180, SHAPES.banc),
  slim("statue", [20.2, 0, 8.8], [21, 2.3, 9.6], 0, SHAPES.statue),
  // Le jardin du nord
  put("niche", [19.4, 0, -26.5], [21.2, 1.6, -25]),
  put("haie", [0.4, 0, -26.7], [8.4, 1.3, -25.8]),
  put("haie", [-22, 0, -26.7], [-15.4, 1.3, -25.8]),
  slim(
    "arbre-mort",
    [13.6, 0, -25.8],
    [14.2, 4, -25.2],
    0,
    SHAPES["arbre-mort"],
  ),
  slim("arbre-mort", [-28.6, 0, -21.6], [-28, 4, -21], 0, SHAPES["arbre-mort"]),
  put("puits", [25.2, 0, -25.9], [26.9, 1, -24.2]),
];

export const FITTINGS: readonly Fitting[] = [
  ...[...HALL, ...DINING, ...LIBRARY, ...NORTH],
  ...[...UPSTAIRS, ...BELOW, ...OUTSIDE],
];
