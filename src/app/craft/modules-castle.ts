import {
  type Blueprint,
  HALF,
  type Hall,
  type Side,
  type Thing,
  type Wall,
} from "./blueprint";
import { moved, round } from "./contents";
import { CASTLE_LOTS } from "./lots-castle";
import type { Module } from "./modules";
import { type Stamp, turned } from "./stamp";
import { turnTo } from "./thing-box";

type Four = readonly [x: number, z: number, w: number, d: number];
const room = (
  [x, z, w, d]: Four,
  dress: string,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: `castle/${dress}`, ...more });

const thing = (
  piece: string,
  x: number,
  z: number,
  more: Partial<Thing> = {},
): Thing => ({ piece: `castle/${piece}`, x, z, ...more });

const levelled = (level: number) => (level ? { level } : {});
/** Une torche sur le mur de ce côté-là : `at` le long du mur, `line` sa ligne */
function torch(side: Side, line: number, at: number, level = 0): Thing {
  const off = HALF + 0.074;
  const near = round(side === "n" || side === "w" ? line + off : line - off);
  const [x, z] = side === "n" || side === "s" ? [at, near] : [near, at];
  const turn = turnTo("n", side);
  return thing("torche", x, z, {
    ...{ y: 2.1, ...levelled(level) },
    ...(turn ? { turn } : {}),
  });
}
const wheel = (x: number, z: number, level = 0): Thing =>
  thing("lustre", x, z, { y: 3.4, ...levelled(level) });

/** Les meubles d'un ensemble, son coin nord-ouest là, après des quarts de tour */
function lot(id: string, x: number, z: number, quarters = 0): readonly Thing[] {
  const { w, d, things } = CASTLE_LOTS.find(
    (one) => one.id === `castle/${id}`,
  )!;
  let one: Stamp = { ...{ w, d, things }, halls: [], spawns: [], arms: [] };
  for (let k = 0; k < quarters; k++) {
    one = turned(one);
  }
  return moved(one, (i, j) => [i + x, j + z], 0).things!;
}

/** Des vitraux de deux cases, à ces places du mur */
const stained = (...at: readonly number[]): Wall =>
  at.map((one) => ({ at: one, kind: "curtain" }));

const stamp = (
  [w, d]: readonly [number, number],
  halls: readonly Hall[],
  things: readonly Thing[] = [],
  more: Partial<Pick<Blueprint, "flights" | "gadgets" | "wires">> = {},
): Stamp => ({ ...{ w, d, halls, things, spawns: [], arms: [] }, ...more });

/** Un toit plat, que bordent des créneaux */
const FLAT = { top: "terrace" } as const;
/** On entre par le sud, et le jour vient du nord ; contre une autre salle, tout s'ouvre seul */
const LONE = { s: "door", n: "window" } as const;

/**
 * Deux étages et une terrasse à créneaux, reliés par deux escaliers ; celui du haut est au
 * milieu, loin du bord. À l'étage, une porte de
 * chaque côté attend un rempart : sans lui, elle est murée.
 */
function watch(): Stamp {
  const side = [{ at: 8, kind: "door" }] as const;
  return stamp(
    [6, 10],
    [
      room([0, 0, 6, 10], "keep", {
        walls: { s: "door", n: "window", e: "door" },
      }),
      room([0, 0, 6, 10], "armory", {
        ...{ ...FLAT, level: 1 },
        walls: { n: "window", s: "window", e: side, w: side },
      }),
    ],
    [
      ...[torch("n", 0, 0.6), torch("s", 10, 5.2), torch("e", 6, 1.4)],
      ...[torch("w", 0, 6.8, 1), torch("e", 6, 7.2, 1), torch("n", 0, 1, 1)],
      ...[thing("tonneau-lances", 5.4, 3), thing("boulets", 5.4, 7.6)],
      thing("tabouret", 3, 1.2),
      thing("longue-vue", 0.95, 0.95, { level: 2 }),
      thing("epouvantail", 4.4, 0.7, { level: 2 }),
      thing("boulets", 0.7, 9.3, { level: 2 }),
    ],
    {
      flights: [
        { x: 0, z: 2, to: "n" },
        { x: 2, z: 2, level: 1, to: "s" },
      ],
    },
  );
}

