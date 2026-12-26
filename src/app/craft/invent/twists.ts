import {
  type Hall,
  type Place,
  type Rect,
  SIDES,
  type Thing,
} from "../blueprint";
import type { Stamp } from "../stamp";
import type { Dice } from "./dice";
import { perch, spread, stampOf } from "./homes";
import { opened } from "./seams";
import { type Sketch, before, facing, grown } from "./sketch";

/** Tous les coins où ce rectangle tient encore, `gap` cases libres autour */
export function spotsFor(
  sketch: Sketch,
  w: number,
  d: number,
  gap: number,
): readonly { readonly x: number; readonly z: number }[] {
  const { ground } = sketch;
  const found: { x: number; z: number }[] = [];
  for (let z = 1; z <= ground.d - d - 1; z++) {
    for (let x = 1; x <= ground.w - w - 1; x++) {
      if (sketch.clear({ x, z, w, d }, gap)) {
        found.push({ x, z });
      }
    }
  }
  return found;
}

/** Pose ces salles à l'écart de tout, et un sentier jusqu'à `goal` ; faux sans la place */
export function lone(
  sketch: Sketch,
  stamp: Stamp,
  gap: number,
  goal: Place | null = null,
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
      if (goal) {
        const door = { x: front.x + front.w / 2, z: front.z + front.d / 2 };
        sketch.trails.push([door, goal]);
      }
      return true;
    }
  }
  return false;
}

/** Deux maisons à terrasse, et une passerelle au-dessus de leur ruelle */
export function bridged(dice: Dice, deep: number): Stamp {
  const d = Math.min(deep, dice.int(10, 12));
  const [a, b] = [7, 7].map((w) => perch.make(dice, w, d)) as [Stamp, Stamp];
  const gap = dice.int(3, 5);
  const x = a.w + gap;
  const at = dice.int(2, d - 4);
  const bridge: Hall = {
    ...{ x: a.w, z: at, w: gap, d: 2, level: 1 },
    ...{ dress: "porch", top: "open" },
    walls: { w: "none", e: "none", n: "rail", s: "rail" },
  };
  // (l'escalier de la seconde est contre son mur de l'est : rien ne bouche l'arrivée)
  const other = b.halls.map((hall) => ({ ...hall, x: hall.x + x }));
  return stampOf(x + b.w, d, [...a.halls, bridge, ...other], {
    flights: [
      ...a.flights!,
      ...b.flights!.map((one) => ({ ...one, x: x + b.w - 2 })),
    ],
  });
}

/** La cabane d'une mine : une seule pièce, presque toute prise par l'escalier qui descend */
const HUT = { w: 6, d: 10 } as const;
function hut(dice: Dice): Stamp {
  const { w, d } = HUT;
  return stampOf(
    ...[w, d],
    [
      {
        ...{ x: 0, z: 0, w, d, dress: dice.pick(["cabin", "barn"]) },
        walls: { s: spread(w, ["door"]), e: [{ at: 7, kind: "door" }] },
      },
      // (on passe des deux côtés de l'escalier : la galerie arrive de n'importe où)
      { x: 0, z: 0, w, d, level: -1, dress: "cellar" },
    ],
    {
      flights: [{ x: 2, z: 2, level: -1, to: "s" }],
      signs: [
        {
          ...{ image: "mine", x: w / 2, z: d + 0.21, y: 3, to: "s" },
          ...{ wide: 2.2, high: 0.6 },
        },
      ],
    },
  );
}

/** Une galerie de 3 m de large, ses deux bouts dans ces caves ; nul : trop près */
function gallery(a: Rect, b: Rect): readonly Rect[] | null {
  const WIDE = 3;
  const over = (p: number, long: number, q: number, wide: number) =>
    [Math.max(p, q), Math.min(p + long, q + wide)] as const;
  const [z0, z1] = over(a.z, a.d, b.z, b.d);
  const [x0, x1] = over(a.x, a.w, b.x, b.w);
  const [west, east] = a.x <= b.x ? [a, b] : [b, a];
  const [north, south] = a.z <= b.z ? [a, b] : [b, a];
  if (z1 - z0 >= WIDE) {
    const z = Math.floor((z0 + z1 - WIDE) / 2);
    const x = west.x + west.w;
    return east.x - x >= 2 ? [{ x, z, w: east.x - x, d: WIDE }] : null;
  }
  if (x1 - x0 >= WIDE) {
    const x = Math.floor((x0 + x1 - WIDE) / 2);
    const z = north.z + north.d;
    return south.z - z >= 2 ? [{ x, z, w: WIDE, d: south.z - z }] : null;
  }
  // En équerre : à plat depuis celle de l'ouest, puis droit vers l'autre
  const down = west.z <= east.z;
  const z = down ? west.z : west.z + west.d - WIDE;
  const x = east.x + east.w - WIDE;
  const from = west.x + west.w;
  const [top, end] = down ? [z + WIDE, east.z] : [east.z + east.d, z];
  return x - from >= 2 && end - top >= 2
    ? [
        { x: from, z, w: x + WIDE - from, d: WIDE },
        { x, z: top, w: WIDE, d: end - top },
      ]
    : null;
}

