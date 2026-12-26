import {
  type Hall,
  type Place,
  type Rect,
  SIDES,
  type Side,
} from "../blueprint";
import { FULL } from "../model";
import type { Dice } from "./dice";
import { barn, cabin, corral, homeIn, ruin, shop } from "./homes";
import { across, Pierced, seamOf } from "./seams";
import { Sketch } from "./sketch";
import { holdUp, lone } from "./twists";

/** Un escalier par étage dans cette pièce-là, l'un contre un mur, le suivant contre l'autre */
const CORE = { w: 6, d: 10 } as const;
/** Une pièce : son plus petit et son plus grand côté (cases) */
const ROOM = { least: 5, most: 11, area: 72 } as const;

/** Une pièce, à un étage */
interface Leaf extends Rect {
  readonly level: number;
  readonly core?: true;
  readonly tall?: true;
  /** Le corps de bâtiment dont elle fait partie */
  readonly wing: number;
}

/** Un corps de bâtiment : les mêmes murs porteurs à tous les étages */
interface Wing extends Rect {
  /** Combien d'étages il a */
  readonly high: number;
}

/** Coupe ce rectangle en pièces */
function rooms(dice: Dice, rect: Rect): Rect[] {
  const { x, z, w, d } = rect;
  const { least, most, area } = ROOM;
  const long = Math.max(w, d);
  const roomy = w * d > area && dice.chance(0.85);
  if (long < 2 * least || (long <= most && !roomy)) {
    return [rect];
  }
  const wide = w === d ? dice.chance(0.5) : w > d;
  const at = dice.int(least, long - least);
  return wide
    ? [
        ...rooms(dice, { x, z, w: at, d }),
        ...rooms(dice, { x: x + at, z, w: w - at, d }),
      ]
    : [
        ...rooms(dice, { x, z, w, d: at }),
        ...rooms(dice, { x, z: z + at, w, d: d - at }),
      ];
}

/** Ce qu'il y a dans chaque sorte de bâtisse, du bas vers le haut */
const THEMES: readonly {
  readonly core: string;
  readonly low: readonly string[];
  readonly high: readonly string[];
  readonly facade: string;
}[] = [
  {
    // Un hôtel
    ...{ core: "lobby", facade: "cream" },
    low: ["saloon", "kitchen", "parlor", "office", "store", "saloon"],
    high: ["suite", "house", "suite", "parlor", "house"],
  },
  {
    // Un ranch
    ...{ core: "cabin", facade: "barn" },
    low: ["barn", "kitchen", "cabin", "store", "parlor", "barn"],
    high: ["house", "cabin", "suite", "office"],
  },
  {
    // Une mission
    ...{ core: "adobe", facade: "adobe" },
    low: ["adobe", "adobe", "kitchen", "cellar", "store", "saloon"],
    high: ["adobe", "house", "office", "adobe"],
  },
  {
    // Un tripot
    ...{ core: "saloon", facade: "plum" },
    low: ["saloon", "parlor", "saloon", "kitchen", "lobby", "store"],
    high: ["parlor", "suite", "lobby", "suite"],
  },
];

/** Où se met la cage d'escalier dans ce rectangle, et les ailes autour d'elle */
function split(dice: Dice, rect: Rect): { core: Rect; wings: Rect[] } {
  const { x, z, w, d } = rect;
  const { least } = ROOM;
  const { w: cw, d: cd } = CORE;
  const spots = [0, w - cw].concat(
    Array.from(
      { length: Math.max(0, w - cw - 2 * least + 1) },
      (_, k) => k + least,
    ),
  );
  const at = dice.pick(spots.filter((v) => v >= 0 && (v === 0 || v >= least)));
  // (trop peu de profondeur derrière elle : elle la prend toute)
  const deep = d - cd >= least ? cd : d;
  const north = dice.chance(0.5);
  const core = { x: x + at, z: north ? z : z + d - deep, w: cw, d: deep };
  const rest: Rect[] = [
    { x, z, w: at, d },
    { x: x + at + cw, z, w: w - at - cw, d },
    { x: x + at, z: north ? z + deep : z, w: cw, d: d - deep },
  ];
  return { core, wings: rest.filter((one) => one.w > 0 && one.d > 0) };
}

