import type { Cut } from "./blueprint";
import type { Module } from "./modules";
import { board, leant, lot, pendant, room, stamp, thing } from "./planet-parts";
import { cuts } from "./sample-parts";
import type { Stamp } from "./stamp";

/** On entre par le sud, et le jour vient du nord ; contre une autre salle, tout s'ouvre seul */
const LONE = { s: "door", n: "window" } as const;
const lamp = (x: number, z: number, level = 0) =>
  pendant("lampe-cage", x, z, level);
/** Dans le vaisseau, c'est une glande qui éclaire */
const gland = (x: number, z: number, level = 0) =>
  pendant("lampe-alien", x, z, level);
/** Un mur à trous : plein, puis rien sur tant de cases, puis plein */
const gap = (kind: "wall" | "parapet", at: number, long: number): Cut[] => [
  ...(at ? [{ at: 0, kind, long: at }] : []),
  ...[
    { at, kind: "none" as const, long },
    { at: at + long, kind },
  ],
];

/** On entre en tournant : qui passe la porte ne voit pas encore qui l'attend */
function bunker(): Stamp {
  return stamp(
    [11, 9],
    [
      room([0, 0, 8, 9], "bunker", {
        ...{ top: "terrace" as const, rim: "parapet" as const },
        walls: {
          ...{ s: cuts("window", 1, 5), n: cuts("door", 5), w: "wall" },
          e: [...cuts("door", 0), ...cuts("arch", 3)],
        },
      }),
      room([8, 3, 3, 6], "bunker", {
        walls: { s: cuts("door", 1), e: "wall" },
      }),
      room([8, 0, 3, 3], "store", {
        walls: { s: "wall", n: "wall", e: "wall" },
      }),
    ],
    [
      ...[thing("carte-sable", 3.8, 4.3), pendant("ventilo", 3.8, 4.3)],
      ...[leant("lits", "w", 0, 1.4), leant("lits", "w", 0, 5.2)],
      ...[leant("armoires", "n", 0, 3.2), leant("radio", "s", 9, 4)],
      ...[thing("tabouret", 4.2, 7.4), leant("ratelier", "e", 8, 7)],
      ...[thing("fut", 0.7, 8.3), thing("tabouret", 2.3, 4.6)],
      ...[thing("caisse-munitions", 10, 0.9), thing("fut", 10.3, 2.3)],
      ...[thing("bidon", 9.3, 2.5, { turn: 30 })],
      ...[lamp(2, 2.6), lamp(6, 2.6), lamp(2, 6.8), lamp(6, 6.4)],
      ...[lamp(9.5, 1.6), lamp(9.6, 5.6)],
    ],
    {
      signs: [
        board("number", "s", 9, [10, 3.05, 2.6]),
        board("roger", "e", 0, [7.2, 1.8, 0.85]),
        board("bootsign", "e", 8, [7.4, 1.8, 1.1]),
        board("strategie", "s", 0, [3.2, 2.5, 1.7]),
      ],
    },
  );
}

/** « Cette tourelle n'est pas un ventilateur » */
function turret(): Stamp {
  return stamp(
    [8, 9],
    [
      room([0, 0, 8, 6], "slab", {
        walls: {
          ...{ n: "parapet", w: gap("parapet", 4, 2) },
          ...{ e: gap("parapet", 4, 2), s: cuts("door", 3) },
        },
      }),
      room([0, 6, 8, 3], "store", {
        walls: { s: [...cuts("door", 3), ...cuts("window", 0, 6)] },
      }),
    ],
    [
      ...[thing("caisse-munitions", 6.8, 1), thing("fut", 0.8, 0.8)],
      ...[thing("bidon", 1.6, 0.7, { turn: 20 }), thing("mat", 0.8, 3.2)],
      ...[thing("projecteur", 7.2, 3.3), thing("caisse-munitions", 1, 7)],
      leant("lits", "e", 8, 7.5),
      ...[lamp(2.4, 7.5), lamp(6, 7.5)],
    ],
    {
      gadgets: [{ id: 1, kind: "turret", x: 4, z: 1.9, to: "n" }],
      signs: [
        board("turret", "n", 6, [6.4, 1.8, 1.9]),
        board("neighbour", "n", 6, [1.5, 1.8, 1.5]),
      ],
    },
  );
}