/** Deux entrées de mine, aussi loin que possible l'une de l'autre, et de quoi les relier */
function entrances(
  sketch: Sketch,
  link: (a: Rect, b: Rect) => readonly Hall[] | null,
): boolean {
  const { dice } = sketch;
  const all = SIDES.flatMap((side) => {
    const [w, d] =
      side === "n" || side === "s" ? [HUT.w, HUT.d] : [HUT.d, HUT.w];
    return dice
      .shuffled(spotsFor(sketch, w, d, 2))
      .map((at) => ({ ...at, w, d, side }))
      .filter((one) => sketch.empty(before(one, side)))
      .slice(0, 6);
  });
  const pairs = all
    .flatMap((a, k) => all.slice(k + 1).map((b) => [a, b] as const))
    .map(([a, b]) => ({ a, b, far: Math.hypot(a.x - b.x, a.z - b.z) }))
    .filter(({ a, b, far }) => far > 12 && !near(a, b))
    .sort((p, q) => q.far - p.far);
  for (const { a, b } of pairs.slice(0, 40)) {
    const [one, two] = [a, b].map(({ side }) => facing(hut(dice), side));
    const cellar = (stamp: Stamp, at: Place): Rect => {
      const { x, z, w, d } = stamp.halls.find(({ level }) => level === -1)!;
      return { x: x + at.x, z: z + at.z, w, d };
    };
    const halls = link(cellar(one!, a), cellar(two!, b));
    if (!halls?.every((hall) => sketch.solid(hall))) {
      continue;
    }
    sketch.stamp(one!, a.x, a.z);
    sketch.stamp(two!, b.x, b.z);
    sketch.stamp(stampOf(0, 0, halls), 0, 0);
    return true;
  }
  return false;
}
const near = (a: Rect, b: Rect): boolean => {
  const { x, z, w, d } = grown(a, 3);
  return x < b.x + b.w && b.x < x + w && z < b.z + b.d && b.z < z + d;
};

const tunnel = (rect: Rect): Hall => ({
  ...{ ...rect, level: -1, dress: "tunnel" },
});

/** Une galerie de mine qui passe sous la carte */
export const mine = (sketch: Sketch): boolean =>
  entrances(sketch, (a, b) => {
    const halls = gallery(a, b);
    return halls && opened(halls.map(tunnel), [a, b]);
  });

/** Un tripot caché sous terre, au milieu d'une galerie */
export const speakeasy = (sketch: Sketch): boolean => {
  const { dice, ground } = sketch;
  return entrances(sketch, (a, b) => {
    const halls = gallery(a, b);
    const long = halls?.findIndex(({ w, d }) => Math.max(w, d) >= 13) ?? -1;
    if (!halls || long < 0) {
      return null;
    }
    const { x, z, w, d } = halls[long]!;
    const [wide, deep] = [dice.int(8, 9), dice.int(7, 8)];
    const flat = w >= d;
    const from = Math.floor(((flat ? w : d) - wide) / 2);
    const [low, high] = flat
      ? [1, ground.d - deep - 1]
      : [1, ground.w - deep - 1];
    const across = Math.min(high, Math.max(low, (flat ? z : x) - 2));
    const den: Hall = {
      ...(flat
        ? { x: x + from, z: across, w: wide, d: deep }
        : { x: across, z: z + from, w: deep, d: wide }),
      ...{ level: -1, dress: "saloon", finish: { ceiling: "dark" } },
    };
    const rest = flat
      ? [
          { x, z, w: from, d },
          { x: x + from + wide, z, w: w - from - wide, d },
        ]
      : [
          { x, z, w, d: from },
          { x, z: z + from + wide, w, d: d - from - wide },
        ];
    const others = halls.filter((_, k) => k !== long);
    // (une grande pièce ne mord ni sur les caves, ni sur l'autre galerie)
    return [a, b, ...others].some((one) => touches(one, den))
      ? null
      : opened([...[...others, ...rest].map(tunnel), den], [a, b]);
  });
};
const touches = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;

/** Des choses posées autour d'un point, tournées avec lui */
function cluster(
  sketch: Sketch,
  { x, z }: { readonly x: number; readonly z: number },
  list: readonly (readonly [
    piece: string,
    dx: number,
    dz: number,
    turn: number,
  ])[],
): void {
  sketch.things.push(
    ...list.map(([piece, dx, dz, turn]): Thing => ({
      ...{ piece, x: x + dx, z: z + dz },
      ...(turn ? { turn } : {}),
    })),
  );
}

