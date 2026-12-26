import type { Cut, Hall, Sign, Thing } from "../blueprint";
import { room, thing } from "../planet-parts";
import { cuts } from "../sample-parts";
import type { Stamp } from "../stamp";
import type { Dice } from "./dice";
import {
  type Home,
  barn,
  cabin,
  dance,
  inn,
  perch,
  shop,
  spread,
  stampOf,
} from "./homes";
import { type Skin, TOWN } from "./skin";
import { bridged } from "./twists";
import {
  type Signs,
  type Swaps,
  chooser,
  named,
  reglazed,
  signed,
} from "./wardrobe";

const planet = (names: string): readonly string[] => named("planet", names);

/** Ici, tout est d'un côté ou de l'autre : le béton oublié, ou la bête échouée */
type Side = "bunker" | "ship";
type Rooms = Readonly<Record<string, readonly string[]>>;

/** Ce que devient chaque pièce du western ; une au hasard, la même pour tout le bâtiment */
const ROOMS: Readonly<Record<Side, Rooms>> = {
  bunker: {
    ...{ saloon: planet("mess command"), parlor: planet("command dorm") },
    ...{ store: planet("store"), office: planet("command bunker") },
    ...{ kitchen: planet("mess store"), lobby: planet("bunker command") },
    ...{ suite: planet("dorm"), house: planet("dorm bunker") },
    ...{ cabin: planet("bunker store"), barn: planet("store bunker") },
    ...{ adobe: planet("bunker dorm") },
    ...{ porch: planet("slab"), yard: planet("slab") },
  },
  ship: {
    ...{ saloon: planet("nest hull"), parlor: planet("bridge hull") },
    ...{ store: planet("hull nest"), office: planet("bridge") },
    ...{ kitchen: planet("nest"), lobby: planet("hull bridge") },
    ...{ suite: planet("hull nest"), house: planet("hull") },
    ...{ cabin: planet("hull"), barn: planet("hull nest") },
    ...{ adobe: planet("nest hull") },
    ...{ porch: planet("deck"), yard: planet("deck") },
  },
};
/** Et sous terre : des réserves au bout, une grotte entre elles, un nid où l'on ne l'attend pas */
const VAULTS: Rooms = {
  ...{ cellar: planet("store cave"), tunnel: planet("cave") },
  ...{ saloon: planet("nest"), adobe: planet("cave") },
};
/** Une salle d'ici, si c'est l'autre camp qui la tient */
const TWINS: Readonly<Record<Side, Readonly<Record<string, string>>>> = {
  bunker: {
    ...{ "planet/hull": "planet/bunker", "planet/nest": "planet/mess" },
    ...{ "planet/bridge": "planet/command", "planet/deck": "planet/slab" },
  },
  ship: {
    ...{ "planet/bunker": "planet/hull", "planet/mess": "planet/nest" },
    ...{ "planet/command": "planet/bridge", "planet/slab": "planet/deck" },
    ...{ "planet/dorm": "planet/hull", "planet/store": "planet/nest" },
  },
};
const OUTSIDE: ReadonlySet<string> = new Set(planet("desert slab deck"));
const ALIEN: ReadonlySet<string> = new Set(planet("hull nest bridge deck"));

/** À qui est ce bâtiment, d'après la couleur qu'il aurait au western */
const PAINTS: Readonly<Record<string, Side>> = {
  ...{ red: "bunker", plum: "bunker", barn: "bunker", log: "bunker" },
  ...{ adobe: "bunker", teal: "ship", cream: "ship" },
};
/** Le béton n'a que des meurtrières ; le vaisseau a des baies, et rien que des rambardes */
const GLAZED: Readonly<Record<Side, Swaps>> = {
  bunker: { glass: "window", curtain: "window", swing: "door" },
  ship: { glass: "curtain", swing: "door" },
};
/** Un enclos : des sacs de sable au lieu de barrières */
const BAGS: Swaps = { rail: "parapet" };

const SIGNS: Readonly<Record<Side, Signs>> = {
  bunker: {
    era: "planet",
    own: {
      hotel: planet("number rent"),
      ecurie: planet("feed velo"),
      mine: planet("arch mine"),
    },
    shops: planet("sandsale rent concours neighbour eau strategie shower"),
    // (sous l'auvent, au-dessus de la porte)
    ...{ tallest: { high: 0.9, low: 0.6 }, raised: 3 },
  },
  ship: {
    era: "planet",
    own: { mine: planet("arch") },
    shops: planet("glyph1 glyph1 brake exit"),
    ...{ tallest: { high: 0.8, low: 0.5 }, raised: 3 },
  },
};
/** Ce qu'on trouve dans un enclos : un dépôt, d'un camp ou de l'autre */
const GOODS: Readonly<Record<Side, Readonly<Record<string, string>>>> = {
  bunker: { cheval: "caisse-munitions", abreuvoir: "bidon" },
  ship: { cheval: "cocon", abreuvoir: "oeuf" },
};

