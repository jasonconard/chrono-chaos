import type { BufferGeometry } from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { DoorSpot } from "../sim/doors";
import { createRng } from "../sim/rng";
import { tintedBox as box } from "./tint";

/** Un passage fermé remplit l'épaisseur de son mur (m) */
const DEEP = 0.19;
const BOOKS = ["#7a2f36", "#2f4a6a", "#4a6a3a", "#8a6a2f", "#5a3a5a"] as const;

/** Des rayonnages pleins de livres ; un panneau de bois derrière */
function shelf(): BufferGeometry {
  const rng = createRng(12);
  const wood = "#5a3a26";
  const rows = [0.06, 0.29, 0.52, 0.75].flatMap((y) => {
    const books: BufferGeometry[] = [];
    for (let x = 0.07; x < 0.9;) {
      const wide = 0.025 + rng() * 0.035;
      const high = 0.13 + rng() * 0.06;
      const hue = BOOKS[Math.floor(rng() * BOOKS.length)]!;
      const deep = DEEP - 0.02 - rng() * 0.03;
      books.push(box([x, x + wide], [y, y + high], [-deep, deep], hue));
      x += wide + (rng() < 0.12 ? 0.05 : 0.004);
    }
    return [box([0, 1], [y - 0.02, y], [-DEEP, DEEP], wood), ...books];
  });
  return mergeGeometries([
    ...rows,
    box([0, 1], [0, 1], [-0.02, 0.02], "#3a2418"),
    box([0, 0.05], [0, 1], [-DEEP, DEEP], wood),
    box([0.95, 1], [0, 1], [-DEEP, DEEP], wood),
    box([0, 1], [0, 0.04], [-DEEP, DEEP], wood),
    box([0, 1], [0.95, 1], [-DEEP, DEEP], wood),
  ]);
}

/** Un foyer de pierre des deux côtés, ses bûches et son manteau */
function hearth(): BufferGeometry {
  const [stone, dark] = ["#8d8478", "#1c1614"];
  const sides = [-1, 1].flatMap((side) => {
    const z = (a: number, b: number) =>
      side > 0 ? ([a, b] as const) : ([-b, -a] as const);
    return [
      box([0, 0.2], [0, 0.56], z(0.02, DEEP), stone),
      box([0.8, 1], [0, 0.56], z(0.02, DEEP), stone),
      box([0, 1], [0.56, 1], z(0.02, DEEP - 0.03), "#7c7368"),
      box([-0.02, 1.02], [0.52, 0.58], z(0.02, DEEP + 0.05), "#5a3a26"),
      box([0.28, 0.74], [0.03, 0.08], z(0.05, 0.13), "#4a2f1e"),
      box([0.34, 0.68], [0.08, 0.12], z(0.05, 0.12), "#e8692a"),
    ];
  });
  return mergeGeometries([box([0, 1], [0, 1], [-0.02, 0.02], dark), ...sides]);
}

/** Le battant de chaque sorte de passage secret, de 1 m sur 1 m, gonds à gauche */
export const SECRETS: Record<
  NonNullable<DoorSpot["secret"]>,
  () => BufferGeometry
> = { shelf, hearth };