/** Une diligence dévalisée en travers du chemin, son or par terre */
export function holdUp(sketch: Sketch): void {
  const { dice, roads, ground } = sketch;
  const road = roads[0] ?? grown(ground, -2);
  const [x, z] = [
    Math.round(road.x + road.w * (0.3 + 0.4 * dice.next())),
    road.z + road.d / 2,
  ];
  cluster(sketch, { x, z }, [
    ...([["diligence", 0, 0, dice.pick([0, 90])]] as const),
    ...([["coffre", 2.6, 1.2, 0]] as const),
    ...([
      ["valises", -2.4, 1.3, 40],
      ["sac", -2.7, -1.1, 70],
    ] as const),
    ...([
      ["lingots", 2.7, 0.2, 20],
      ["pieces-or", 3.3, 0.8, 0],
    ] as const),
    ...([
      ["pieces-or", 2.1, 2, 50],
      ["crane", -3.2, 0.2, 200],
    ] as const),
  ]);
  sketch.claim({ x: x - 4, z: Math.floor(z) - 2, w: 8, d: 4 });
  sketch.landmark = { x, z };
}

/** Un cimetière clôturé, dans le plus grand coin libre */
export function graveyard(sketch: Sketch): boolean {
  const { dice } = sketch;
  const size = [
    [12, 10],
    [10, 8],
    [8, 7],
  ].find(([w, d]) => spotsFor(sketch, w!, d!, 1).length > 0);
  if (!size) {
    return false;
  }
  const [w, d] = size as [number, number];
  const at = dice.pick(spotsFor(sketch, w, d, 1));
  const gate = 3 * Math.floor(w / 6) + 1;
  sketch.claim({ ...at, w, d });
  sketch.fences.push(
    { ...at, along: "x", long: gate },
    { x: at.x + gate + 3, z: at.z, along: "x", long: w - gate - 3 },
    { x: at.x, z: at.z + d, along: "x", long: w - 3 },
    { ...at, along: "z", long: d },
    { x: at.x + w, z: at.z, along: "z", long: d },
  );
  for (let j = 0; j < Math.floor((d - 2) / 3); j++) {
    for (let i = 0; i < Math.floor((w - 1) / 2.5); i++) {
      if (dice.chance(0.8)) {
        const [x, z] = [at.x + 1.6 + 2.5 * i, at.z + 2.6 + 3 * j];
        cluster(sketch, { x, z }, [
          [dice.pick(["tombe", "tombe", "croix-pierre"]), 0, 0, 0],
          ...(dice.chance(0.4)
            ? ([["fleurs-tombe", 0.1, 0.5, 0]] as const)
            : []),
        ]);
      }
    }
  }
  return true;
}

/** Une fosse où l'on se bat au corps à corps, ou une butte à tenir ; faux sans la place */
export function heart(
  sketch: Sketch,
  room: Rect,
  high: -3 | -2 | 2 | 3.8,
): boolean {
  const { dice } = sketch;
  const long = 2 * Math.ceil(Math.abs(high));
  const flat = room.w >= room.d;
  const [most, wide] = flat ? [room.w, room.d] : [room.d, room.w];
  const [w, d] = [most - 2 * long - 4, wide - 5].map((v) => Math.min(v, 13));
  if (w! < 6 || d! < 5) {
    return false;
  }
  const [cx, cz] = [room.x + room.w / 2, room.z + room.d / 2];
  const [a, b] = flat ? [w!, d!] : [d!, w!];
  const [x, z] = [Math.round(cx - a / 2), Math.round(cz - b / 2)];
  sketch.mounds.push({ x, z, w: a, d: b, high });
  const lane = Math.min(4, flat ? b : a);
  const [p, q] = [dice.int(0, d! - lane), dice.int(0, d! - lane)];
  // Une rampe à chaque bout, en face ou en biais
  sketch.ramps.push(
    ...(flat
      ? ([
          { x: x - long, z: z + p, w: long, d: lane, to: "e" },
          { x: x + a, z: z + q, w: long, d: lane, to: "w" },
        ] as const)
      : ([
          { x: x + p, z: z - long, w: lane, d: long, to: "s" },
          { x: x + q, z: z + b, w: lane, d: long, to: "n" },
        ] as const)),
  );
  sketch.dig({ x, z, w: a, d: b });
  sketch.claim(grown({ x, z, w: a, d: b }, 1));
  sketch.ramps.forEach((ramp) => sketch.claim(ramp));
  sketch.landmark = { x: x + a / 2, z: z + b / 2 };
  return true;
}