/** Au menu : sable, sablé, grains, restes ; au dortoir, on creuse */
function quarters(): Stamp {
  return stamp(
    [13, 7],
    [
      room([0, 0, 8, 7], "mess", {
        walls: {
          ...{ s: [...cuts("door", 3), ...cuts("window", 0, 6)], n: "wall" },
          ...{ e: cuts("door", 4), w: cuts("window", 4) },
        },
      }),
      room([8, 0, 5, 7], "dorm", {
        walls: { n: "wall", e: cuts("door", 5), s: "wall" },
      }),
    ],
    [
      ...lot("cantine", 0, 0),
      ...[leant("lits", "w", 8, 1.4), leant("lits", "e", 13, 1.4)],
      ...[leant("lits", "e", 13, 3.7), leant("armoires", "s", 7, 9.8)],
      ...[leant("trou", "n", 0, 10.5), thing("tapis", 10.5, 2.2, { turn: 90 })],
      ...[thing("bidon", 11.6, 0.7, { turn: 40 })],
      ...[lamp(2, 2), lamp(6, 2), lamp(2, 5.4), lamp(6, 5.4)],
      ...[lamp(10.5, 1.6), lamp(10.5, 5)],
    ],
    {
      signs: [
        board("menu", "s", 0, [3.6, 2.6, 1.35]),
        board("tally", "e", 8, [1.4, 2.3, 1.1]),
        board("days", "w", 8, [3.2, 2, 1.2]),
      ],
    },
  );
}

/** Quatorze mètres de coque, et l'entrée de service que personne n'avait prévue */
function ship(): Stamp {
  return stamp(
    [14, 8],
    [
      room([0, 0, 9, 8], "hull", {
        walls: {
          ...{ s: gap("wall", 2, 3), n: "wall", w: cuts("door", 3) },
          e: cuts("door", 3),
        },
      }),
      room([9, 1, 5, 6], "bridge", {
        walls: { e: "curtain", n: "wall", s: cuts("door", 1) },
      }),
    ],
    [
      ...lot("hamac", 2.4, 0),
      ...[thing("moteur", 1.2, 1.2), thing("moteur", 1.2, 6.7, { turn: 90 })],
      ...[thing("eclats", 3.6, 7.2), thing("eclats", 4.5, 6.4, { turn: 80 })],
      ...[thing("caisse-alien", 8, 6.6), thing("oeuf", 6.7, 7.2)],
      ...[leant("hublot", "s", 8, 6), leant("glyphes", "s", 8, 7.8)],
      ...[leant("console-alien", "e", 14, 4)],
      ...[2.7, 5.3].map((z) => thing("siege-alien", 12, z, { turn: 270 })),
      ...[thing("console-brulee", 10.4, 1.65, { turn: 90 })],
      ...[leant("ecran-alien", "n", 1, 11.9), leant("cables", "w", 9, 1.8)],
      ...[gland(2.4, 4), gland(6.6, 3.8), gland(6.6, 6.6)],
      ...[gland(10.6, 4), gland(13, 4)],
    ],
    { signs: [board("alienmap", "e", 9, [6.2, 1.9, 0.9])] },
  );
}

/** Ne rien toucher, ne rien couver */
function hatchery(): Stamp {
  return stamp(
    [9, 9],
    [
      room([0, 0, 9, 9], "nest", {
        walls: { s: cuts("door", 1), n: cuts("door", 6), w: "window" },
      }),
    ],
    [
      thing("reacteur", 4.5, 4.4),
      ...[thing("cocon", 1, 1.1, { turn: 90 }), thing("hamac-alien", 2.3, 1.1)],
      ...[thing("cocon", 3.6, 1.1, { turn: 90 }), thing("cocon", 8, 7.9)],
      ...[thing("cocon", 5.6, 8, { turn: 90 }), thing("cocon", 8, 4.6)],
      ...[thing("caisse-alien", 1.1, 6.2), thing("oeuf", 7.1, 6.4)],
      ...[thing("oeuf", 6.8, 7.4), thing("oeuf", 7.7, 6.2, { turn: 90 })],
      ...[thing("oeuf", 2.1, 2.6), thing("oeuf", 0.8, 2.4, { turn: 90 })],
      ...[thing("oeuf", 4.6, 7.8), thing("petit-parasol", 4.5, 8.4)],
      ...[leant("glyphes", "e", 9, 2.2)],
      ...[gland(2.2, 3), gland(6.8, 2.4), gland(2.4, 6.8), gland(6.8, 6.4)],
    ],
  );
}

