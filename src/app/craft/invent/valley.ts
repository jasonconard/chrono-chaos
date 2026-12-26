import {
  type Mound,
  type Place,
  type Rect,
  type Side,
  SIDES,
} from "../blueprint";
import type { Stamp } from "../stamp";
import type { Dice } from "./dice";
import {
  type Home,
  barn,
  cabin,
  corral,
  dance,
  homeIn,
  inn,
  perch,
  ruin,
  shop,
} from "./homes";
import { Sketch, before, facing, grown } from "./sketch";
import { graveyard, holdUp, mine, speakeasy, spotsFor } from "./twists";

const VILLAGE = [inn, dance, shop, perch, barn, cabin, cabin];

/** Du relief : un plateau, une rivière, des collines, et quelques maisons isolées */
export function valley(dice: Dice, extent: number): Sketch {
  const deep = Math.max(18, Math.round(extent * 0.85));
  const sketch = new Sketch(dice, extent, deep);
  sketch.wild = true;
  const small = extent <= 20;
  const ford = stream(sketch, small ? 2 : 3, extent >= 60);
  // Le chemin qui passe à gué, d'un bord à l'autre
  const [west, east] = [2, extent - 2].map((x): Place => ({
    ...{ x, z: ford.z + dice.int(-4, 4) },
  })) as [Place, Place];
  sketch.trails.push([west, ford], [ford, east]);
  if (!small) {
    plateau(sketch, ford);
  }
  const twists = dice.shuffled(
    small ? [ruined] : [mine, speakeasy, graveyard, ruined],
  );
  if (!twists.some((one) => one(sketch))) {
    holdUp(sketch);
  }
  const homes: readonly Home[] = small ? [cabin] : VILLAGE;
  const count = small ? 1 : Math.round(extent / 14);
  const [wide, long] = small ? [6, 6] : extent <= 40 ? [11, 12] : [14, 15];
  for (let k = 0; k < count; k++) {
    // (la place manque : une plus petite)
    if (!lone(sketch, homeIn(dice, homes, wide, long)!, 3, ford)) {
      lone(sketch, homeIn(dice, [cabin], 7, 7)!, 2, ford);
    }
  }
  if (!small) {
    lone(sketch, homeIn(dice, [corral], 13, 9)!, 2, ford);
  }
  const hills = small ? 1 : Math.round(extent / 12) + dice.int(0, 2);
  for (let k = 0; k < hills; k++) {
    hill(sketch, small);
  }
  pastures(sketch);
  return sketch;
}

/** Pose ces salles à l'écart de tout, et un sentier jusqu'au gué ; faux sans la place */
function lone(
  sketch: Sketch,
  stamp: Stamp,
  gap: number,
  ford: Place | null,
): boolean {
  const { dice } = sketch;
  for (const side of dice.shuffled(SIDES)) {
    const home = facing(stamp, side);
    const { w, d } = home;
    const spots = spotsFor(sketch, w, d, gap).filter((at) =>
      sketch.empty(before({ ...at, w, d }, side)),
    );
    if (spots.length > 0) {
      const { x, z } = dice.pick(spots);
      sketch.stamp(home, x, z);
      const front = before({ x, z, w, d }, side);
      if (ford) {
        const door = { x: front.x + front.w / 2, z: front.z + front.d / 2 };
        sketch.trails.push([door, ford]);
      }
      return true;
    }
  }
  return false;
}

const ruined = (sketch: Sketch): boolean =>
  lone(sketch, homeIn(sketch.dice, [ruin], 11, 11)!, 2, null);

/**
 * Une rivière peu profonde, du nord au sud, qui fait des coudes ; un lac au bout s'il y a
 * la place. Rend le milieu de la carte où on la passe à gué.
 */
function stream(sketch: Sketch, wide: number, lake: boolean): Place {
  const { dice, ground } = sketch;
  const parts: (Rect & { readonly deep?: true })[] = [];
  const end = ground.d - 1;
  let x = Math.round(ground.w * (0.38 + 0.24 * dice.next()));
  let ford = { x: x + wide / 2, z: ground.d / 2 };
  let z = 1;
  while (z < end) {
    const left = end - z;
    const long = left < 9 + wide ? left : dice.int(4, 9);
    parts.push({ x, z, w: wide, d: long });
    if (z <= ground.d / 2 && z + long + wide > ground.d / 2) {
      ford = { x: x + wide / 2, z: Math.round(z + long / 2) };
    }
    z += long;
    if (z < end) {
      const room =
        x < ground.w * 0.35 ? [1] : x > ground.w * 0.6 ? [-1] : [-1, 1];
      const step = dice.int(2, 5) * dice.pick(room);
      parts.push({
        ...{ x: Math.min(x, x + step), z },
        ...{ w: Math.abs(step) + wide, d: wide },
      });
      x += step;
      z += wide;
    }
  }
  const last = parts.at(-1)!;
  if (lake && last.d >= 4) {
    const [w, d] = [dice.int(9, 13), dice.int(8, 11)];
    const top = end - d - 1;
    // (tout ce qui touche le lac s'y jette)
    const kept = parts.flatMap((one) =>
      one.z >= top ? [] : [{ ...one, d: Math.min(one.d, top - one.z) }],
    );
    const mouth = kept.at(-1)!;
    parts.splice(0, parts.length, ...kept, {
      ...{ x: mouth.x + Math.floor((mouth.w - w) / 2), z: top, w, d },
      deep: true,
    });
  }
  for (const part of parts) {
    sketch.pools.push(part);
    sketch.claim(part.deep ? grown(part, 1) : part);
    sketch.dig(part);
  }
  return ford;
}

