import {
  type Gadget,
  HALF,
  type Hall,
  type Side,
  type Sign,
  type Thing,
} from "../blueprint";
import { round } from "../contents";
import type { Stamp } from "../stamp";
import { turnTo } from "../thing-box";
import type { Dice } from "./dice";
import {
  type Home,
  barn,
  cabin,
  dance,
  inn,
  perch,
  spread,
  stampOf,
} from "./homes";
import { type Skin, TOWN } from "./skin";
import {
  type Signs,
  type Swaps,
  chooser,
  named,
  reglazed,
  signed,
} from "./wardrobe";

const villa = (names: string): readonly string[] => named("manor", names);

/** Ce que devient chaque pièce du western ; une au hasard, la même pour tout le bâtiment */
const ROOMS: Readonly<Record<string, readonly string[]>> = {
  saloon: villa("hall salon hall"),
  parlor: villa("salon sixties"),
  store: villa("kitchen library"),
  office: villa("library lab"),
  kitchen: villa("kitchen"),
  lobby: villa("hall salon"),
  suite: villa("bedroom sixties"),
  house: villa("bedroom sixties bath"),
  cabin: villa("attic kitchen salon"),
  barn: villa("glasshouse attic"),
  adobe: villa("salon attic library"),
  ...{ porch: villa("yard"), yard: villa("garden") },
};
/** Et sous terre */
const VAULTS: Readonly<Record<string, readonly string[]>> = {
  ...{ cellar: villa("crypt lab"), tunnel: villa("mine") },
  ...{ saloon: villa("lab crypt"), adobe: villa("crypt") },
};
const FACADES = villa("brick brick brickd lime");
/** Deux camps face à face restent de deux couleurs */
const PAINTS: Readonly<Record<string, string>> = {
  ...{ red: "manor/brick", teal: "manor/lime", cream: "manor/lime" },
  ...{ plum: "manor/brickd", barn: "manor/panels", log: "manor/panels" },
};
/** Une vitrine devient une fenêtre à petits carreaux ; une baie dans une grande salle */
const PLAIN: Swaps = { glass: "window", swing: "door" };
const BRIGHT: Swaps = { glass: "curtain", swing: "door" };
const PANES: Readonly<Record<string, Swaps>> = {
  ...{ "manor/hall": BRIGHT, "manor/salon": BRIGHT, "manor/sixties": BRIGHT },
  "manor/glasshouse": { ...BRIGHT, window: "curtain" },
};

const SIGNS: Signs = {
  era: "manor",
  own: {
    hotel: villa("gate neon"),
    ecurie: villa("dog yeti hamster"),
    mine: villa("cellar wagon rats demitour"),
  },
  shops: villa("heritage hush late ring draught height balance courir bath"),
  // (entre le haut d'une porte et l'auvent)
  ...{ tallest: { high: 0.7, low: 0.5 }, raised: 3.1 },
};
/** Ce qu'on trouve dans un enclos */
const GOODS: Readonly<Record<string, string>> = {
  ...{ cheval: "manor/gargouille", abreuvoir: "manor/haie" },
};

/** Un bâtiment du western, rhabillé en brique et en papier peint : les mêmes passages */
function wear(dice: Dice, stamp: Stamp): Stamp {
  const { halls, things, signs } = stamp;
  const once = chooser(dice);
  const facade = dice.pick(FACADES);
  const dressed = ({ dress, level = 0, top }: Hall): string => {
    if (level < 0) {
      return once(`-${dress}`, VAULTS[dress] ?? VAULTS["cellar"]!);
    }
    // (une ruine : le papier peint prend la pluie)
    const outside = dress === "porch" || dress === "yard";
    return top === "open" && !outside
      ? "manor/salon"
      : once(dress, ROOMS[dress]!);
  };
  return {
    ...stamp,
    halls: halls.map(({ front, finish, ...hall }): Hall => {
      const { level = 0 } = hall;
      const painted = finish?.facade;
      const own = (painted && PAINTS[painted]) ?? facade;
      if (hall.dress.startsWith("manor/")) {
        return { ...hall, finish: { ...finish, facade: own } };
      }
      const dress = dressed(hall);
      const outside = dress === "manor/yard" || dress === "manor/garden";
      const swaps = PANES[dress] ?? PLAIN;
      return {
        ...{ ...hall, dress },
        // (pas de fausse façade : un toit plat)
        ...(front ? { top: "flat" as const } : {}),
        ...(outside || level < 0 ? {} : { finish: { facade: own } }),
        ...(hall.walls ? { walls: reglazed(hall.walls, swaps) } : {}),
        ...(hall.upper ? { upper: reglazed(hall.upper, swaps) } : {}),
      };
    }),
    ...(things
      ? {
          things: things.map((one): Thing => ({
            ...one,
            piece: GOODS[one.piece] ?? one.piece,
          })),
        }
      : {}),
    ...(signs
      ? {
          signs: signs.map((one) =>
            one.image.startsWith("manor/") ? one : signed(one, dice, SIGNS),
          ),
        }
      : {}),
  };
}