/** Une grande bâtisse et presque pas de dehors : dix à trente pièces, un à trois étages */
export function building(dice: Dice, extent: number): Sketch {
  const deep = Math.max(16, Math.round(extent * (0.7 + 0.2 * dice.next())));
  const sketch = new Sketch(dice, extent, deep);
  const margin = extent <= 20 ? 2 : extent <= 40 ? 4 : dice.int(5, 7);
  // (sur un grand terrain, il en reste pour les dépendances)
  const most = extent >= 60 ? { w: 35, d: 28 } : { w: 42, d: 30 };
  const [w, d] = [
    Math.min(most.w, extent - 2 * margin),
    Math.min(most.d, deep - 2 * margin),
  ];
  const [x, z] = [Math.floor((extent - w) / 2), Math.floor((deep - d) / 2)];
  const theme = dice.pick(THEMES);
  const court = w >= 30 && d >= 26;
  const wings: Wing[] = [];
  const cores: Rect[] = [];
  const floors = extent <= 20 || w * d > 700 ? 2 : dice.int(2, 3);
  const add = (part: Rect) => {
    const { core, wings: rest } = split(dice, part);
    cores.push(core);
    const highs = rest.map(() =>
      dice.chance(0.25) ? 1 : dice.int(Math.min(2, floors), floors),
    );
    // (au moins une aile monte aussi haut que l'escalier)
    highs[dice.int(0, highs.length - 1)] = floors;
    rest.forEach((one, k) => wings.push({ ...one, high: highs[k]! }));
  };
  let yard: Rect | null = null;
  if (court) {
    // Quatre ailes autour d'une cour, où il y a une mare
    const [cw, cd] = [dice.int(9, w - 20), dice.int(7, d - 19)];
    const [cx, cz] = [dice.int(8, w - cw - 8), dice.int(CORE.d, d - cd - 9)];
    yard = { x: x + cx, z: z + cz, w: cw, d: cd };
    add({ x, z, w, d: cz });
    const south = d - cz - cd;
    if (south >= CORE.d) {
      add({ x, z: z + cz + cd, w, d: south });
    } else {
      wings.push({ x, z: z + cz + cd, w, d: south, high: 1 });
    }
    wings.push({ x, z: z + cz, w: cx, d: cd, high: dice.int(1, 2) });
    wings.push({
      ...{ x: x + cx + cw, z: z + cz, w: w - cx - cw, d: cd },
      high: dice.int(1, 2),
    });
  } else if (w >= 32) {
    const at = Math.floor(w / 2) + dice.int(-2, 2);
    add({ x, z, w: at, d });
    add({ x: x + at, z, w: w - at, d });
  } else {
    add({ x, z, w, d });
  }
  const leaves = cores.flatMap((core): Leaf[] =>
    Array.from({ length: floors }, (_, level) => ({
      ...{ ...core, level, core: true, wing: -1 },
    })),
  );
  wings.forEach(({ high, ...rect }, wing) => {
    const same = rooms(dice, rect);
    // Une grande salle haute de deux étages, que l'étage regarde d'en haut
    const grand =
      high === 2 && same.length > 1 && dice.chance(0.6)
        ? same.reduce((a, b) => (b.w * b.d > a.w * a.d ? b : a))
        : null;
    for (let level = 0; level < high; level++) {
      const cut = grand || dice.chance(0.4) ? same : rooms(dice, rect);
      leaves.push(
        ...cut
          .filter((one) => level === 0 || one !== grand)
          .map((one): Leaf => ({
            ...{ ...one, level, wing },
            ...(one === grand ? { tall: true } : {}),
          })),
      );
    }
  });
  const halls = join(dice, reached(leaves), theme);
  sketch.stamp(
    {
      ...{ w: 0, d: 0, halls, spawns: [], arms: [] },
      flights: cores.flatMap((core) =>
        Array.from({ length: floors - 1 }, (_, level) => ({
          ...{ x: level % 2 ? core.x + CORE.w - 2 : core.x, z: core.z + 2 },
          ...{ level, to: level % 2 ? ("s" as const) : ("n" as const) },
        })),
      ),
    },
    ...[0, 0],
  );
  if (yard) {
    const [cw, cd] = [yard.w - 4, yard.d - 4];
    sketch.pools.push({ x: yard.x + 2, z: yard.z + 2, w: cw, d: cd });
    sketch.claim(yard);
  } else if (!vault(sketch, cores)) {
    holdUp(sketch);
  }
  if (extent >= 60) {
    outbuildings(sketch, extent, { x: x + w / 2, z: z + d + 2 });
  }
  return sketch;
}