/**
 * Qui tient chaque salle. Un bâtiment est d'un seul camp ; mais dans la grande bâtisse d'une
 * carte, le vaisseau est rentré par un côté, et personne n'a remis le mur.
 */
function holders(dice: Dice, { w, halls }: Stamp): (hall: Hall) => Side {
  const own = ({ dress }: Hall): Side => (ALIEN.has(dress) ? "ship" : "bunker");
  const upper = halls.filter(({ level = 0 }) => level >= 0);
  if (w === 0 && upper.length > 0) {
    const [low, high] = [
      Math.min(...upper.map(({ x }) => x)),
      Math.max(...upper.map((one) => one.x + one.w)),
    ];
    const line = low + (high - low) * (0.45 + 0.15 * dice.next());
    const east = dice.chance(0.5);
    return ({ x, w: wide }) =>
      x + wide / 2 > line === east ? "ship" : "bunker";
  }
  const [paint] = halls.flatMap(({ finish }) => {
    const side = PAINTS[finish?.facade ?? ""];
    return side ? [side] : [];
  });
  if (paint) {
    return () => paint;
  }
  if (halls.some(({ dress }) => dress.startsWith("planet/"))) {
    return own;
  }
  const side = dice.pick(["bunker", "bunker", "ship"] as const);
  return () => side;
}

/** Un bâtiment du western, coulé dans le béton ou poussé tout seul */
function wear(dice: Dice, stamp: Stamp): Stamp {
  const { halls, things, signs } = stamp;
  const once = chooser(dice);
  const sideOf = holders(dice, stamp);
  const facade = dice.pick(planet("form form sandy"));
  const dressed = (hall: Hall, side: Side): string => {
    const { dress, level = 0, top } = hall;
    if (dress.startsWith("planet/")) {
      return TWINS[side][dress] ?? dress;
    }
    if (level < 0) {
      return once(`-${dress}`, VAULTS[dress] ?? VAULTS["cellar"]!);
    }
    // (une ruine : ce qui prend la pluie est resté nu)
    const outside = dress === "porch" || dress === "yard";
    return top === "open" && !outside
      ? `planet/${side === "ship" ? "hull" : "bunker"}`
      : once(`${side} ${dress}`, ROOMS[side][dress]!);
  };
  const main = sideOf(halls[0]!);
  return {
    ...stamp,
    halls: halls.map(({ front, finish, ...hall }): Hall => {
      const side = sideOf(hall);
      const dress = dressed(hall, side);
      const bare = OUTSIDE.has(dress) || ALIEN.has(dress);
      const swaps = {
        ...GLAZED[side],
        ...(hall.dress === "yard" && side === "bunker" ? BAGS : {}),
      };
      const kept = hall.dress.startsWith("planet/") && finish && !finish.facade;
      const rim = side === "ship" && hall.rim === "parapet" ? "rail" : hall.rim;
      return {
        ...{ ...hall, dress },
        ...(rim ? { rim } : {}),
        // (au lieu d'une fausse façade, un toit où l'on se bat)
        ...(front
          ? ({
              top: "terrace",
              rim: side === "ship" ? "rail" : "parapet",
            } as const)
          : {}),
        ...(kept ? { finish } : {}),
        ...(bare || dress === "planet/store" || (hall.level ?? 0) < 0
          ? {}
          : { finish: { ...(kept ? finish : {}), facade } }),
        ...(hall.walls ? { walls: reglazed(hall.walls, swaps) } : {}),
        ...(hall.upper ? { upper: reglazed(hall.upper, swaps) } : {}),
      };
    }),
    ...(things
      ? {
          things: things.map((one): Thing => {
            const goods = GOODS[main][one.piece];
            return goods
              ? { ...one, piece: `planet/${goods}`, turn: 90 * dice.int(0, 3) }
              : one;
          }),
        }
      : {}),
    ...(signs
      ? {
          signs: signs.map((one): Sign =>
            one.image.startsWith("planet/")
              ? one
              : signed(one, dice, SIGNS[main]),
          ),
        }
      : {}),
  };
}

/** Ce que prend l'entrée d'un bunker (cases) */
const SAS = 3;
/** Une seule tourelle par carte : la première posée la garde (sketch.ts) */
const turret = (x: number, z: number) =>
  ({
    gadgets: [{ id: 1, kind: "turret", x, z, level: 1, to: "s" }],
  }) as const;