/** Un plateau d'un étage dans un coin, une maison dessus, et deux rampes */
function plateau(sketch: Sketch, ford: Place): void {
  const { dice, ground } = sketch;
  const [w, d] = [
    dice.int(13, Math.max(14, Math.min(24, Math.round(ground.w * 0.32)))),
    dice.int(12, Math.max(12, Math.min(20, Math.round(ground.d * 0.36)))),
  ];
  const [long, lane] = [8, 4];
  const corners = dice.shuffled(
    [2, ground.w - w - 2].flatMap((x) =>
      [2, ground.d - d - 2].map((z) => ({ x, z })),
    ),
  );
  for (const { x, z } of corners) {
    const [east, south] = [x === 2, z === 2];
    const ramps = [
      {
        ...{ x: east ? x + w : x - long, w: long, d: lane },
        z: dice.int(z + 1, z + d - lane - 1),
        to: east ? ("w" as const) : ("e" as const),
      },
      {
        ...{ z: south ? z + d : z - long, d: long, w: lane },
        x: dice.int(x + 1, x + w - lane - 1),
        to: south ? ("n" as const) : ("s" as const),
      },
    ];
    const all = [{ x, z, w, d }, ...ramps];
    if (!all.every((one) => sketch.clear(one, 1))) {
      continue;
    }
    sketch.mounds.push({ x, z, w, d, high: 3.8 });
    sketch.ramps.push(...ramps);
    const run: Rect = ramps[0]!;
    sketch.trails.push([{ x: run.x + (east ? long : 0), z: run.z + 2 }, ford]);
    // Une maison sur le plateau, tournée vers la vallée
    const side: Side = dice.chance(0.5)
      ? east
        ? "e"
        : "w"
      : south
        ? "s"
        : "n";
    const flat = side === "n" || side === "s";
    const stamp = homeIn(
      ...([dice, [shop, cabin, barn, ruin]] as const),
      ...(flat ? ([w - 5, d - 5] as const) : ([d - 5, w - 5] as const)),
    );
    if (stamp) {
      const home = facing(stamp, side);
      const [hx, hz] = [
        east ? x + 1 : x + w - home.w - 1,
        south ? z + 1 : z + d - home.d - 1,
      ];
      sketch.stamp(home, hx, hz, 1);
    }
    all.forEach((one) => sketch.claim(one));
    return;
  }
}

/** Une colline aux flancs adoucis au pinceau, parfois avec une bosse plus haute dessus */
function hill(sketch: Sketch, small: boolean): void {
  const { dice } = sketch;
  const high = small ? 1 : dice.pick([1, 2, 2, 3] as const);
  const [w, d] = [dice.int(3, small ? 4 : 9), dice.int(3, small ? 4 : 8)];
  const reach = high + 1;
  const spots = spotsFor(sketch, w + 2 * reach, d + 2 * reach, 1);
  if (spots.length === 0) {
    return;
  }
  const { x, z } = dice.pick(spots);
  const whole = { x, z, w: w + 2 * reach, d: d + 2 * reach };
  const top: Mound = { x: x + reach, z: z + reach, w, d, high };
  sketch.mounds.push(top);
  // Un flanc sur quatre reste une falaise
  sketch.soft.fill(whole);
  sketch.soft.fill(grown(top, -1), 0);
  if (dice.chance(0.5)) {
    sketch.soft.fill({ x, z, w: reach, d: whole.d }, 0);
  }
  sketch.claim(whole);
}

/** Des bouts de clôture au milieu des prés */
function pastures(sketch: Sketch): void {
  const { dice, ground } = sketch;
  for (let k = 0; k < ground.w / 14; k++) {
    const along = dice.pick(["x", "z"] as const);
    const long = dice.int(4, 9);
    const [w, d] = along === "x" ? [long, 1] : [1, long];
    const spots = spotsFor(sketch, w, d, 2);
    if (spots.length > 0) {
      const at = dice.pick(spots);
      sketch.fences.push({ ...at, along, long });
      sketch.claim({ ...at, w, d });
    }
  }
}
