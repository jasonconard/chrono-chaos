import type { Blueprint, Hall, Thing, Wall } from "./blueprint";
import { computerOn, mugOn } from "./desks";
import type { Module } from "./modules";
import type { Stamp } from "./stamp";

type Four = readonly [x: number, z: number, w: number, d: number];
const room = (
  [x, z, w, d]: Four,
  dress: string,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: `tower/${dress}`, ...more });

const thing = (
  piece: string,
  x: number,
  z: number,
  more: Partial<Thing> = {},
): Thing => ({ piece: `tower/${piece}`, x, z, ...more });
/** Un néon au ras du plafond ; en travers si `turn` vaut 90 */
const neon = (x: number, z: number, level = 0, turn = 0): Thing =>
  thing("neon", x, z, {
    y: 3.4,
    ...(level ? { level } : {}),
    ...(turn ? { turn } : {}),
  });
const tile = (x: number, z: number, level = 0): Thing =>
  thing("plafonnier", x, z, { y: 3.32, ...(level ? { level } : {}) });

/** Une façade vitrée d'un bout à l'autre, avec une porte s'il en faut une */
const glazed = (long: number, door?: number): Wall =>
  Array.from({ length: Math.floor(long / 2) }, (_, k) => ({
    ...{ at: 2 * k, kind: 2 * k === door ? "door" : "curtain" },
  }));

const stamp = (
  [w, d]: readonly [number, number],
  halls: readonly Hall[],
  things: readonly Thing[] = [],
  more: Partial<Pick<Blueprint, "flights" | "gadgets" | "wires">> = {},
): Stamp => ({ ...{ w, d, halls, things, spawns: [], arms: [] }, ...more });

/** On entre par le sud, et le jour vient du nord ; contre une autre salle, tout s'ouvre seul */
const LONE = { s: "door", n: "window" } as const;

const equipped = (desk: Thing, crashed = false): Thing[] => [
  ...[desk, ...computerOn(desk, crashed), ...mugOn(desk)],
];

/** Quatre postes de part et d'autre d'une cloison, comme le lot du même nom */
const island = (x: number, z: number): Thing[] => [
  thing("cloison", x, z),
  ...[-1.1, 1.1].flatMap((dx) => [
    ...equipped(thing("bureau-poste", x + dx, z - 0.6, { turn: 180 })),
    ...equipped(thing("bureau-poste", x + dx, z + 0.6), dx > 0),
    thing("chaise-reunion", x + dx, z - 1.5),
    thing("chaise-reunion", x + dx, z + 1.5, { turn: 180 }),
  ]),
];

/**
 * Une cage de deux étages, sa cabine et ses boutons : un à portée de la cabine à chaque
 * étage, et un sur le palier pour l'appeler.
 */
function lift(): Stamp {
  const shaft = room([1, 0, 2, 2], "stairwell", {
    ...{ tall: 2, walls: { n: "wall", e: "wall", w: "wall", s: "arch" } },
    // (au-dessus du vide, une arche serait murée)
    upper: { n: "wall", e: "wall", w: "wall", s: "none" },
  });
  const landing = (level: number): Hall =>
    room([0, 2, 4, 3], "lobby", {
      ...(level ? { level } : {}),
      walls: { s: level ? glazed(4) : "door" },
    });
  return stamp(
    [4, 5],
    [shaft, landing(0), landing(1)],
    [tile(2, 1, 1), neon(2, 3.6), neon(2, 3.6, 1)],
    {
      gadgets: [
        {
          ...{ id: 1, kind: "platform", x: 2, z: 1 },
          end: { x: 2, z: 1, level: 1 },
        },
        { id: 2, kind: "button", x: 2.825, z: 1, to: "w" },
        { id: 3, kind: "button", x: 2.825, z: 1, level: 1, to: "w" },
        { id: 4, kind: "button", x: 3.5, z: 2.175, to: "s" },
        { id: 5, kind: "button", x: 3.5, z: 2.175, level: 1, to: "s" },
      ],
      wires: [2, 3, 4, 5].map((from) => ({ from, to: 1 })),
    },
  );
}

/** Deux étages de verre, et la nacelle des laveurs de vitres qui passe devant */
function front(): Stamp {
  const floor = (level: number): Hall =>
    room([0, 0, 10, 5], "open", {
      ...(level ? { level } : {}),
      walls: { s: glazed(10, level ? undefined : 4), n: "window" },
    });
  return stamp(
    [10, 7],
    [floor(0), floor(1)],
    [
      ...[2.5, 7.5].flatMap((x) => [neon(x, 3.3), neon(x, 3.3, 1)]),
      ...equipped(thing("bureau-poste", 1.2, 4, { turn: 180, level: 1 })),
      ...[thing("jardiniere", 9.6, 3.5, { turn: 180 })],
    ],
    {
      flights: [{ x: 2, z: 0, to: "e" }],
      gadgets: [
        {
          ...{ id: 1, kind: "platform", x: 1, z: 6, level: 1 },
          end: { x: 9, z: 6, level: 1 },
        },
      ],
    },
  );
}