/** Quatre mille kilomètres de plage, et une table */
function yard(): Stamp {
  return stamp(
    [9, 8],
    [room([0, 0, 9, 8], "slab", { walls: { s: "arch", n: "arch" } })],
    [
      ...[thing("parasol", 2.4, 5), thing("chateaux", 7.2, 6.8)],
      ...[thing("tapis", 2.2, 3, { turn: 90 }), thing("table", 7.6, 3.4)],
      ...[thing("tabouret", 6.4, 3.4), thing("tabouret", 7.6, 4.6)],
      ...[thing("projecteur", 8.3, 0.7), thing("projecteur", 0.6, 0.8)],
      ...[thing("fut", 7.4, 0.8), thing("touffe", 0.7, 7.3)],
      ...[thing("petit-parasol", 8.4, 5.4)],
    ],
    {
      signs: [
        board("tourism2", "e", 0, [3, 1.8, 1.1]),
        board("shower", "w", 9, [5.6, 2, 1.5]),
      ],
    },
  );
}

/** Un couloir à ciel ouvert, qui passe sous un abri ; on y tire par-dessus les sacs */
function trench(): Stamp {
  const bags = { n: "parapet", s: "parapet" } as const;
  return stamp(
    [16, 6],
    [
      room([6, 0, 4, 6], "bunker", {
        ...{ top: "terrace" as const, rim: "parapet" as const },
        walls: { w: cuts("door", 3), e: cuts("door", 1), n: "wall", s: "wall" },
      }),
      room([0, 3, 6, 3], "desert", { walls: { ...bags, w: "none" } }),
      room([10, 0, 6, 3], "desert", { walls: { ...bags, e: "none" } }),
    ],
    [
      ...[leant("lits", "n", 0, 7.4), thing("caisse-munitions", 7, 5.2)],
      ...[thing("fut", 9.4, 5.3), thing("tabouret", 9.3, 4.4)],
      ...[thing("projecteur", 4.8, 5.5), thing("projecteur", 11.2, 0.5)],
      ...[thing("bidon", 1.6, 5.5, { turn: 70 }), thing("fut", 13.6, 0.7)],
      ...[thing("eclats", 2.6, 4.1), thing("bidon", 14.3, 0.6)],
      lamp(8, 3),
    ],
    {
      signs: [
        board("guard", "e", 6, [1.6, 1.9, 1.3]),
        board("lost", "w", 10, [4.4, 1.9, 0.8]),
      ],
    },
  );
}

/** De l'ombre, des cristaux, une épave : le coin serait presque agréable */
function crater(): Stamp {
  return stamp(
    [13, 12],
    [
      room([0, 0, 13, 12], "desert", {
        finish: { walls: "planet/strata", facade: "planet/strata" },
        walls: {
          ...{ n: gap("wall", 5, 4), w: gap("wall", 4, 4) },
          ...{ e: gap("wall", 6, 3), s: cuts("arch", 3) },
        },
      }),
    ],
    [
      ...[thing("debris-coque", 6.6, 5.4), thing("moteur", 10.6, 3)],
      ...[thing("cristaux", 1.4, 1.3), thing("cristaux", 11.6, 10.7)],
      ...[thing("cristaux", 11.7, 1.2, { turn: 90 }), thing("crane", 2, 10.2)],
      ...[thing("parasol", 8.8, 9.4), thing("tapis", 8.6, 10.9)],
      ...[thing("cote", 3.2, 3.6, { turn: 90 }), thing("eclats", 4, 8)],
      ...[thing("eclats", 10, 5.2, { turn: 60 }), thing("dard", 2.4, 6.4)],
      ...[thing("langues", 10.8, 7.8), thing("touffe", 0.8, 3.2)],
    ],
    { signs: [board("arch", "s", 12, [6.7, 1.7, 1.9])] },
  );
}