/** Autour d'une grande bâtisse : ses dépendances, et un sentier jusqu'à elle */
function outbuildings(sketch: Sketch, extent: number, gate: Place): void {
  const { dice } = sketch;
  const homes = dice.shuffled([barn, corral, cabin, ruin, cabin, shop, cabin]);
  for (const home of homes.slice(0, extent / 14)) {
    const [w, d] = extent >= 80 ? [13, 12] : [8, 8];
    const stamp = homeIn(dice, [home], w, d) ?? homeIn(dice, [cabin], w, d);
    if (stamp && sketch.weight < 0.6 * FULL) {
      lone(sketch, stamp, 2, gate);
    }
  }
}

/** Ce qu'on trouve sous une bâtisse */
const VAULTS = ["saloon", "adobe", "cellar"] as const;

/** Une cave qu'on n'attend pas : un tripot ou une chapelle, d'une cage d'escalier à l'autre */
function vault(sketch: Sketch, cores: readonly Rect[]): boolean {
  const { dice, ground } = sketch;
  const [one, two] = [...cores].sort((a, b) => a.x - b.x) as [Rect, Rect?];
  // L'escalier descend contre le mur de l'est : on en sort par l'est, ou par derrière
  const under = ({ x, z }: Rect, east: boolean): Hall => ({
    ...{ x: east ? x + 2 : x, z, w: CORE.w, d: 9, level: -1, dress: "cellar" },
  });
  const wide = two ? two.x - one.x - 8 : dice.int(8, 10);
  const east = !!two || one.x + 8 + wide < ground.w;
  if (two && (Math.abs(two.z - one.z) > 4 || wide > 18 || wide < 5)) {
    return false;
  }
  const halls: Hall[] = [
    ...[under(one, east), ...(two ? [under(two, false)] : [])],
    {
      ...{ x: east ? one.x + 8 : one.x - wide, w: wide },
      ...{ z: Math.max(one.z, two?.z ?? 0), d: 8, level: -1 },
      ...{ dress: dice.pick(VAULTS), finish: { ceiling: "dark" } },
    },
  ];
  if (!halls.every((hall) => sketch.solid(hall))) {
    return false;
  }
  const flights = [one, ...(two ? [two] : [])].map(({ x, z }) => ({
    ...{ x: x + CORE.w - 2, z: z + 2, level: -1, to: "s" as const },
  }));
  sketch.stamp(
    { ...{ w: 0, d: 0, halls, spawns: [], arms: [] }, flights },
    ...[0, 0],
  );
  return true;
}

/** Entre deux pièces : une porte possible */
interface Way {
  readonly a: number;
  readonly b: number;
  readonly side: Side;
  readonly from: number;
  readonly to: number;
}

/** Les cases du côté d'une cage où passe un escalier : on n'y ouvre rien */
const barred = ({ z }: Rect, side: Side): readonly [number, number] | null =>
  side === "w" || side === "e" ? [z + 2, z + 8] : null;

function waysOf(leaves: readonly Leaf[]): Way[] {
  return leaves.flatMap((a, k) =>
    leaves.slice(k + 1).flatMap((b, n) => {
      const seam = a.level === b.level ? seamOf(a, b) : null;
      return seam
        ? cleared(a, b, seam).map((one) => ({ ...one, a: k, b: k + 1 + n }))
        : [];
    }),
  );
}