const room = (
  [x, z, w, d]: readonly [number, number, number, number],
  dress: string,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: `manor/${dress}`, ...more });

/** Accroché à ce mur, à tant de haut : `line` sa ligne, `at` la place le long de lui */
function hung(
  piece: string,
  y: number,
  [side, line, at]: readonly [Side, number, number],
  level = 0,
): Thing {
  const near = round(side === "n" || side === "w" ? line + HALF : line - HALF);
  const [x, z] = side === "n" || side === "s" ? [at, near] : [near, at];
  const turn = turnTo("n", side);
  return {
    ...{ piece: `manor/${piece}`, x, z, y },
    ...(level ? { level } : {}),
    ...(turn ? { turn } : {}),
  };
}

/** Une pancarte sur un mur */
const notice = (
  image: string,
  [x, z]: readonly [number, number],
  to: Side,
  y: number,
  [wide, high]: readonly [number, number],
): Sign => ({ ...{ image: `manor/${image}`, x, z, y, to, wide, high } });

/** La profondeur d'une salle piégée (cases) */
const TRAP = 6;

/** Un râtelier, l'arme devant, et le plafond qui descend sur qui la prend ; la poulie en `to` */
function armed(
  [x, z, w, d]: readonly [number, number, number, number],
  to: "e" | "w",
) {
  const [middle, wheel] = [x + w / 2, z + d / 2];
  // (au mur d'en face, sa pancarte au-dessus)
  const wall = (off: number) => round(to === "e" ? x + off : x + w - off);
  const gadget: Gadget = {
    ...{ id: 1, kind: "ceiling", x: wall(HALF), z: wheel, to },
  };
  return {
    things: [
      hung("ratelier", 1.4, ["n", z, middle]),
      hung("trophee", 2.2, ["n", z, x + 1.2]),
      hung("trophee", 2.2, ["n", z, x + w - 1.2]),
      { piece: "manor/peau-bete", x: middle, z: z + d / 2 + 0.2 },
    ],
    gadgets: [gadget],
    arms: [{ x: middle, z: z + 1.2, slot: 4 }],
    signs: [
      notice("gun", [middle, z + 0.21], "s", 2.8, [1.56, 0.48]),
      notice("pulley", [wall(0.21), wheel], to, 2.4, [1, 0.64]),
    ],
  } satisfies Partial<Stamp>;
}

/** Un mur de la bibliothèque pivote ; derrière, un cabinet sans fenêtre */
export const study: Home = {
  ...{ id: "bibliotheque", least: [9, 7], most: [13, 11] },
  make(dice, w, d) {
    const [wide, z] = [w - 4, dice.int(3, d - 4)];
    return stampOf(
      ...[w, d],
      [
        room([0, 0, wide, d], "library", {
          walls: {
            s: spread(wide, ["door", "window"]),
            n: spread(wide, ["window", "door"]),
            w: spread(d, ["window"]),
            e: [{ at: z, kind: "door" }],
          },
        }),
        room([wide, 0, 4, d], dice.pick(["library", "lab", "crypt"]), {
          finish: { ceiling: "manor/stars" },
          walls: { n: "wall", e: "wall", s: "wall" },
        }),
      ],
      { gadgets: [{ id: 1, kind: "secret", x: wide, z: z + 1, to: "w" }] },
    );
  },
};