/** Deux escaliers pour y descendre ; en bas, on n'a pas besoin de lampe */
function grotto(): Stamp {
  return stamp(
    [15, 10],
    [room([0, 0, 15, 10], "cave")],
    [
      ...[thing("cristaux", 1.2, 1.3), thing("cristaux", 4.6, 1.2)],
      ...[thing("cristaux", 7.5, 5.2), thing("cristaux", 13.7, 5.4)],
      ...[thing("cristaux", 10.8, 8.7), thing("cristaux", 1.2, 5.4)],
      ...[thing("tuyaux", 3, 4.4), thing("tuyaux", 11.4, 4.4, { turn: 90 })],
      ...[thing("cairn", 13.9, 8.8), thing("oeuf", 6, 3.6)],
      ...[thing("petit-parasol", 8.7, 4), thing("petit-parasol", 5.8, 6)],
      ...[thing("eclats", 3, 1.4), thing("eclats", 12.4, 7.4, { turn: 50 })],
      ...[thing("vertebre", 9.4, 6.4), thing("langues", 13.8, 7)],
    ],
    {
      flights: [
        { x: 3, z: 8, to: "e" },
        { x: 6, z: 0, to: "w" },
      ],
    },
  );
}

/** Les salles de la Planète K, dans l'ordre de la bande */
export const PLANET_MODULES: readonly Module[] = [
  {
    ...{ id: "planet/petite", name: "Petite" },
    stamp: stamp(
      [4, 4],
      [room([0, 0, 4, 4], "bunker", { walls: LONE })],
      [lamp(2, 2)],
    ),
  },
  {
    ...{ id: "planet/grande", name: "Grande" },
    // (assez longue pour un escalier)
    stamp: stamp(
      [10, 8],
      [
        room([0, 0, 10, 8], "mess", {
          walls: { s: "door", n: cuts("window", 1, 7) },
        }),
      ],
      [lamp(2.4, 2.4), lamp(7.6, 2.4), lamp(2.4, 5.8), lamp(7.6, 5.8)],
    ),
  },
  {
    ...{ id: "planet/couloir", name: "Couloir" },
    stamp: stamp(
      [6, 2],
      [room([0, 0, 6, 2], "bunker", { walls: { w: "door", e: "door" } })],
      [lamp(1.5, 1), lamp(4.5, 1)],
    ),
  },
  {
    ...{ id: "planet/angle", name: "Angle" },
    stamp: stamp(
      [5, 5],
      [
        room([0, 0, 5, 2], "bunker", { walls: { e: "door" } }),
        room([0, 2, 2, 3], "bunker", { walls: { n: "none", s: "door" } }),
      ],
      [lamp(3, 1), lamp(1, 3.4)],
    ),
  },
  {
    ...{ id: "planet/escalier", name: "Escalier" },
    stamp: stamp([2, 6], [], [], { flights: [{ x: 0, z: 0, to: "n" }] }),
  },
  { ...{ id: "planet/bunker", name: "Bunker" }, stamp: bunker() },
  { ...{ id: "planet/tourelle", name: "Tourelle" }, stamp: turret() },
  { ...{ id: "planet/quartiers", name: "Quartiers" }, stamp: quarters() },
  { ...{ id: "planet/vaisseau", name: "Vaisseau" }, stamp: ship() },
  { ...{ id: "planet/couveuse", name: "Couveuse" }, stamp: hatchery() },
  { ...{ id: "planet/cour", name: "Cour" }, stamp: yard() },
  { ...{ id: "planet/tranchee", name: "Tranchée" }, stamp: trench() },
  { ...{ id: "planet/cratere", name: "Cratère" }, stamp: crater() },
  {
    ...{ id: "planet/cave", name: "Cave", sunk: true },
    stamp: stamp(
      [10, 7],
      [room([0, 0, 10, 7], "store")],
      [
        ...lot("rations", 0, 0),
        ...[leant("ratelier", "e", 10, 2.2), leant("lits", "n", 0, 7.4)],
        ...[lamp(2.4, 2), lamp(7.4, 2.4), lamp(1.2, 5.8), lamp(5, 4.4)],
      ],
      { flights: [{ x: 2, z: 5, to: "e" }] },
    ),
  },
  { ...{ id: "planet/grotte", name: "Grotte", sunk: true }, stamp: grotto() },
];