/** Un passage que coupe une herse, et une salle de garde de chaque côté, derrière elle */
function porch(): Stamp {
  const guard = (x: number, side: "e" | "w"): Hall =>
    room([x, 0, 3, 4], "armory", {
      ...FLAT,
      walls: { n: "window", [side]: [{ at: 2, kind: "door" }] },
    });
  return stamp(
    [10, 4],
    [
      room([3, 0, 4, 2], "keep", { ...FLAT, walls: { n: "arch", s: "arch" } }),
      room([3, 2, 4, 2], "keep", { ...FLAT, walls: { s: "arch" } }),
      ...[guard(0, "e"), guard(7, "w")],
    ],
    [
      ...[torch("w", 3, 1), torch("e", 7, 1)],
      ...[torch("n", 2, 3.4), torch("n", 2, 6.6, 0)],
      ...[torch("w", 0, 2), torch("e", 10, 2)],
      ...[thing("ecu", 1.5, 3.825, { y: 1.9, turn: 180 })],
      ...[thing("tonneau-lances", 9.4, 3.4), thing("tabouret", 0.6, 3.4)],
    ],
    {
      gadgets: [
        { id: 1, kind: "gate", x: 5, z: 2, to: "n" },
        { id: 2, kind: "button", x: 3.5, z: 1.825, to: "n" },
        { id: 3, kind: "button", x: 6.5, z: 2.175, to: "s" },
        { id: 4, kind: "button", x: 2.825, z: 1, to: "w" },
      ],
      wires: [2, 3, 4].map((from) => ({ from, to: 1 })),
    },
  );
}

/** Une casemate, le chemin de ronde dessus, et l'escalier de pierre qui y monte de la cour */
function walk(): Stamp {
  return stamp(
    [10, 5],
    [
      room([0, 0, 10, 3], "keep", {
        ...FLAT,
        walls: {
          s: [{ at: 0, kind: "door" }],
          n: [
            { at: 2, kind: "window" },
            { at: 6, kind: "window" },
          ],
        },
      }),
      // (le palier de l'escalier, au-dessus d'un réduit)
      room([8, 3, 2, 2], "keep", { ...FLAT, walls: { n: "door" } }),
      // (des pavés dessous : l'escalier est de la pierre de sa salle)
      room([0, 3, 8, 2], "court", {
        walls: { s: "none", w: "none", e: "wall" },
      }),
    ],
    [
      torch("n", 3, 2.9),
      ...[torch("n", 0, 1), torch("n", 0, 5), torch("e", 10, 4)],
      ...[thing("tonneau", 9.4, 0.6), thing("sac", 9.5, 1.3)],
      thing("boulets", 0.6, 0.6, { level: 1 }),
    ],
    { flights: [{ x: 2, z: 3, to: "e" }] },
  );
}