/** Un petit salon, et derrière lui la salle du fusil : deux portes, qu'une grille ferme */
export const gunroom: Home = {
  ...{ id: "fusil", least: [7, 10], most: [10, 13] },
  make(dice, w, d) {
    return stampOf(
      ...[w, d],
      [
        room([0, 0, w, TRAP], "hall", {
          finish: { walls: "manor/tartan", floor: "manor/parquet" },
          walls: {
            s: [{ at: w - 3, kind: "door" }],
            e: [{ at: 2, kind: "door" }],
            ...{ n: "wall", w: "wall" },
          },
        }),
        room([0, TRAP, w, d - TRAP], dice.pick(["salon", "sixties", "hall"]), {
          walls: {
            s: spread(w, ["window", "door"]),
            w: spread(d - TRAP, ["door"]),
          },
        }),
      ],
      armed([0, 0, w, TRAP], "e"),
    );
  },
};

/** Du verre de tous les côtés, une porte devant et une derrière */
export const conservatory: Home = {
  ...{ id: "serre", least: [7, 6], most: [12, 10] },
  make(_, w, d) {
    const glass = (long: number, door: number | null) =>
      Array.from({ length: Math.floor(long / 2) }, (_, k) => 2 * k)
        .filter((at) => door === null || at !== door)
        .map((at) => ({ at, kind: "curtain" as const }));
    const middle = 2 * Math.floor(w / 4);
    const front = [
      ...[...glass(w, middle), { at: middle, kind: "door" as const }],
    ].sort((a, b) => a.at - b.at);
    return stampOf(...[w, d], [
      room([0, 0, w, d], "glasshouse", {
        walls: {
          ...{ s: front, n: front },
          ...{ w: glass(d, null), e: glass(d, null) },
        },
      }),
    ]);
  },
};

/** La largeur d'une aile, et la profondeur de la galerie du hall : moins, et un meuble la bouche */
const [WING, LOFT] = [8, 3];

/**
 * La Villa vue de face : deux ailes, et au milieu un hall de deux étages, son escalier, sa
 * galerie et son grand lustre. À gauche la bibliothèque et son cabinet secret ; à droite un
 * salon, et derrière lui la salle du fusil.
 */
export const mansion: Home = {
  ...{ id: "villa", least: [24, 11], most: [30, 12] },
  make(dice, w, d) {
    const wide = w - 2 * WING;
    const [east, door] = [w - WING, WING + Math.ceil(wide / 2)];
    const upstairs = dice.shuffled(["bedroom", "sixties", "attic"]);
    const floor = { floor: "manor/carpetr" } as const;
    const wing = (x: number, inner: Side, outer: Side, dress: string): Hall =>
      room([x, 0, WING, d], dress, {
        level: 1,
        walls: {
          [inner]: [{ at: 0, kind: "door" }],
          ...{ s: "window", n: "window", [outer]: spread(d, ["window"]) },
        },
      });
    const trap = armed([east, 0, WING, TRAP], "w");
    const halls: readonly Hall[] = [
      room([WING, LOFT, wide, d - LOFT], "hall", {
        tall: 2,
        walls: {
          s: [{ at: door - WING, kind: "door" }],
          // (l'escalier longe ce mur-là : la porte est à son pied)
          w: [{ at: d - LOFT - 2, kind: "door" }],
          // (la salle du fusil, puis le salon)
          e: [
            { at: 1, kind: "door" },
            { at: d - LOFT - 3, kind: "door" },
          ],
        },
        upper: {
          s: [
            { at: 0, kind: "window" },
            { at: door - WING, kind: "window" },
          ],
        },
      }),
      room([WING, 0, wide, LOFT], "hall", {
        walls: {
          ...{ s: "none", w: "wall", e: "wall" },
          n: spread(wide, ["door", "window"]),
        },
      }),
      room([WING, 0, wide, LOFT], "hall", {
        ...{ level: 1, finish: floor },
        walls: {
          n: spread(wide, ["window", "window"]),
          s: [
            { at: 0, kind: "none", long: 2 },
            { at: 2, kind: "rail", long: wide - 2 },
          ],
        },
      }),
      room([0, 3, WING, d - 3], "library", {
        walls: {
          ...{ s: spread(WING, ["window"]), w: spread(d - 3, ["door"]) },
          n: [{ at: 3, kind: "door" }],
        },
      }),
      room([0, 0, WING, 3], dice.pick(["lab", "library"]), {
        finish: { ceiling: "manor/stars" },
        walls: { n: "wall", w: "wall", e: "wall" },
      }),
      room([east, 0, WING, TRAP], "hall", {
        finish: { walls: "manor/tartan", floor: "manor/parquet" },
        walls: {
          ...{ n: "wall", e: "wall" },
          s: [{ at: 5, kind: "door" }],
        },
      }),
      room([east, TRAP, WING, d - TRAP], dice.pick(["salon", "kitchen"]), {
        walls: { s: "window", e: spread(d - TRAP, ["door"]) },
      }),
      ...[wing(0, "e", "w", upstairs[0]!), wing(east, "w", "e", upstairs[1]!)],
    ];
    const lamp = (at: readonly [Side, number, number], level = 0) =>
      hung("applique", 2, at, level);
    return stampOf(w, d, halls, {
      flights: [{ x: WING, z: LOFT, to: "n" }],
      things: [
        ...trap.things,
        ...[lamp(["e", east, LOFT + 4]), lamp(["s", d, door + 2.6])],
        ...[lamp(["w", WING, d - 2], 1), lamp(["e", east, d - 2], 1)],
      ],
      gadgets: [
        ...trap.gadgets,
        { id: 2, kind: "secret", x: 4, z: 3, to: "s" },
        {
          ...{ id: 3, kind: "lustre", z: LOFT + (d - LOFT) / 2 },
          x: WING + 2 + (wide - 2) / 2,
        },
      ],
      arms: trap.arms,
      signs: [
        ...trap.signs,
        notice("neon", [door + 1, d + 0.21], "s", 3.2, [2.4, 0.56]),
      ],
    });
  },
};

