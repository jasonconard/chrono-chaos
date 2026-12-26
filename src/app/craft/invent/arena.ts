import type { Rect } from "../blueprint";
import type { Dice } from "./dice";
import { cabin } from "./homes";
import { gateIn, layRow, mustIn } from "./row";
import { Sketch, grown } from "./sketch";
import type { Skin } from "./skin";
import { bridged, heart, holdUp, mine, speakeasy } from "./twists";

const TOWN = ["bank", "barber", "sheriff", "forge", "church"];

/** Une place, et tout autour des maisons entre lesquelles on entre de partout */
export function arena(dice: Dice, extent: number, skin?: Skin): Sketch {
  const sketch = new Sketch(dice, extent, extent, skin);
  const small = extent <= 20;
  const behind = extent >= 60 ? 4 : 1;
  const ring = small ? 5 : extent <= 40 ? 11 : 14;
  const half = Math.floor(extent / 2) - ring - behind;
  const middle = Math.floor(extent / 2);
  const plaza: Rect = {
    ...{ x: middle - half, z: middle - half, w: 2 * half, d: 2 * half },
  };
  sketch.roads.push(plaza);
  const twist = dice.pick(
    small ? ["hold-up"] : ["pit", "mesa", "bridge", "mine", "cellar"],
  );
  const homes = small ? [cabin] : sketch.skin.homes;
  const pair = twist === "bridge" ? [bridged(dice, ring)] : [];
  const town = dice.shuffled(TOWN);
  const [low, high] = [middle - half, middle + half];
  const rows = [
    { side: "s", line: low, from: 2, to: extent - 2 } as const,
    { side: "n", line: high, from: 2, to: extent - 2 } as const,
    { side: "e", line: low, from: low + 2, to: high - 2 } as const,
    { side: "w", line: high, from: low + 2, to: high - 2 } as const,
  ];
  rows.forEach((row, k) => {
    const long = row.to - row.from;
    const gate = k === 1 ? gateIn(sketch, long, ring) : [];
    const first = [
      ...(k === 0 ? pair : []),
      ...(gate.length > 0 ? gate : mustIn(sketch, k, long, ring)),
      ...(small || k > 1 ? [] : [town[k]!]),
    ];
    layRow(sketch, {
      ...{ ...row, deep: ring, homes, first },
      gap: small ? [2, 3] : [3, 5],
    });
  });
  const room = extent >= 80 ? grown(plaza, -10) : grown(plaza, -2);
  const done =
    pair.length > 0 ||
    (twist === "pit" && heart(sketch, room, dice.pick([-2, -3]))) ||
    (twist === "mesa" && heart(sketch, room, dice.pick([2, 3.8]))) ||
    (twist === "mine" && mine(sketch)) ||
    (twist === "cellar" && speakeasy(sketch));
  if (!done) {
    holdUp(sketch);
  }
  return sketch;
}
