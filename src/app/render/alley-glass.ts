import type { BufferGeometry } from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type Span, around, box, flat } from "./manor-glass";

/** Le bois peint des fenêtres, et les panneaux laqués de noir d'une devanture, à filets de laiton */
const CREAM = "#e9dcbe";
export const LACQUER = "#23252d";
export const BRASS = "#c1933f";
const GLASS = "#bfe0e6";
/** Un carreau d'imposte sur deux est ambré */
const AMBER = "#e6b75c";
const WHOLE: Span = [-0.5, 0.5];

/** Deux fenêtres à guillotine côte à côte : trois carreaux en haut, un seul en bas */
export function hungSheet(): BufferGeometry {
  const [SIDE, RAIL, THIN, SLIDE] = [0.03, 0.034, 0.009, 0.016];
  const twins = [-0.25, 0.25];
  return mergeGeometries([
    flat(WHOLE, WHOLE, GLASS, 0.16),
    // (un reflet dans chaque châssis du bas)
    ...twins.map((x) =>
      flat(around(x - 0.08, 0.05), [-0.5, 0], "#ffffff", 0.12, 0.002),
    ),
    ...twins.flatMap((x) =>
      [-0.075, 0.075].map((off) =>
        flat(around(x + off, THIN), [0, 0.5], CREAM, 1, -SLIDE),
      ),
    ),
    box([-0.5, -0.5 + SIDE], WHOLE, 0.07, CREAM),
    box([0.5 - SIDE, 0.5], WHOLE, 0.07, CREAM),
    box(around(0, 0.028), WHOLE, 0.075, CREAM),
    box(WHOLE, [-0.5, -0.5 + RAIL], 0.07, CREAM),
    box(WHOLE, [0.5 - RAIL, 0.5], 0.07, CREAM),
    box(WHOLE, around(0, 0.018), 0.08, CREAM),
  ]);
}

/** La vitrine d'une boutique : un soubassement de panneaux laqués, une grande vitre, une imposte */
export function shopSheet(): BufferGeometry {
  // (une baie fait 1,65 m sur 3,1 : le soubassement a 50 cm, l'imposte 65)
  const [base, transom] = [-0.339, 0.29];
  const [across, up] = [0.012 / 1.65, 0.012 / 3.1];
  const lights = [-0.4, -0.2, 0, 0.2, 0.4];
  return mergeGeometries([
    flat(WHOLE, [base, transom], GLASS, 0.1),
    flat([-0.34, -0.24], [base, transom], "#ffffff", 0.1, 0.002),
    flat([-0.2, -0.17], [base, transom], "#ffffff", 0.1, 0.002),
    ...lights.map((x, k) => {
      const [hex, alpha] =
        k % 2 ? ([AMBER, 0.45] as const) : ([GLASS, 0.2] as const);
      return flat(around(x, 0.1), [transom, 0.5], hex, alpha);
    }),
    // Le soubassement et ses deux panneaux cernés de laiton : au milieu, et dessinés après lui
    // (rien n'y écrit la profondeur), on les voit donc pareils des deux côtés ; puis sa tablette
    box(WHOLE, [-0.5, base], 0.05, LACQUER),
    ...[-0.25, 0.25].flatMap((x) => [
      flat(around(x, 0.2), [-0.47, base - 0.03], BRASS),
      flat(
        ...([
          around(x, 0.2 - across),
          [-0.47 + up, base - 0.03 - up],
          LACQUER,
        ] as const),
      ),
    ]),
    box(WHOLE, around(base, 0.007), 0.11, BRASS),
    // La traverse, et les plombs de l'imposte
    box(WHOLE, around(transom, 0.009), 0.07, LACQUER),
    ...[-0.3, -0.1, 0.1, 0.3].map((x) =>
      flat(around(x, 0.009), [transom, 0.5], LACQUER, 1, 0.004),
    ),
  ]);
}
