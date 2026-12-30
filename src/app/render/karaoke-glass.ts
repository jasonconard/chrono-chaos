import type { BufferGeometry } from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type Span, around, box, flat } from "./manor-glass";

/** L'aluminium des fenêtres et des vitrines, et le bandeau qui s'éclaire au-dessus */
export const ALU = "#a9b3bd";
const DARK = "#39404c";
const GLASS = "#c4e4ee";
const PINK = "#ff7cc8";
const WHOLE: Span = [-0.5, 0.5];

/** Un châssis coulissant : deux vitres, l'une devant l'autre, dans un cadre mince */
export function slideSheet(): BufferGeometry {
  const [SIDE, SLIDE] = [0.024, 0.014];
  return mergeGeometries([
    flat(WHOLE, WHOLE, GLASS, 0.16),
    ...[-0.3, 0.2].map((x) =>
      flat(around(x, 0.06), WHOLE, "#ffffff", 0.12, 0.002),
    ),
    // (la barre du milieu, et celle de la vitre de derrière)
    box(around(0.012, 0.018), WHOLE, 0.035, ALU, SLIDE),
    box(around(-0.016, 0.014), WHOLE, 0.03, ALU, -SLIDE),
    box([-0.5, -0.5 + SIDE], WHOLE, 0.07, ALU),
    box([0.5 - SIDE, 0.5], WHOLE, 0.07, ALU),
    box(WHOLE, [-0.5, -0.5 + SIDE], 0.08, ALU),
    box(WHOLE, [0.5 - SIDE, 0.5], 0.07, ALU),
  ]);
}

/** Une vitrine, du sol au plafond : deux grandes vitres, un bandeau de couleur au-dessus */
export function frontSheet(): BufferGeometry {
  // (une baie fait 1,65 m sur 3,1)
  const [foot, head] = [-0.47, 0.36];
  return mergeGeometries([
    flat(WHOLE, [foot, head], GLASS, 0.1),
    ...[-0.38, 0.12].map((x) =>
      flat(around(x, 0.05), [foot, head], "#ffffff", 0.1, 0.002),
    ),
    ...[-0.29, 0.21].map((x) =>
      flat(around(x, 0.012), [foot, head], "#ffffff", 0.1, 0.002),
    ),
    // (deux barres pour pousser : la vitre se voit, on ne s'y cogne pas)
    flat(WHOLE, around(-0.16, 0.006), "#ffffff", 0.55, 0.003),
    // Le bandeau : du verre teinté, derrière un filet clair
    flat(WHOLE, [head, 0.5], PINK, 0.4),
    flat(WHOLE, [0.42, 0.436], "#fff4fb", 0.8, 0.003),
    box(WHOLE, [-0.5, foot], 0.08, DARK),
    box(WHOLE, around(head, 0.007), 0.07, ALU),
    box(around(0, 0.012), WHOLE, 0.05, ALU),
    box([-0.5, -0.482], WHOLE, 0.07, ALU),
    box([0.482, 0.5], WHOLE, 0.07, ALU),
    box(WHOLE, [0.49, 0.5], 0.07, ALU),
  ]);
}
