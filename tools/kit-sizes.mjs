/**
 * La taille et le poids de chaque objet, lus dans le kit (src/assets/kit/western.glb) :
 * tools/decor-shapes.mjs les écrit dans src/app/craft/sizes.ts, et tools/craft-check.mjs
 * vérifie qu'ils sont à jour.
 */
import { readFileSync } from "node:fs";
import { PIECES } from "../design/kit/pieces.mjs";

const KIT = "src/assets/kit/western.glb";
const LOW = [0, 1, 2];
const HIGH = [3, 4, 5];

/** Par objet : sa boîte, au millimètre et formes de collision comprises, et ses triangles */
export function kitSizes(shapes) {
  const file = readFileSync(KIT);
  const long = file.readUInt32LE(12);
  const { nodes, meshes, accessors } = JSON.parse(file.subarray(20, 20 + long));
  return Object.fromEntries(
    PIECES.map((id) => {
      const node = nodes.find(({ name }) => name === id);
      if (!node) {
        throw new Error(`${id} manque dans ${KIT}`);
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