/** Le banquet sur deux étages, le trône sous la tribune, et un escalier de chaque côté */
function throne(): Stamp {
  const table = (x: number, flip: 1 | -1): Thing[] => [
    thing("table-banquet", x, 7),
    ...[-1.05, 1.05].map((dx) => thing("banc", x + dx, 7)),
    thing("chandelle", x + 0.3 * flip, 6.1, { y: 0.96 }),
    ...[6.7, 7.9].map((z) => ({
      ...thing("", round(x - 0.3 * flip), z, { y: 0.96 }),
      piece: "cruche",
    })),
  ];
  return stamp(
    [12, 12],
    [
      room([0, 3, 12, 9], "hall", {
        ...{ ...FLAT, tall: 2 },
        walls: {
          s: [
            ...[{ at: 1, kind: "curtain" } as const],
            ...[{ at: 5, kind: "arch" } as const],
            ...[{ at: 9, kind: "curtain" } as const],
          ],
          ...{
            w: [{ at: 6, kind: "door" }],
            e: [{ at: 6, kind: "door" }],
          },
        },
        upper: { s: stained(1, 5, 9), w: stained(6), e: stained(6) },
      }),
      room([0, 0, 12, 3], "hall", {
        ...{ walls: { s: "none" }, finish: { floor: "castle/carpet" } },
      }),
      room([0, 0, 12, 3], "hall", {
        ...{ ...FLAT, level: 1 },
        walls: {
          n: stained(2, 5, 8),
          s: [
            { at: 0, kind: "none", long: 2 },
            { at: 2, kind: "rail", long: 8 },
            { at: 10, kind: "none", long: 2 },
          ],
        },
      }),
    ],
    [
      ...lot("trone", 3.5, 0),
      ...[torch("n", 0, 1.5), torch("n", 0, 10.5)],
      ...[torch("w", 0, 1.5, 1), torch("e", 12, 1.5, 1)],
      ...[...table(4.1, 1), ...table(7.9, -1)],
      ...[wheel(6, 5.5, 1), wheel(6, 9.5, 1)],
      ...[thing("armure-calecon", 3.8, 11.5, { turn: 180 })],
      ...[thing("armure-calecon", 8.2, 11.5, { turn: 180 })],
    ],
    {
      flights: [
        { x: 0, z: 3, to: "n" },
        { x: 10, z: 3, to: "n" },
      ],
    },
  );
}

/** Une nef de deux étages, des vitraux de haut en bas, et la Sainte Cuisse au bout */
function chapel(): Stamp {
  return stamp(
    [7, 9],
    [
      room([0, 0, 7, 9], "chapel", {
        ...{ tall: 2, top: "gable" },
        walls: {
          ...{ s: "arch", w: stained(2, 5) },
          e: [
            { at: 2, kind: "curtain" },
            { at: 7, kind: "door" },
          ],
        },
        upper: {
          n: stained(1, 4),
          s: stained(2),
          w: stained(2, 5),
          e: stained(2, 5),
        },
      }),
    ],
    [
      ...lot("chapelle", 0, 0),
      ...[wheel(3.5, 5, 1), torch("w", 0, 7.8), torch("e", 7, 6.3)],
      thing("corde-cloche", 1, 8.2, { y: 7.2 }),
    ],
  );
}

/** Un mur de livres qui pivote, et l'atelier que le mage croit secret */
function books(): Stamp {
  return stamp(
    [12, 7],
    [
      room([0, 0, 8, 7], "library", {
        walls: { s: "door", w: "door", e: [{ at: 4, kind: "door" }] },
      }),
      room([8, 0, 4, 7], "mage"),
    ],
    [
      ...[...lot("rayonnages", 0, 0), wheel(4.5, 4)],
      ...[thing("bibliotheque", 6.6, 0.395, { turn: 270 })],
      ...[thing("bibliotheque", 1.6, 6.605, { turn: 90 })],
      ...lot("mage", 9, 0, 1),
      ...[torch("n", 0, 8.6), torch("s", 7, 9.6)],
      thing("crocodile", 10, 5.4, { y: 2.6 }),
    ],
    { gadgets: [{ id: 1, kind: "secret", x: 8, z: 5, to: "w" }] },
  );
}

/** On descend dans la salle des gardes ; derrière ses barreaux, trois cachots */
function jail(): Stamp {
  const cell = (x: number, w: number, door: number): Hall =>
    room([x, 4, w, 3], "jail", {
      walls: {
        n: [
          { at: 0, kind: "bars", long: door },
          { at: door, kind: "door" },
          ...(door + 2 < w
            ? [{ at: door + 2, kind: "bars", long: w - door - 2 } as const]
            : []),
        ],
        ...{ w: "wall", e: "wall" },
      },
    });
  return stamp(
    [11, 7],
    [
      room([0, 0, 11, 4], "jail"),
      ...[cell(0, 3, 1), cell(3, 5, 1), cell(8, 3, 1)],
    ],
    [
      ...[...lot("cachot", 0, 5, 2), ...lot("cachot", 8, 5, 2)],
      ...[torch("w", 0, 3), torch("e", 11, 3), torch("e", 8, 5.5)],
      ...[torch("w", 0, 4.6), torch("e", 11, 4.6)],
      ...[thing("table-chatouilles", 5.4, 5.8)],
      ...[thing("plumeaux", 7.5, 6.5), thing("plumeaux", 3.5, 6.5)],
      ...[thing("tonneau", 10.4, 0.7), thing("tabouret", 10.4, 1.7)],
    ],
    { flights: [{ x: 2, z: 0, to: "e" }] },
  );
}