/** On entre en tournant, on tire par deux fentes, et l'escalier mène à la tourelle du toit */
export const fort: Home = {
  ...{ id: "fortin", least: [11, 10], most: [14, 12] },
  make(dice, w, d) {
    const wide = w - SAS;
    return stampOf(
      ...[w, d],
      [
        room([0, 0, wide, d], dice.pick(["bunker", "command", "mess"]), {
          ...{ top: "terrace", rim: "parapet" },
          walls: {
            ...{ s: spread(wide, ["window", "window"]), w: "wall" },
            ...{ n: cuts("door", wide - 3) },
            e: [...cuts("door", 0), ...cuts("arch", 3)],
          },
        }),
        room([wide, SAS, SAS, d - SAS], "bunker", {
          walls: { s: cuts("door", 1), e: "wall" },
        }),
        room([wide, 0, SAS, SAS], "store", {
          walls: { ...{ n: "wall", s: "wall" }, e: cuts("door", 0) },
        }),
      ],
      {
        flights: [{ x: 0, z: 2, to: "n" }],
        ...turret(wide / 2 + 1, d - 1.6),
      },
    );
  },
};

/** Un mur plein, sauf un trou de tant de cases */
const torn = (at: number, long: number): readonly Cut[] => [
  { at: 0, kind: "wall", long: at },
  { at, kind: "none", long },
];

/** La soute, son flanc déchiré, et la passerelle derrière ses baies */
export const wreck: Home = {
  ...{ id: "vaisseau", least: [11, 8], most: [15, 10] },
  make(dice, w, d) {
    const nose = w > 12 ? 5 : 4;
    const hold = w - nose;
    const middle = Math.floor(d / 2) - 1;
    return stampOf(...[w, d], [
      room([0, 0, hold, d], dice.pick(["hull", "hull", "nest"]), {
        walls: {
          ...{ s: torn(dice.int(1, hold - 4), 3), w: cuts("door", middle) },
          ...{ n: cuts("door", dice.int(1, hold - 3)) },
          e: cuts("door", middle),
        },
      }),
      room([hold, 1, nose, d - 2], "bridge", {
        walls: { e: "curtain", n: "wall", s: cuts("door", 1) },
      }),
    ]);
  },
};

const LINED = { n: "parapet", s: "parapet" } as const;
/** Une tranchée bordée de sacs, qui passe sous un abri */
export const trench: Home = {
  ...{ id: "tranchee", least: [12, 6], most: [18, 6] },
  make(_, w) {
    const west = Math.floor(w / 2) - 2;
    return stampOf(...[w, 6], [
      room([west, 0, 4, 6], "bunker", {
        walls: {
          ...{ w: cuts("door", 3), e: cuts("door", 1) },
          ...{ n: "wall", s: "window" },
        },
      }),
      room([0, 3, west, 3], "desert", { walls: { ...LINED, w: "none" } }),
      room([west + 4, 0, w - west - 4, 3], "desert", {
        walls: { ...LINED, e: "none" },
      }),
    ]);
  },
};

/** Le cœur au milieu, et des œufs qu'on préfère ne pas compter */
export const hatchery: Home = {
  ...{ id: "couveuse", least: [8, 8], most: [11, 11] },
  make: (_, w, d) =>
    stampOf(
      ...[w, d],
      [
        room([0, 0, w, d], "nest", {
          walls: {
            ...{ s: spread(w, ["door"]), n: spread(w, ["window", "door"]) },
            ...{ w: spread(d, ["window"]), e: spread(d, ["door"]) },
          },
        }),
      ],
      { things: [thing("reacteur", w / 2, d / 2)] },
    ),
};

/** Deux postes, et une passerelle de l'un à l'autre */
export const linked: Home = {
  ...{ id: "toits", least: [19, 10], most: [19, 12] },
  make: (dice, _, d) => bridged(dice, d),
};

/** La salle du bunker, la soute et la passerelle du vaisseau (cases) */
const [HALL, HOLD, NOSE, TRENCH] = [8, 8, 4, 4];
const APART = HALL + SAS + HOLD + NOSE;

/**
 * Tout le front en un seul morceau : le bunker et sa tourelle, une tranchée qui s'arrête dans
 * le flanc du vaisseau, et dessous une grotte que les deux camps croient secrète.
 */