/** Quelles pièces sont déjà reliées : une cage d'escalier relie ses étages */
function groups(leaves: readonly Leaf[]) {
  const root = leaves.map((leaf, k) =>
    leaf.core ? leaves.findIndex((one) => one.core && meets(one, leaf)) : k,
  );
  const top = (k: number): number => (root[k] === k ? k : top(root[k]!));
  return { top, link: (a: number, b: number) => (root[top(a)] = top(b)) };
}

/** Sans les pièces où rien ne peut mener */
function reached(leaves: readonly Leaf[]): readonly Leaf[] {
  const { top, link } = groups(leaves);
  waysOf(leaves).forEach(({ a, b }) => link(a, b));
  const heart = top(leaves.findIndex(({ core }) => core));
  return leaves.filter((_, k) => top(k) === heart);
}

/** Relie toutes les pièces, et ouvre la bâtisse sur le dehors */
function join(
  dice: Dice,
  leaves: readonly Leaf[],
  theme: (typeof THEMES)[number],
): Hall[] {
  const facades = [theme.facade, dice.pick(["red", "teal", theme.facade])];
  const roofed = (leaf: Leaf): boolean =>
    leaves.some(
      (one) =>
        one.level === leaf.level + (leaf.tall ? 2 : 1) && meets(one, leaf),
    );
  // Le toit d'une aile basse est une terrasse, si l'étage d'à côté peut y sortir
  const flat = new Map<number, boolean>();
  const isFlat = ({ wing }: Leaf) => {
    if (!flat.has(wing)) {
      flat.set(wing, dice.chance(0.65));
    }
    return flat.get(wing)!;
  };
  const order = dice.shuffled(theme.low);
  const above = dice.shuffled(theme.high);
  const pierced = leaves.map((leaf, k) => {
    const { x, z, w, d, level, core, tall } = leaf;
    const list = level > 0 ? above : order;
    const dress = core ? theme.core : list[k % list.length]!;
    const top = !roofed(leaf) && isFlat(leaf) ? "terrace" : undefined;
    return new Pierced({
      ...{ x, z, w, d, dress },
      ...(level ? { level } : {}),
      ...(tall ? { tall: 2 } : {}),
      ...(top ? { top, rim: "parapet" } : {}),
      finish: { facade: facades[Math.max(0, leaf.wing) % 2]! },
    });
  });
  const ways: Way[] = [];
  leaves.forEach((a, k) =>
    leaves.slice(k + 1).forEach((b, n) => {
      const seam = a.level === b.level ? seamOf(a, b) : null;
      if (seam) {
        ways.push(
          ...cleared(a, b, seam).map((one) => ({ ...one, a: k, b: k + 1 + n })),
        );
      }
    }),
  );
  // De quoi aller partout, puis des portes en plus pour ne jamais être coincé
  const { top, link } = groups(leaves);
  for (const { a, b, side, from, to } of dice.shuffled(ways)) {
    const [p, q] = [top(a), top(b)];
    if (p === q && !dice.chance(0.3)) {
      continue;
    }
    const roomy = to - from >= 4;
    const kind = roomy && dice.chance(0.4) ? "arch" : "door";
    // (loin des angles si l'on peut ; ailleurs quand la place est prise)
    const [low, high] = roomy ? [from + 1, to - 3] : [from, to - 2];
    const spots = Array.from({ length: high - low + 1 }, (_, k) => low + k);
    const at = dice
      .shuffled(spots)
      .find((one) => pierced[a]!.cut(side, one, kind));
    if (at !== undefined) {
      pierced[b]!.cut(across(side), at, kind);
      link(p, q);
    }
  }
  balconies(leaves, pierced);
  outlets(dice, leaves, pierced);
  return pierced.map(({ done, hall }) =>
    hall.tall ? { ...done, upper: gallery(done) } : done,
  );
}

/** En haut d'une grande salle : des fenêtres dehors, au-dessus de celles du bas */
const gallery = ({ walls }: Hall): Hall["upper"] =>
  Object.fromEntries(
    SIDES.map((side) => {
      const wall = walls![side]!;
      return [
        side,
        typeof wall === "string"
          ? wall
          : wall.filter(({ kind }) => kind === "window"),
      ];
    }),
  );

