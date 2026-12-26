import { FREE_WALL, HALF } from "./blueprint";
import { DRESSES, type Dress } from "./dresses";
import type { Kit, KitPart } from "./kit";

/**
 * Ce que la maquette ajoute au kit : de quoi fermer un mur coupé. Le quatrième octet de
 * la normale dit de quels côtés d'un mur il y a une salle (1 nord, 2 sud, 4 ouest,
 * 8 est) ; ces deux-là s'y ajoutent.
 */
/** Descend avec la coupe */
export const DROP = 16;
/** Disparaît dès qu'on coupe : le dessus d'une porte */
export const GONE = 32;

/** À quelle hauteur on coupe un mur qui cache une salle (m) */
export const LOW = 1.1;

/** Un mur coupé montre du bois sombre, quel que soit l'habillage */
export const RAW = DRESSES["saloon"]!;
/** Dans la tour, du béton gris */
const GREY: Dress = {
  ...DRESSES["tower/stairwell"]!,
  paints: { beam: ["tower/concrete", "#77828f"] },
};
/** Ce que montre un mur entre ces deux salles, une fois coupé */
export const rawOf = (...dresses: readonly (Dress | null)[]): Dress =>
  dresses.some((one) => one?.era === "tower") ? GREY : RAW;

type Point = readonly [x: number, y: number, z: number];

/** Des rectangles : un coin, le côté qui suit la matière, et l'autre */
function part(
  faces: readonly (readonly [from: Point, along: Point, up: Point])[],
): KitPart {
  const places: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  faces.forEach(([from, along, up], at) => {
    const n = [
      along[1] * up[2] - along[2] * up[1],
      along[2] * up[0] - along[0] * up[2],
      along[0] * up[1] - along[1] * up[0],
    ];
    const long = Math.hypot(...n);
    for (const [a, b] of [
      ...([
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ] as const),
    ]) {
      places.push(...from.map((v, k) => v + along[k]! * a + up[k]! * b));
      normals.push(...n.map((v) => v / long));
      uvs.push(Math.hypot(...along) * a, Math.hypot(...up) * b);
    }
    index.push(...[0, 1, 2, 0, 2, 3].map((k) => 4 * at + k));
  });
  return {
    ...{ slot: "beam", tints: null, narrow: true, count: places.length / 3 },
    places: new Float32Array(places),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    index: new Uint32Array(index),
  };
}

/** Juste derrière le nu du mur : ils ne se disputent pas les pixels */
const IN = HALF - 0.012;
/** Le tour d'un poteau carré, en deux moitiés : une matière ne fait que 2 m de haut */
const column = [0, FREE_WALL / 2].flatMap((y) => {
  const high: Point = [0, FREE_WALL / 2, 0];
  return [
    [[IN, y, IN], high, [-2 * IN, 0, 0]],
    [[IN, y, -IN], high, [0, 0, 2 * IN]],
    [[-IN, y, -IN], high, [2 * IN, 0, 0]],
    [[-IN, y, IN], high, [0, 0, -2 * IN]],
  ] as const;
});

export const CAPS: Kit = new Map([
  // Le dessus d'un mètre de mur, puis celui d'un coin
  [
    "coupe",
    [
      part([
        [
          [0, 0, HALF],
          [1, 0, 0],
          [0, 0, -2 * HALF],
        ],
      ]),
    ],
  ],
  [
    "coupe-coin",
    [
      part([
        [
          [-HALF, 0, HALF],
          [2 * HALF, 0, 0],
          [0, 0, -2 * HALF],
        ],
      ]),
    ],
  ],
  // Le bout d'un mur entier, quand son voisin est coupé
  ["coupe-bout", [part(column)]],
]);