export const front: Home = {
  ...{ id: "front", least: [26, 10], most: [30, 12] },
  make(dice, w, d) {
    const gap = w - APART;
    const [sap, hull] = [HALL + SAS, HALL + SAS + gap];
    const low = d - TRENCH;
    const under = { level: -1 } as const;
    return stampOf(
      ...[w, d],
      [
        room([0, 0, HALL, d], dice.pick(["bunker", "command"]), {
          ...{ top: "terrace", rim: "parapet" },
          walls: {
            ...{ s: cuts("window", 2, 5), n: cuts("door", 3), w: "wall" },
            // (là où débouche l'escalier de la grotte)
            e: cuts("arch", 8),
          },
        }),
        room([HALL, low, SAS, TRENCH], "bunker", {
          walls: { s: cuts("door", 1), n: "wall", e: cuts("door", 1) },
        }),
        room([sap, low, gap, TRENCH], "desert", {
          walls: {
            s: "parapet",
            n: [
              { at: 0, kind: "none", long: 2 },
              { at: 2, kind: "parapet", long: gap - 2 },
            ],
          },
        }),
        // (à personne ; et la grotte passe dessous : rien d'autre ne s'y bâtit)
        room([HALL, 0, SAS + gap, low], "desert", { walls: { n: "none" } }),
        room([hull, 0, HOLD, d], "hull", {
          walls: {
            ...{ w: torn(low, 3), s: cuts("door", 3), n: "wall" },
            e: cuts("door", 4),
          },
        }),
        room([hull + HOLD, 1, NOSE, d - 2], "bridge", {
          walls: { e: "curtain", n: "wall", s: cuts("door", 1) },
        }),
        // Dessous : la réserve, la grotte, et l'autre bout de la grotte
        room([0, 0, HALL, d], "store", {
          ...{ ...under, walls: { e: cuts("arch", 0, 8) } },
        }),
        room([HALL, 0, hull - HALL, d], "cave", {
          ...{ ...under, walls: { e: [{ at: 3, kind: "none", long: 4 }] } },
        }),
        room([hull, 0, HOLD + 2, d], "cave", under),
      ],
      {
        flights: [
          { x: 0, z: 2, to: "n" },
          { ...{ x: 6, z: 2, to: "s" }, ...under },
          { ...{ x: hull + 2, z: 0, to: "w" }, ...under },
        ],
        ...turret(5, d - 1.6),
      },
    );
  },
};

/** La Planète K, là où personne ne vient en vacances */
export const PLANETE: Skin = {
  wear,
  known: false,
  gate: front,
  // (d'une rangée à l'autre : les deux camps, puis de quoi passer entre eux)
  must: [wreck, fort, trench],
  homes: [
    ...[fort, wreck, wreck, trench, trench, hatchery, hatchery],
    ...[linked, inn, dance, perch, shop, barn, cabin],
  ],
  village: [fort, wreck, trench, hatchery, hatchery, perch, barn, cabin],
  themes: [
    {
      // Le bunker 12 bis
      ...{ core: "planet/bunker", facade: "planet/form" },
      low: planet("mess store command bunker mess store"),
      high: planet("dorm command dorm bunker"),
    },
    {
      // Le quartier général, où l'on attend les ordres
      ...{ core: "planet/command", facade: "planet/sandy" },
      low: planet("command dorm mess store bunker command"),
      high: planet("command dorm bunker dorm"),
    },
    {
      // Une caserne trop calme
      ...{ core: "planet/bunker", facade: "planet/form" },
      low: planet("dorm mess dorm store bunker mess"),
      high: planet("dorm dorm mess command"),
    },
  ],
  heap: (dice) =>
    dice.chance(0.5)
      ? // Un bout du voisin d'en face
        [
          ["planet/debris-coque", 0, 0, 0],
          ["planet/eclats", 3.2, 1.2, 40],
          ["planet/eclats", -3.2, -1, 110],
          ["planet/oeuf", 3.4, -0.6, 0],
        ]
      : // La plage, en attendant la mer
        [
          ["planet/parasol", -1.4, 0, 0],
          ["planet/chateaux", 2.3, -1.1, 0],
          ["planet/tapis", 1.6, 0.9, 0],
          ["planet/petit-parasol", 3.4, 0.6, 0],
        ],
  // (dedans, il faut encore passer : une ponte, et personne pour la reconnaître)
  indoors: () => [
    ["planet/oeuf", 0, 0, 0],
    ["planet/oeuf", 0.7, 0.3, 90],
    ["planet/oeuf", 0.2, 0.7, 0],
    ["planet/eclats", -0.7, 0.4, 40],
  ],
  // On enterre qui l'on peut, comme on peut
  plots: planet("cairn cairn vertebre herisson"),
  offering: "planet/petit-parasol",
  grass: { some: 1.8, wild: 1.2 },
  plants: {
    ...TOWN.plants,
    planet: planet(
      "cairn caillou touffe langues petit-parasol tuyaux caillou touffe",
    ),
  },
  covers: planet(
    "sacs herisson sacs debris-coque cristaux caisse-munitions crane parasol cocon oeil-mort",
  ),
  lone: planet("debris-coque crane parasol oeil-mort"),
  yards: ["planet/plage", "planet/epave", "planet/barrage"],
  large: planet(
    // (rien de plus large : il y en a aussi dans les cours des bâtisses)
    "projecteur cristaux ventilation projecteur crane cristaux mat tuyaux projecteur panneau",
  ),
  small: planet("caillou eclats touffe vertebre petit-parasol langues"),
  leaning: planet("fut caisse-munitions bidon fut ventilation projecteur"),
};