const meets = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;

/** Ce couloir de contact, sans les marches d'une cage d'escalier */
function cleared(
  a: Leaf,
  b: Leaf,
  { side, from, to }: { side: Side; from: number; to: number },
): Omit<Way, "a" | "b">[] {
  const bars = [
    a.core ? barred(a, side) : null,
    b.core ? barred(b, across(side)) : null,
  ].filter((one) => one !== null);
  let spans = [[from, to]];
  for (const [low, high] of bars) {
    spans = spans.flatMap(([p, q]) => [
      [p!, Math.min(q!, low)],
      [Math.max(p!, high), q!],
    ]);
  }
  return spans
    .filter(([p, q]) => q! - p! >= 2)
    .map(([p, q]) => ({ side, from: p!, to: q! }));
}

/** L'étage se penche sur la grande salle : une balustrade à la place du mur */
function balconies(leaves: readonly Leaf[], pierced: readonly Pierced[]): void {
  const grand = leaves.filter(({ tall }) => tall);
  leaves.forEach((leaf, k) => {
    for (const hall of grand) {
      const seam = leaf.level === 1 ? seamOf(leaf, hall) : null;
      if (seam && !leaf.core && seam.to - seam.from >= 3) {
        const { side, from, to } = seam;
        pierced[k]!.cut(side, from, "rail", to - from);
      }
    }
  });
}

/** Des portes et des fenêtres vers le dehors, la cour et les terrasses */
function outlets(
  dice: Dice,
  leaves: readonly Leaf[],
  pierced: readonly Pierced[],
): void {
  const taken = (level: number, x: number, z: number): Leaf | undefined =>
    leaves.find(
      (one) =>
        (one.level === level || (one.tall && one.level === level - 1)) &&
        x >= one.x &&
        x < one.x + one.w &&
        z >= one.z &&
        z < one.z + one.d,
    );
  const doors: { k: number; side: Side; at: number }[] = [];
  leaves.forEach((leaf, k) => {
    const { x, z, w, d, level, core } = leaf;
    for (const side of SIDES) {
      const flat = side === "n" || side === "s";
      const [start, long] = flat ? [x, w] : [z, d];
      const bar = core ? barred(leaf, side) : null;
      const beyond = (at: number): [number, number] =>
        flat
          ? [at, side === "n" ? z - 1 : z + d]
          : [side === "w" ? x - 1 : x + w, at];
      const open = (at: number) => !taken(level, ...beyond(at));
      const terrace = (at: number) => {
        const under = level > 0 && taken(level - 1, ...beyond(at));
        return (
          !!under && pierced[leaves.indexOf(under)]!.hall.top === "terrace"
        );
      };
      let linked = false;
      for (let at = start + 1; at + 2 < start + long; at++) {
        const both = (test: (at: number) => boolean) =>
          test(at) && test(at + 1);
        if (!both(open)) {
          continue;
        }
        const stairs = bar && at < bar[1] && at + 2 > bar[0];
        if (level > 0 && !linked && !stairs && both(terrace)) {
          linked = pierced[k]!.cut(side, at, "door");
          at += 2;
        } else if (level === 0 && !stairs && dice.chance(0.25)) {
          doors.push({ k, side, at });
          at += 3;
        } else if (dice.chance(0.6)) {
          pierced[k]!.cut(side, at, "window");
          at += dice.int(2, 4);
        }
      }
    }
  });
  // Une porte par pièce au plus, et de chaque côté autant que possible
  const used = new Set<number>();
  const sides = new Map<Side, number>();
  for (const { k, side, at } of dice.shuffled(doors)) {
    const some = sides.get(side) ?? 0;
    const kind = used.has(k) || some >= 3 ? "window" : "door";
    if (pierced[k]!.cut(side, at, kind) && kind === "door") {
      used.add(k);
      sides.set(side, some + 1);
    }
  }
}
