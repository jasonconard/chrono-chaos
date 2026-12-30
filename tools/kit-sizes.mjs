/**
 * La taille et le poids de chaque objet, lus dans les kits (src/assets/kit/) :
 * tools/decor-shapes.mjs les écrit dans src/app/craft/sizes.ts, et tools/craft-check.mjs
 * vérifie qu'ils sont à jour.
 */
import { readFileSync } from "node:fs";
import { PIECES as TOWN } from "../design/kit/pieces.mjs";
import { PIECES as CASTLE } from "../design/kit/castle-pieces.mjs";
import { PIECES as ALLEY } from "../design/kit/alley-pieces.mjs";
import { PIECES as PLANET } from "../design/kit/planet-pieces.mjs";
import { PIECES as KARAOKE } from "../design/kit/karaoke-pieces.mjs";
import { PIECES as VILLA } from "../design/kit/manor-pieces.mjs";
import { PIECES as TOWER } from "../design/kit/tower-pieces.mjs";

/** Un kit par univers : son fichier, ses objets, et ce qui précède leur nom */
export const KITS = [
  { file: "src/assets/kit/western.glb", map: "town", pre: "", pieces: TOWN },
  {
    ...{ file: "src/assets/kit/tower.glb", map: "tower", pre: "tower/" },
    pieces: TOWER,
  },
  {
    ...{ file: "src/assets/kit/castle.glb", map: "castle", pre: "castle/" },
    pieces: CASTLE,
  },
  {
    ...{ file: "src/assets/kit/manor.glb", map: "manor", pre: "manor/" },
    pieces: VILLA,
  },
  {
    ...{ file: "src/assets/kit/alley.glb", map: "alley", pre: "alley/" },
    pieces: ALLEY,
  },
  {
    ...{ file: "src/assets/kit/planet.glb", map: "planet", pre: "planet/" },
    pieces: PLANET,
  },
  {
    file: "src/assets/kit/karaoke.glb",
    ...{ map: "karaoke", pre: "karaoke/", pieces: KARAOKE },
  },
];
/** Tous les objets, sous le nom que la carte leur donne */
export const WANTED = KITS.flatMap(({ pre, pieces }) =>
  pieces.map((id) => pre + id),
);
const LOW = [0, 1, 2];
const HIGH = [3, 4, 5];

/** Par objet : sa boîte, au millimètre et formes de collision comprises, et ses triangles */
export const kitSizes = (shapes) =>
  Object.assign({}, ...KITS.map((kit) => sizesIn(kit, shapes)));

function sizesIn({ file: path, pre, pieces }, shapes) {
  const file = readFileSync(path);
  const long = file.readUInt32LE(12);
  const { nodes, meshes, accessors } = JSON.parse(file.subarray(20, 20 + long));
  return Object.fromEntries(
    pieces.map((name) => {
      const id = pre + name;
      const node = nodes.find((one) => one.name === id);
      if (!node) {
        throw new Error(`${id} manque dans ${path}`);
      }
      const parts = meshes[node.mesh].primitives;
      const bounds = parts.map(({ attributes }) => {
        const { min, max } = accessors[attributes.POSITION];
        return [
          ...min.map((v) => Math.floor(v * 1000 + 1e-3) / 1000),
          ...max.map((v) => Math.ceil(v * 1000 - 1e-3) / 1000),
        ];
      });
      const { hull, boxes = [] } = shapes[id] ?? {};
      const all = [...bounds, ...(hull ? [hull] : []), ...boxes];
      return [
        id,
        [
          [
            ...LOW.map((k) => Math.min(...all.map((box) => box[k])) + 0),
            ...HIGH.map((k) => Math.max(...all.map((box) => box[k])) + 0),
          ],
          parts.reduce((sum, p) => sum + accessors[p.indices].count / 3, 0),
        ],
      ];
    }),
  );
}
