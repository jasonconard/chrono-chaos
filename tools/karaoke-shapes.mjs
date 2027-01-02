/**
 * Les objets de Karaoké-chō que tools/decor-shapes.mjs ne connaît pas : ceux que
 * design/kit/objets_tokyo.py fabrique, et ceux de la carte que le kit réduit, renomme, ou
 * qu'elle laisse traverser (un poteau arrête toujours). `disc` vient de lui.
 */
export const karaokeShapes = ({ disc }) => {
  const block = (x0, y0, z0, x1, y1, z1) => ({
    boxes: [[x0, y0, z0, x1, y1, z1]],
  });
  /** Un mât : son pied, puis un poteau de 10 cm, plus gros que le vrai, que l'on sente */
  const mast = (top, foot = 0.1) => ({
    hull: [-foot, 0, -foot, foot, top, foot],
    boxes: [
      [-foot, 0, -foot, foot, 0.1, foot],
      [-0.05, 0.1, -0.05, 0.05, top, 0.05],
    ],
  });
  return Object.fromEntries(
    Object.entries({
      // --- pris sur la carte
      antenne: mast(2.2, 0.08),
      pilier: {
        boxes: [
          [-0.4, 0, -0.4, 0.4, 0.5, 0.4],
          [-0.3, 0.5, -0.3, 0.3, 3.39, 0.3],
        ],
      },
      "panneau-toit": {
        hull: [-2, 0, -0.3, 2, 1.9, 0.3],
        boxes: [[-2, 0, -0.12, 2, 1.9, 0.12]],
      },
      // (la bibliothèque les a amincis depuis ; le kit les a gardés tels quels)
      echoppe: {
        hull: [-1.1, 0, -0.9, 1.1, 2.4, 0.9],
        boxes: [
          [-1.1, 0, -0.9, 1.1, 1.036, 0.682],
          [-1.045, 1.036, -0.9, 1.1, 2.073, 0.464],
          [-1.1, 2.073, -0.9, 1.1, 2.4, 0.9],
        ],
      },
      kiosque: block(-1.145, 0, -1, 1.145, 2.42, 1),
      fourneau: block(-1.5, 0, -1.08, 1.5, 1.13, 1.08),
      // La tête, puis les bras, dont on ne passe pas entre les bouts
      pieuvre: {
        hull: [-1.5, 0, -1.1, 1.5, 1.88, 1.5],
        boxes: [
          ...disc([1.05, 1], [0, 1.4], 2),
          [-0.6, 1.4, -0.6, 0.6, 1.85, 0.6],
          [-1.6, 0, -0.5, -1, 0.5, 1.2],
          [1, 0, -0.5, 1.6, 0.5, 1.2],
        ],
      },
      coussin: {
        boxes: [
          [-1, 0, -0.22, 1, 0.42, 0.22],
          [-1, 0.42, -0.22, 1, 0.8, -0.06],
        ],
      },
      fauteuils: {
        boxes: [
          [-1.03, 0, -0.5, 1.03, 0.4, 0.5],
          [-1.03, 0.4, -0.5, 1.03, 0.7, -0.22],
        ],
      },
      // (deux rangs serrés : pas de fente entre eux)
      casiers: block(-0.78, 0, -0.58, 0.78, 1.18, 0.58),
      // --- manger
      "comptoir-sushi": {
        boxes: [
          [-1.5, 0, -0.32, 1.5, 1.03, 0.36],
          [-1.5, 1.03, -0.32, 1.5, 1.37, -0.02],
        ],
      },
      bento: {
        boxes: [
          [-1, 0, -0.4, 1, 0.5, 0.42],
          [-1, 0.5, -0.4, 1, 1.9, 0],
          [-1, 1.9, -0.4, 1, 2, 0.12],
        ],
      },
      revues: {
        boxes: [
          [-0.9, 0, -0.22, 0.9, 0.6, 0.2],
          [-0.9, 0.6, -0.22, 0.9, 1.5, 0.05],
        ],
      },
      // --- jouer, danser, chanter
      gacha: block(-0.9, 0, -0.25, 0.9, 1.54, 0.27),
      platines: block(-1, 0, -0.38, 1, 0.98, 0.38),
      enceinte: block(-0.4, 0, -0.35, 0.4, 1.82, 0.36),
      micro: mast(1.6, 0.12),
      canape: {
        boxes: [
          [-1.2, 0, -0.42, 1.2, 0.46, 0.42],
          [-1.2, 0.46, -0.42, 1.2, 1.02, -0.14],
        ],
      },
      tele: {
        boxes: [
          [-0.8, 0, -0.25, 0.8, 0.5, 0.26],
          [-0.85, 0.5, -0.07, 0.85, 1.62, 0.07],
        ],
      },
      // --- dormir, se laver
      capsules: block(-1.05, 0, -1, 1.05, 2.34, 1.03),
      // (un rebord, et de l'eau à mi-hauteur : on y saute, on en ressort)
      bassin: {
        boxes: [
          [-1.5, 0, -1.2, 1.5, 0.6, -0.92],
          [-1.5, 0, 0.92, 1.5, 0.6, 1.2],
          [-1.5, 0, -0.92, -1.22, 0.6, 0.92],
          [1.22, 0, -0.92, 1.5, 0.6, 0.92],
          [-1.22, 0, -0.92, 1.22, 0.36, 0.92],
        ],
      },
      douches: {
        hull: [-1.1, 0, 0, 1.1, 1.5, 0.65],
        boxes: [
          [-1.1, 0, 0, 1.1, 0.55, 0.26],
          [-0.85, 0.55, 0, 0.98, 1.5, 0.12],
        ],
      },
      banc: block(-0.9, 0, -0.2, 0.9, 0.45, 0.2),
      lavabos: {
        hull: [-1, 0, 0, 1, 1.75, 0.5],
        boxes: [
          [-1, 0, 0, 1, 0.86, 0.5],
          [-1, 1.05, 0, 1, 1.75, 0.05],
        ],
      },
      futon: block(-0.54, 0, -1, 0.54, 0.2, 1.01),
      "table-basse": block(-0.72, 0, -0.72, 0.72, 0.36, 0.72),
      paravent: block(-1.12, 0, -0.14, 1.12, 1.78, 0.14),
      // --- la réserve
      etagere: block(-0.9, 0, -0.25, 0.9, 1.9, 0.25),
      poubelles: block(-0.77, 0, -0.26, 0.77, 0.98, 0.26),
      parapluies: block(-0.5, 0, -0.18, 0.5, 0.72, 0.18),
      plante: {
        boxes: [
          [-0.2, 0, -0.2, 0.2, 0.36, 0.2],
          [-0.22, 0.36, -0.2, 0.18, 1.1, 0.24],
        ],
      },
      bambou: {
        boxes: [
          [-0.9, 0, -0.25, 0.9, 0.45, 0.25],
          [-0.85, 0.45, -0.12, 0.85, 1.9, 0.12],
        ],
      },
      // --- la rue
      "poteau-rue": {
        hull: [-0.22, 0, -0.2, 0.22, 3.6, 0.24],
        boxes: [
          ...disc([0.19, 0.19], [0, 3.6], 2),
          [-0.12, 2.15, 0.2, 0.12, 2.78, 0.33],
        ],
      },
      lampadaire: mast(3.4, 0.15),
      pots: block(-0.55, 0, -0.18, 0.54, 0.55, 0.18),
      chevalet: block(-0.35, 0, -0.24, 0.35, 0.95, 0.24),
      pancarte: {
        hull: [-0.62, 0, -0.045, 0.62, 1.7, 0.045],
        boxes: [
          [-0.55, 0, -0.045, -0.45, 0.95, 0.045],
          [0.45, 0, -0.045, 0.55, 0.95, 0.045],
          [-0.62, 0.95, -0.045, 0.62, 1.59, 0.045],
        ],
      },
    }).map(([id, shape]) => [`karaoke/${id}`, shape]),
  );
};

/** Ceux qui ne sont dans aucune bibliothèque, sous ce nom ou à cette taille */
export const KARAOKE_MADE = Object.keys(karaokeShapes({ disc: () => [] })).map(
  (id) => id.slice(8),
);
