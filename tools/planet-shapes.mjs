/**
 * Les objets de la Planète K dont tools/decor-shapes.mjs devine mal la forme : arrondis,
 * coupés plus courts que sur la carte, ou oubliés parce qu'elle les laisse traverser
 * (un poteau arrête toujours). `disc` vient de lui.
 */
export const planetShapes = ({ disc }) => {
  /** Un mât : son pied, puis un poteau de 10 cm, plus gros que le vrai, que l'on sente */
  const mast = (top, foot = 0.1) => ({
    hull: [-foot, 0, -foot, foot, top, foot],
    boxes: [
      [-foot, 0, -foot, foot, 0.1, foot],
      [-0.05, 0.1, -0.05, 0.05, top, 0.05],
    ],
  });
  return {
    // Deux mètres de sacs, à mettre bout à bout
    "planet/sacs": { boxes: [[-1, 0, -0.2, 1, 0.83, 0.2]] },
    "planet/reacteur": {
      hull: [-0.88, 0, -1.36, 0.88, 3.3, 1.4],
      boxes: [
        [-0.88, 0, -1.3, 0.88, 1.16, 1.3],
        [-0.55, 1.16, -1.05, 0.55, 2.3, 1.05],
        [-0.75, 2.3, -1.3, 0.75, 3.3, 1.3],
      ],
    },
    "planet/ratelier": { boxes: [[-0.35, 0, -1.5, 0.3, 1.9, 1.5]] },
    "planet/cocon": {
      hull: [-0.7, 0, -0.63, 0.7, 1.47, 0.63],
      boxes: [
        [-0.68, 0, -0.6, 0.68, 1.1, 0.6],
        [-0.46, 1.1, -0.5, 0.46, 1.47, 0.5],
      ],
    },
    "planet/herisson": {
      hull: [-0.6, 0, -0.6, 0.6, 1.1, 0.6],
      boxes: [
        [-0.6, 0, -0.12, 0.6, 0.6, 0.12],
        [-0.12, 0, -0.6, 0.12, 0.6, 0.6],
        [-0.2, 0.6, -0.2, 0.2, 0.75, 0.2],
      ],
    },
    // On ne passe pas, mais on tire à travers
    "planet/barbeles": {
      hull: [-2.53, 0, -0.29, 2.53, 1.1, 0.29],
      boxes: [-2.5, 0, 2.5].map((x) => [
        ...[x === -2.5 ? -2.53 : x === 0 ? -0.05 : 2.43, 0, -0.05],
        ...[x === -2.5 ? -2.43 : x === 0 ? 0.05 : 2.53, 1.1, 0.05],
      ]),
    },
    "planet/tuyaux": {
      hull: [-0.42, 0, -0.36, 0.36, 1.88, 0.36],
      boxes: [
        [-0.32, 0, -0.26, 0.26, 1.2, 0.26],
        [-0.42, 1.2, -0.36, 0.36, 1.88, 0.36],
      ],
    },
    // Ses haubans arrêtent les corps
    "planet/mat": {
      ...mast(3.5, 0.12),
      hull: [-0.55, 0, -0.6, 0.6, 3.5, 0.45],
    },
    "planet/dard": mast(1.7, 0.06),
    "planet/projecteur": {
      hull: [-0.2, 0, -0.15, 0.2, 0.82, 0.13],
      boxes: [
        [-0.05, 0, -0.05, 0.05, 0.38, 0.05],
        [-0.23, 0.38, -0.16, 0.23, 0.82, 0.14],
      ],
    },
    // On ne passe pas entre ses pieds
    "planet/panneau": {
      hull: [-0.79, 0, -0.11, 0.79, 2.54, 0.11],
      boxes: [
        ...[-0.6, 0.474].map((x) => [x, 0, -0.056, x + 0.126, 1.855, 0.056]),
        [-0.79, 1.855, -0.11, 0.79, 2.54, 0.11],
      ],
    },
    "planet/oeuf": { boxes: disc([0.26, 0.26], [0, 0.24], 2) },
    "planet/pancarte": {
      hull: [-0.62, 0, -0.045, 0.62, 1.7, 0.045],
      boxes: [
        ...[-0.515, 0.445].map((x) => [x, 0, -0.035, x + 0.07, 1.7, 0.035]),
        [-0.62, 0.96, -0.045, 0.62, 1.6, 0.045],
      ],
    },
  };
};
/** Ceux que la bibliothèque laisse traverser, ou n'a pas */
export const PLANET_MADE = [
  ...["barbeles", "tuyaux", "mat", "dard", "projecteur", "oeuf", "pancarte"],
];