/** Un hall de marbre sur deux étages : l'accueil, la mezzanine et son escalier */
function lobby(): Stamp {
  return stamp(
    [10, 10],
    [
      room([0, 2, 10, 8], "lobby", {
        ...{ tall: 2, walls: { s: glazed(10, 4) } },
        upper: { s: glazed(10) },
      }),
      room([0, 0, 10, 2], "lobby", { walls: { s: "none", n: "window" } }),
      room([0, 0, 10, 2], "lobby", {
        ...{ level: 1 },
        walls: {
          ...{ n: "window" },
          s: [
            { at: 0, kind: "none", long: 2 },
            { at: 2, kind: "rail", long: 8 },
          ],
        },
      }),
    ],
    [
      ...[3.4, 7].flatMap((x) => [neon(x, 1), neon(x, 1, 1)]),
      ...[3.5, 7].map((x) => tile(x, 6.5, 1)),
      ...[
        thing("accueil", 6.7, 4.4),
        thing("canape-hall", 9.4, 7, { turn: 270 }),
      ],
      thing("jardiniere", 7.7, 9.45, { turn: 90 }),
    ],
    { flights: [{ x: 0, z: 2, to: "n" }] },
  );
}

/** Les salles de la tour de bureaux, dans l'ordre de la bande */
export const TOWER_MODULES: readonly Module[] = [
  {
    ...{ id: "tower/bureau", name: "Bureau" },
    stamp: stamp(
      [4, 4],
      [room([0, 0, 4, 4], "office", { walls: LONE })],
      [neon(2, 2)],
    ),
  },
  {
    ...{ id: "tower/plateau", name: "Plateau" },
    // (assez long pour un escalier)
    stamp: stamp(
      [10, 8],
      [room([0, 0, 10, 8], "open", { walls: { s: "door", n: glazed(10) } })],
      [2.5, 7.5].flatMap((x) => [neon(x, 2.4), neon(x, 5.6)]),
    ),
  },
  {
    ...{ id: "tower/couloir", name: "Couloir" },
    stamp: stamp(
      [6, 2],
      [room([0, 0, 6, 2], "office", { walls: { w: "door", e: "door" } })],
      [neon(3, 1)],
    ),
  },
  {
    ...{ id: "tower/angle", name: "Angle" },
    stamp: stamp(
      [5, 5],
      [
        room([0, 0, 5, 2], "office", { walls: { e: "door" } }),
        room([0, 2, 2, 3], "office", { walls: { n: "none", s: "door" } }),
      ],
      [neon(3, 1), neon(1, 3.5, 0, 90)],
    ),
  },
  {
    ...{ id: "tower/escalier", name: "Escalier" },
    stamp: stamp([2, 6], [], [], { flights: [{ x: 0, z: 0, to: "n" }] }),
  },
  {
    ...{ id: "tower/open-space", name: "Open space" },
    stamp: stamp(
      [10, 9],
      [room([0, 0, 10, 9], "open", { walls: { s: "door", n: glazed(10) } })],
      [
        ...[...island(3.2, 2.5), ...island(6.9, 6.2)],
        ...[2.8, 7.2].flatMap((x) => [neon(x, 2.6), neon(x, 6.4)]),
        thing("photocopieuse", 9.3, 2.4, { turn: 270 }),
        thing("fontaine-eau", 0.55, 7.2, { turn: 90 }),
      ],
    ),
  },
  { ...{ id: "tower/ascenseur", name: "Ascenseur" }, stamp: lift() },
  { ...{ id: "tower/facade", name: "Façade" }, stamp: front() },
  {
    ...{ id: "tower/serveurs", name: "Serveurs" },
    // (une seule lampe : les allées restent sombres)
    stamp: stamp(
      [8, 8],
      [room([0, 0, 8, 8], "servers", { walls: { s: "door", e: "door" } })],
      [
        thing("serveurs", 2.6, 0.7),
        thing("serveurs", 3.6, 2.9, { turn: 180 }),
        thing("serveurs", 3.6, 3.95),
        thing("serveurs", 2.6, 6.1, { turn: 180 }),
        ...[neon(6.8, 4, 0, 90), thing("pupitre", 7, 0.65)],
        thing("extincteur", 7.8, 1.6, { y: 0.9, turn: 270 }),
      ],
    ),
  },
  {
    ...{ id: "tower/reunion", name: "Réunion" },
    stamp: stamp(
      [8, 6],
      [room([0, 0, 8, 6], "meeting", { walls: { s: "door", n: glazed(8) } })],
      [
        thing("table-reunion", 4, 2.6),
        ...[2.5, 4, 5.5].flatMap((x) => [
          thing("chaise-reunion", x, 1.35),
          thing("chaise-reunion", x, 3.85, { turn: 180 }),
        ]),
        ...[tile(2.5, 2.6), tile(5.5, 2.6)],
      ],
    ),
  },
  { ...{ id: "tower/hall", name: "Hall" }, stamp: lobby() },
  {
    ...{ id: "tower/toit", name: "Terrasse" },
    stamp: stamp(
      [7, 6],
      [room([0, 0, 7, 6], "roof", { walls: { s: "arch" } })],
      [thing("jardiniere", 0.5, 3)],
    ),
  },
  {
    ...{ id: "tower/parking", name: "Parking", sunk: true },
    stamp: stamp(
      [10, 8],
      [room([0, 0, 10, 8], "parking")],
      [
        ...[2.5, 7.5].flatMap((x) => [neon(x, 1.6), neon(x, 6)]),
        ...[thing("cone", 8.6, 1), thing("bidons", 9.2, 7.2)],
      ],
      { flights: [{ x: 2, z: 3, to: "e" }] },
    ),
  },
];
