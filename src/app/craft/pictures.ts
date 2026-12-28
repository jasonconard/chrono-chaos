import { SHEET, SIGNS } from "./cells";
import type { Kit } from "./kit";
import type { Box } from "./shapes";

/** Au bord d'une image, à cela près (pixels) */
const EDGE = 1;
const round = (v: number): number => Math.round(v * 1000) / 1000;

/**
 * Les affiches, tableaux et ardoises peints sur les murs de ce bâtiment, à plat, dans le
 * repère de ses pièces (tools/house-pictures.mjs en écrit la liste)
 */
export function picturesIn(kit: Kit, house: string): Box[] {
  const found: Box[] = [];
  for (const [name, parts] of kit) {
    const [id, piece] = name.split(".");
    // (le toit ne porte que des enseignes)
    if (id !== house || piece === "top") {
      continue;
    }
    for (const { slot, uvs, normals, places, index } of parts) {
      const seen = new Map<string, number[]>();
      for (let t = 0; slot === "planche" && t < index.length; t += 3) {
        const corners = [...index.subarray(t, t + 3)];
        const at = Object.entries(SIGNS).findIndex(([, [x, y, w, h]]) =>
          corners.every((c) => {
            const [u, v] = [uvs[2 * c]! * SHEET, uvs[2 * c + 1]! * SHEET];
            const across = u >= x - EDGE && u <= x + w + EDGE;
            return across && v >= y - EDGE && v <= y + h + EDGE;
          }),
        );
        const [nx, ny, nz] = normals.subarray(3 * corners[0]!);
        if (at < 0 || Math.abs(ny!) > 0.5) {
          continue;
        }
        const plane = Math.abs(nx!) > 0.5 ? 0 : 2;
        const way = Math.sign(plane ? nz! : nx!);
        const far = Math.round(places[3 * corners[0]! + plane]! * 100);
        const key = [at, plane, way, far].join();
        const box = seen.get(key) ?? [
          ...[Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity],
        ];
        for (const c of corners) {
          for (let k = 0; k < 3; k++) {
            box[k] = Math.min(box[k]!, places[3 * c + k]!);
            box[k + 3] = Math.max(box[k + 3]!, places[3 * c + k]!);
          }
        }
        seen.set(key, box);
      }
      found.push(
        ...[...seen.values()].map((box) => box.map(round) as unknown as Box),
      );
    }
  }
  return found;
}
