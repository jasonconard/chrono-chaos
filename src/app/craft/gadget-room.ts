import { DECK, type Gadget, type Place, STOREY, type Side } from "./blueprint";
import { isHung, isLeaf } from "./gadget-kinds";
import type { Box } from "./shapes";
import { DESK, PAD } from "./works";

/** Devant ce qui est au mur : de quoi s'en approcher, et le voir (m) */
const FRONT = { half: 0.35, deep: 0.9, high: 2.9 } as const;
/** Au-dessus de ce qui est au sol, et tout autour (m) */
const OVER = { high: 2.2, margin: 0.35 } as const;
/** Sous un lustre qui tombe (m) */
const UNDER = 1.2;

const WAYS: Readonly<Record<Side, readonly [x: number, z: number]>> = {
  ...{ n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] },
};

/** La place qu'un mécanisme garde libre : devant un bouton, sur une dalle, sous un lustre… */
export function roomOf(gadget: Gadget): readonly Box[] {
  const { kind, to = "n", end } = gadget;
  if (isLeaf(kind)) {
    // (on ne meuble jamais un passage)
    return [];
  }
  if (isHung(kind)) {
    const { x, z, level = 0 } = gadget;
    const [dx, dz] = WAYS[to];
    const half = kind === "computer" ? DESK.wide / 2 : FRONT.half;
    const [a, b] = [half * Math.abs(dz), half * Math.abs(dx)];
    const [fx, fz] = [x + dx * FRONT.deep, z + dz * FRONT.deep];
    const y = level * STOREY;
    return [
      [
        ...([Math.min(x, fx) - a, y, Math.min(z, fz) - b] as const),
        ...([Math.max(x, fx) + a, y + FRONT.high] as const),
        Math.max(z, fz) + b,
      ],
    ];
  }
  const half =
    kind === "platform"
      ? DECK.wide / 2
      : kind === "lustre"
        ? UNDER
        : PAD[kind as keyof typeof PAD] / 2;
  const around = ({ x, z, level = 0 }: Place): Box => {
    const [wide, y] = [half + OVER.margin, level * STOREY];
    return [x - wide, y, z - wide, x + wide, y + OVER.high, z + wide];
  };
  return [around(gadget), ...(end ? [around(end)] : [])];
}
