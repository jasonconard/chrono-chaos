import type { Hall, Side } from "../blueprint";
import type { Stamp } from "../stamp";
import type { Dice } from "./dice";
import { type Home, barn, cabin, homeIn, perch } from "./homes";
import { gateIn } from "./row";
import { across } from "./seams";
import { Sketch, facing } from "./sketch";
import type { Skin } from "./skin";
import { heart, holdUp, mine, speakeasy } from "./twists";

/** Les couleurs des deux camps */
const CAMPS = [
  ["red", "teal"],
  ["plum", "cream"],
  ["barn", "teal"],
  ["red", "cream"],
] as const;
/** De l'autre côté, la même maison n'a pas tout à fait le même papier peint */
const OTHER: Readonly<Record<string, string>> = {
  ...{ saloon: "parlor", parlor: "saloon", suite: "house", house: "suite" },
  ...{ store: "office", office: "store" },
};

const worn = (stamp: Stamp, facade: string, swap: boolean): Stamp => ({
  ...stamp,
  // (une seule tourelle par carte : ce serait celle d'un seul camp)
  ...(stamp.gadgets
    ? { gadgets: stamp.gadgets.filter(({ kind }) => kind !== "turret") }
    : {}),
  halls: stamp.halls.map((hall): Hall => {
    const { dress } = hall;
    const own = dress === "porch" || dress === "yard" || dress === "adobe";
    return {
      ...hall,
      dress: swap ? (OTHER[dress] ?? dress) : dress,
      ...(own ? {} : { finish: { facade } }),
    };
  }),
});

/** Deux camps face à face, la même place pour chacun, et de quoi se cacher entre les deux */
export function duel(dice: Dice, extent: number, skin?: Skin): Sketch {
  const deep = Math.max(
    16,
    2 * Math.round(extent * (0.33 + 0.06 * dice.next())),
  );
  const sketch = new Sketch(dice, extent, deep, skin);
  const [ours, theirs] = dice.shuffled(dice.pick(CAMPS));
  /** Cette maison ici, et sa jumelle de l'autre côté, tournée d'un demi-tour */
  const both = (stamp: Stamp, side: Side, x: number, z: number): boolean => {
    const one = facing(worn(stamp, ours!, false), side);
    const two = facing(worn(stamp, theirs!, true), across(side));
    const [ox, oz] = [extent - x - one.w, deep - z - one.d];
    const fits =
      sketch.clear({ x, z, w: one.w, d: one.d }, 1) &&
      x + one.w + 1 < extent / 2;
    if (fits) {
      sketch.stamp(one, x, z);
      sketch.stamp(two, ox, oz);
    }
    return fits;
  };
  // Le camp de chacun, au bout du terrain
  const most = Math.min(16, Math.floor(extent / 2) - 5);
  let base = 0;
  for (let z = 2; deep - 2 - z >= 5;) {
    const homes: readonly Home[] = extent <= 20 ? [cabin] : sketch.skin.homes;
    const [gate] = z === 2 ? gateIn(sketch, deep - 2 - z, most) : [];
    const stamp = gate ?? homeIn(dice, homes, deep - 2 - z, most);
    if (!stamp) {
      break;
    }
    const slack = z === 2 ? dice.int(0, Math.min(3, deep - 4 - stamp.w)) : 0;
    if (both(stamp, "e", 2, z + slack)) {
      base = Math.max(base, stamp.d);
    }
    z += slack + stamp.w + dice.int(3, 4);
  }
  // Un flanc bâti de chaque côté, pour contourner
  const from = base + 5;
  const reach = Math.floor(extent / 2) - from - 1;
  if (extent >= 40) {
    const flank = homeIn(
      ...([dice, [perch, barn, cabin], Math.min(12, reach)] as const),
      Math.min(12, Math.floor(deep / 2) - 4),
    );
    if (flank) {
      both(flank, "s", from + dice.int(0, Math.max(0, reach - flank.w)), 2);
    }
  }
  const wide = Math.max(8, extent - 2 * (base + 4));
  const middle = {
    ...{ x: Math.round((extent - wide) / 2), w: wide },
    ...{ z: Math.round(deep / 2) - 5, d: 10 },
  };
  sketch.roads.push({
    x: base + 3,
    w: extent - 2 * base - 6,
    z: middle.z + 2,
    d: 6,
  });
  const twists = dice.shuffled([
    () => mine(sketch),
    () => speakeasy(sketch),
    () => sketch.empty(middle) && heart(sketch, middle, dice.pick([-2, 2])),
  ]);
  if (!twists.some((twist) => twist())) {
    holdUp(sketch);
  }
  return sketch;
}