/** La Villa Sépulcre et ses dépendances */
export const VILLA: Skin = {
  wear,
  known: false,
  gate: mansion,
  homes: [inn, dance, study, gunroom, conservatory, perch, barn, cabin],
  village: [study, gunroom, conservatory, dance, inn, barn, cabin],
  themes: [
    {
      // Un manoir
      ...{ core: "manor/hall", facade: "manor/brick" },
      low: villa("salon library kitchen hall salon library"),
      high: villa("bedroom library bath bedroom attic"),
    },
    {
      // Une pension 1960
      ...{ core: "manor/sixties", facade: "manor/panels" },
      low: villa("sixties kitchen salon sixties bath hall"),
      high: villa("sixties bedroom bath sixties"),
    },
    {
      // Une clinique où l'on n'entre pas malade
      ...{ core: "manor/lab", facade: "manor/lime" },
      low: villa("lab kitchen lab library hall bath"),
      high: villa("lab bedroom library attic"),
    },
    {
      // Un ancien couvent
      ...{ core: "manor/hall", facade: "manor/brickd" },
      low: villa("crypt library kitchen salon crypt hall"),
      high: villa("bedroom attic library bedroom"),
    },
  ],
  heap: (dice) =>
    dice.chance(0.5)
      ? // La berline n'ira pas plus loin
        [
          ["manor/voiture", 0, 0, 90],
          ["manor/malle", 0.4, -1.6, 20],
          ["manor/caisses-vin", -3.2, 0.3, 90],
          ["manor/feuilles-mortes", 3, 0.6, 40],
          ["manor/champignons", 2.9, -0.8, 0],
        ]
      : // Un puits où quelqu'un compte encore les pièces
        [
          ["manor/puits", 0, 0, 0],
          ["manor/haie", -2.6, 0, 90],
          ["manor/haie", 2.6, 0, 90],
          ["manor/seau", 1.3, 1.2, 0],
          ["manor/feuilles-mortes", -0.9, 1.4, 70],
        ],
  // Le caveau est complet
  plots: villa("tombe tombe tombe tombe gargouille"),
  offering: "manor/champignons",
  grass: { some: 0.8, wild: 0.2 },
  plants: {
    ...TOWN.plants,
    manor: villa(
      "haie champignons touffe-herbe feuilles-mortes grand-pot touffe-herbe",
    ),
  },
  covers: villa(
    "caisses-vin haie haie caisses-vin voiture fontaine puits niche",
  ),
  lone: villa("voiture fontaine puits niche"),
  yards: ["manor/tombes", "manor/berline"],
  large: villa(
    "haie fontaine voiture puits niche arbre-mort lampadaire gargouille arbre-mort lampadaire",
  ),
  small: villa("champignons touffe-herbe feuilles-mortes touffe-herbe seau"),
  leaning: villa("caisses-vin grand-pot malle seau grand-pot caisses-vin"),
};
