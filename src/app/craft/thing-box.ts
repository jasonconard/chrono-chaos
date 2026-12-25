import { STOREY, type Side, type Thing } from "./blueprint";
import { type Box, SHAPES } from "./shapes";

/** Les côtés dans le sens où tourne un objet : à 90°, son nord est à l'ouest */
const SPIN: readonly Side[] = ["n", "w", "s", "e"];

/** Un tour complet compte pour rien */
export const degrees = (turn: number): number => ((turn % 360) + 360) % 360;

/** De combien le tourner pour que ce côté-là regarde de ce côté-ci */
export const turnTo = (from: Side, to: Side): number =>
  degrees((SPIN.indexOf(to) - SPIN.indexOf(from)) * 90);

/** Où regarde ce côté d'un objet, une fois tourné par quarts de tour */
export const sideOf = (side: Side, turn: number): Side =>
  SPIN[(SPIN.indexOf(side) + Math.round(degrees(turn) / 90)) % 4]!;

/** Un décalage tourné comme les objets : 90° envoient le nord à l'ouest */
export function spin(
  x: number,
  z: number,
  turn: number,
): readonly [number, number] {
  const angle = (turn * Math.PI) / 180;
  // (par quarts de tour, pas de poussière dans les nombres)
  const [c, s] = [Math.cos(angle), Math.sin(angle)].map(
    (v) => Math.round(v * 1e9) / 1e9,
  ) as [number, number];
  return [x * c + z * s, z * c - x * s];
}

/** Cette boîte, tournée et agrandie : la plus petite boîte droite qui la contient */
export function spun(
  [x0, y0, z0, x1, y1, z1]: Box,
  turn: number,
  scale: number,
): Box {
  const corners = [
    ...[spin(x0, z0, turn), spin(x1, z0, turn)],
    ...[spin(x0, z1, turn), spin(x1, z1, turn)],
  ];
  const [xs, zs] = [0, 1].map((k) => corners.map((one) => one[k]! * scale)) as [
    number[],
    number[],
  ];
  return [
    ...([Math.min(...xs), y0 * scale, Math.min(...zs)] as const),
    ...([Math.max(...xs), y1 * scale, Math.max(...zs)] as const),
  ];
}

/** Une boîte de cet objet, à sa place dans la carte ; `y` compte depuis le sol de l'étage 0 */
export function placed(box: Box, thing: Thing): Box {
  const { x, z, y = 0, level = 0, turn = 0, scale = 1 } = thing;
  const base = level * STOREY + y;
  const [x0, y0, z0, x1, y1, z1] = spun(box, turn, scale);
  return [
    ...([x0 + x, y0 + base, z0 + z] as const),
    ...([x1 + x, y1 + base, z1 + z] as const),
  ];
}

/** Ses formes pleines, à leur place : par quarts de tour, comme en jeu (build-room.ts) */
const squared = (boxes: readonly Box[], thing: Thing): readonly Box[] => {
  const turn = Math.round((thing.turn ?? 0) / 90) * 90;
  return boxes.map((box) => placed(box, { ...thing, turn }));
};

/** Ce qui arrête les corps, à sa place ; rien s'il se traverse */
export function solidsOf(thing: Thing): readonly Box[] {
  const { hull, boxes = [] } = SHAPES[thing.piece] ?? {};
  return squared(hull ? [hull] : boxes, thing);
}

/** Ce qu'on en voit et qui arrête les balles : de quoi le toucher ; rien s'il se traverse */
export const shapesOf = (thing: Thing): readonly Box[] =>
  squared(SHAPES[thing.piece]?.boxes ?? [], thing);

/** Contact permis : seul ce qui entre vraiment l'un dans l'autre compte (m) */
const TOUCH = 0.002;

export const overlaps = (a: Box, b: Box): boolean =>
  [0, 1, 2].every(
    (k) => a[k]! < b[k + 3]! - TOUCH && b[k]! < a[k + 3]! - TOUCH,
  );
