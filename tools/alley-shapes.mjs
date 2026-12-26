/**
 * Les objets de Bourbon Alley dont tools/decor-shapes.mjs devine mal la forme : ronds
 * arrêtés au carré, cordons, pieds perdus, ou oubliés parce que la carte d'origine les
 * laisse traverser (un poteau arrête toujours). `disc` et `feet` viennent de lui.
 */
export const alleyShapes = ({ disc, feet }) => {
  const at = (boxes, x, z) =>
    boxes.map(([a, b, c, d, e, f]) => [a + x, b, c + z, d + x, e, f + z]);
  /** Un mât : son pied, puis un poteau de 10 cm, plus gros que le vrai, que l'on sente */
  const mast = (top, foot = 0.1) => ({
    hull: [-foot, 0, -foot, foot, top, foot],
    boxes: [
      [-foot, 0, -foot, foot, 0.1, foot],
      [-0.05, 0.1, -0.05, 0.05, top, 0.05],
    ],
  });
  return {
    "alley/poubelles": {
      hull: [-0.605, 0, -0.6, 0.605, 1.178, 0.6],
      boxes: [
        ...at(disc([0.29, 0.29], [0, 1.09], 2), -0.3, -0.3),
        ...at(disc([0.29, 0.29], [0, 1.09], 2), 0.3, -0.28),
        ...at(disc([0.27, 0.27], [0, 1.17], 2), -0.26, 0.32),
        ...at(disc([0.27, 0.27], [0, 0.7], 2), 0.3, 0.31),
        // (on ne vise pas entre deux poubelles)
        [-0.2, 0, -0.2, 0.2, 0.7, 0.2],
      ],
    },
    "alley/tonneaux": { boxes: [[-0.57, 0, -0.87, 0.57, 1.584, 0.87]] },
    "alley/reverbere": {
      hull: [-0.2, 0, -0.2, 0.2, 4.6, 0.2],
      boxes: [
        [-0.2, 0, -0.2, 0.2, 0.3, 0.2],
        [-0.1, 0.3, -0.1, 0.1, 4, 0.1],
        [-0.24, 4, -0.2, 0.24, 4.67, 0.2],
      ],
    },
    "alley/tabouret-bar": {
      hull: [-0.17, 0, -0.162, 0.17, 0.74, 0.162],
      boxes: [
        [-0.13, 0, -0.13, 0.13, 0.08, 0.13],
        [-0.04, 0.08, -0.04, 0.04, 0.62, 0.04],
        [-0.17, 0.62, -0.162, 0.17, 0.74, 0.162],
      ],
    },
    "alley/bouche-incendie": {
      hull: [-0.2, 0, -0.19, 0.2, 0.8, 0.18],
      boxes: [
        ...disc([0.15, 0.15], [0, 0.72], 2),
        [-0.2, 0.42, -0.07, 0.2, 0.56, 0.07],
      ],
    },
    "alley/table-nappe": {
      hull: [-0.61, 0, -0.61, 0.61, 0.86, 0.61],
      boxes: [
        [-0.2, 0, -0.2, 0.2, 0.55, 0.2],
        [-0.61, 0.55, -0.61, 0.61, 0.86, 0.61],
      ],
    },
    // Un cordon de velours : il arrête les corps, pas les balles
    "alley/file-attente": {
      hull: [-1.27, 0, -0.127, 1.28, 0.95, 0.127],
      boxes: [-1.15, 0, 1.15].flatMap((x) => [
        [x - 0.12, 0, -0.12, x + 0.12, 0.06, 0.12],
        [x - 0.03, 0.06, -0.03, x + 0.03, 0.95, 0.03],
      ]),
    },
    "alley/micro": mast(1.41, 0.15),
    // Ses haubans arrêtent les corps
    "alley/antenne": {
      ...mast(2.6, 0.12),
      hull: [-0.4, 0, -0.45, 0.4, 2.6, 0.25],
    },
    "alley/girouette-chat": mast(1.9, 0.07),
    "alley/parasol": mast(2.1, 0.2),
    "alley/mitrons": { boxes: [[-0.56, 0, -0.155, 0.56, 0.6, 0.155]] },
    "alley/tourelle": { boxes: disc([0.22, 0.22], [0, 0.42], 2) },
    "alley/aeration": { boxes: disc([0.2, 0.2], [0, 0.34], 2) },
    "alley/caisse-poisson": { boxes: [[-0.34, 0, -0.23, 0.34, 0.36, 0.23]] },
    "alley/chat": { boxes: [[-0.15, 0, -0.18, 0.15, 0.56, 0.14]] },
    "alley/pancarte": {
      hull: [-0.62, 0, -0.04, 0.62, 1.7, 0.04],
      boxes: [
        ...[-0.53, 0.47].map((x) => [x, 0, -0.03, x + 0.06, 1.7, 0.03]),
        [-0.62, 0.95, -0.04, 0.62, 1.59, 0.04],
      ],
    },
  };
};
/** Ceux que la bibliothèque laisse traverser, ou n'a pas */
export const ALLEY_MADE = [
  ...["antenne", "girouette-chat", "parasol", "mitrons", "tourelle"],
  ...["aeration", "caisse-poisson", "chat", "pancarte"],
];