/** Les salles du château, dans l'ordre de la bande */
export const CASTLE_MODULES: readonly Module[] = [
  {
    ...{ id: "castle/petite", name: "Petite" },
    stamp: stamp(
      [4, 4],
      [room([0, 0, 4, 4], "keep", { walls: LONE })],
      [torch("w", 0, 2), torch("e", 4, 2)],
    ),
  },
  {
    ...{ id: "castle/grande", name: "Grande" },
    // (assez longue pour un escalier)
    stamp: stamp(
      [10, 8],
      [room([0, 0, 10, 8], "hall", { walls: LONE })],
      [wheel(5, 4), torch("w", 0, 4), torch("e", 10, 4)],
    ),
  },
  {
    ...{ id: "castle/couloir", name: "Couloir" },
    stamp: stamp(
      [6, 2],
      [room([0, 0, 6, 2], "keep", { walls: { w: "door", e: "door" } })],
      [torch("n", 0, 1.5), torch("s", 2, 4.5)],
    ),
  },
  {
    ...{ id: "castle/angle", name: "Angle" },
    stamp: stamp(
      [5, 5],
      [
        room([0, 0, 5, 2], "keep", { walls: { e: "door" } }),
        room([0, 2, 2, 3], "keep", { walls: { n: "none", s: "door" } }),
      ],
      [torch("n", 0, 3), torch("w", 0, 3.5)],
    ),
  },
  {
    ...{ id: "castle/escalier", name: "Escalier" },
    stamp: stamp([2, 6], [], [], { flights: [{ x: 0, z: 0, to: "n" }] }),
  },
  { ...{ id: "castle/guet", name: "Tour de guet" }, stamp: watch() },
  { ...{ id: "castle/porche", name: "Porche" }, stamp: porch() },
  { ...{ id: "castle/rempart", name: "Remparts" }, stamp: walk() },
  {
    ...{ id: "castle/cour", name: "Cour" },
    stamp: stamp(
      [8, 8],
      [room([0, 0, 8, 8], "court", { walls: { s: "arch", n: "arch" } })],
      [
        ...[thing("fontaine", 4, 4), thing("bonhomme", 6.8, 1.5)],
        ...[thing("oie", 1.6, 5.8, { turn: 30 }), thing("tonneau", 0.7, 0.7)],
        thing("fagot", 0.6, 3.6, { turn: 90 }),
      ],
    ),
  },
  { ...{ id: "castle/trone", name: "Salle du trône" }, stamp: throne() },
  { ...{ id: "castle/chapelle", name: "Chapelle" }, stamp: chapel() },
  { ...{ id: "castle/bibliotheque", name: "Bibliothèque" }, stamp: books() },
  {
    ...{ id: "castle/cachots", name: "Cachots", sunk: true },
    stamp: jail(),
  },
  {
    ...{ id: "castle/cave", name: "Cave", sunk: true },
    stamp: stamp(
      [10, 6],
      [room([0, 0, 10, 6], "cellar")],
      [
        ...[...lot("cellier", 0, 0), thing("caisse", 9.2, 0.8)],
        ...[torch("n", 0, 6.5), torch("w", 0, 4.5), torch("e", 10, 3)],
      ],
      { flights: [{ x: 2, z: 4, to: "e" }] },
    ),
  },
];
