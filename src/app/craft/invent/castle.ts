import {
  type Flight,
  type Gadget,
  HALF,
  type Hall,
  type Sign,
  type Thing,
} from "../blueprint";
import type { Stamp } from "../stamp";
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

const castle = (names: string): readonly string[] => named("castle", names);

/** Ce que devient chaque pièce du western ; une au hasard, la même pour tout le bâtiment */
const ROOMS: Readonly<Record<string, readonly string[]>> = {
  saloon: castle("hall keep hall"),
  parlor: castle("hall chapel"),
  store: castle("armory kitchen"),
  office: castle("library mage"),
  kitchen: castle("kitchen"),
  lobby: castle("keep hall"),
  suite: castle("chamber"),
  house: castle("chamber library"),
  cabin: castle("keep stable kitchen"),
  barn: castle("stable armory"),
  adobe: castle("keep armory mage"),
  ...{ porch: castle("rampart"), yard: castle("court") },
};
/** Et sous terre */
const VAULTS: Readonly<Record<string, readonly string[]>> = {
  ...{ cellar: castle("cellar jail"), tunnel: castle("cellar jail") },
  ...{ saloon: castle("jail chapel"), adobe: castle("chapel armory") },
};
const FACADES = castle("ashlar ashlar mossy mage");
/** Deux camps face à face restent de deux couleurs */
const PAINTS: Readonly<Record<string, string>> = {
  ...{ red: "castle/ashlar", teal: "castle/mage", cream: "castle/mossy" },
  ...{ plum: "castle/mage", barn: "castle/timber", log: "castle/timber" },
};
/** Une vitrine devient une fenêtre ; un vitrail dans une grande salle, et partout à la chapelle */
const PLAIN: Swaps = { glass: "window", swing: "door" };
const BRIGHT: Swaps = { glass: "curtain", swing: "door" };
const PANES: Readonly<Record<string, Swaps>> = {
  ...{ "castle/hall": BRIGHT, "castle/chamber": BRIGHT },
  "castle/chapel": { ...BRIGHT, window: "curtain" },
};

const SIGNS: Signs = {
  era: "castle",
  own: {
    hotel: castle("frost banquet soupe"),
    ecurie: castle("course fumier goose"),
    mine: castle("cell secret cuvee rat"),
  },
  shops: castle("kitchen lab soupe huile assaut mer conge goose"),
  // (entre le haut d'une porte et l'auvent)
  ...{ tallest: { high: 0.8, low: 0.5 }, raised: 3.1 },
};
/** Ce qu'on trouve dans un enclos */
const GOODS: Readonly<Record<string, string>> = {
  ...{ cheval: "castle/cheval", abreuvoir: "castle/fagot" },
};

/** Un toit plat : le château le borde de créneaux tout seul */
const FLAT = { top: "terrace" } as const;

/** Un bâtiment du western, rhabillé en pierre : les mêmes murs, les mêmes passages */
function wear(dice: Dice, stamp: Stamp): Stamp {
  const { halls, things, signs } = stamp;
  const once = chooser(dice);
  const facade = dice.pick(FACADES);
  const dressed = ({ dress, level = 0, top }: Hall): string => {
    if (dress.startsWith("castle/")) {
      return dress;
    }
    if (level < 0) {
      return once(`-${dress}`, VAULTS[dress] ?? VAULTS["cellar"]!);
    }
    // (une ruine : il n'en reste que les pierres)
    const outside = dress === "porch" || dress === "yard";
    return top === "open" && !outside
      ? "castle/keep"
      : once(dress, ROOMS[dress]!);
  };
  return {
    ...stamp,
    halls: halls.map(({ front, finish, rim, ...hall }): Hall => {
      const { level = 0 } = hall;
      const dress = dressed(hall);
      const painted = finish?.facade;
      const own = painted?.startsWith("castle/")
        ? painted
        : ((painted && PAINTS[painted]) ?? facade);
      const outside = dress === "castle/court" || dress === "castle/rampart";
      const swaps: Swaps = {
        ...(PANES[dress] ?? PLAIN),
        // (dehors, un muret en bas, des créneaux en haut)
        ...(outside ? { rail: level > 0 ? "battlement" : "parapet" } : {}),
      };
      return {
        ...{ ...hall, dress },
        ...(front ? FLAT : {}),
        ...(rim ? { rim: "battlement" as const } : {}),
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
            one.image.startsWith("castle/") ? one : signed(one, dice, SIGNS),
          ),
        }
      : {}),
  };
}

const keep = (
  [x, z, w, d]: readonly [number, number, number, number],
  dress: string,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: `castle/${dress}`, ...more });

/** De quoi veiller en haut d'une tour */
const watch = (x: number, z: number): readonly Thing[] => [
  { piece: "castle/longue-vue", x, z, level: 2 },
];

/** Une tour de deux étages et sa terrasse ; le second escalier est au milieu, loin du bord */
export const lookout: Home = {
  ...{ id: "tour", least: [6, 10], most: [8, 12] },
  make: (dice, w, d) =>
    stampOf(
      ...[w, d],
      [
        keep([0, 0, w, d], dice.pick(["keep", "armory", "kitchen"]), {
          walls: {
            ...{ s: [{ at: w - 3, kind: "door" }], n: "window" },
            e: spread(d, ["door", "window"]),
          },
        }),
        keep([0, 0, w, d], dice.pick(["mage", "chamber", "library"]), {
          ...{ ...FLAT, level: 1 },
          walls: { s: "window", n: "window", e: spread(d, ["window"]) },
        }),
      ],
      {
        flights: [
          { x: 0, z: 2, to: "n" },
          { x: 2, z: 2, level: 1, to: "s" },
        ],
        things: watch(w - 0.95, 0.95),
      },
    ),
};

/** Un bout de rempart : une casemate, le chemin de ronde dessus, et l'escalier de la cour */
export const rampart: Home = {
  ...{ id: "rempart", least: [10, 5], most: [16, 5] },
  make: (_, w) =>
    stampOf(
      ...[w, 5],
      [
        keep([0, 0, w, 3], "armory", {
          ...FLAT,
          walls: {
            s: [{ at: 0, kind: "door" }],
            n: spread(w, ["window", "door", "window"]),
          },
        }),
        // (le palier, au-dessus d'un réduit)
        keep([w - 2, 3, 2, 2], "armory", { ...FLAT, walls: { n: "door" } }),
        keep([0, 3, w - 2, 2], "court", {
          walls: { s: "none", w: "none", e: "wall" },
        }),
      ],
      { flights: [{ x: w - 8, z: 3, to: "e" }] },
    ),
};

/** La largeur d'une tour d'angle et du porche, et la profondeur du mur (cases) */
const [TOWER, PORCH, WALL] = [6, 4, 4];

/**
 * Une place forte vue de face : deux tours, un chemin de ronde de l'une à l'autre, et au
 * milieu un porche que coupe une herse. Derrière, une cour, par où l'on entre aussi.
 */
export const fort: Home = {
  ...{ id: "place-forte", least: [24, 10], most: [30, 11] },
  make(dice, w, d) {
    const wide = w - 2 * TOWER;
    const side = Math.floor((wide - PORCH) / 2);
    const [gate, line] = [TOWER + side, d - WALL];
    // Une des deux tours a peut-être un toit pointu : on n'y monte pas
    const peaked = dice.pick([null, "w", "e"] as const);
    const high = dice.pick(["chamber", "mage", "library"]);
    const flights: Flight[] = [];
    const tower = (x: number, inner: "e" | "w"): Hall[] => {
      const flat = peaked === (inner === "e" ? "e" : "w") || !peaked;
      const [first, next] = inner === "e" ? [x, x + 2] : [x + 4, x + 2];
      flights.push({ x: first, z: 2, to: "n" });
      if (flat) {
        flights.push({ x: next, z: 2, level: 1, to: "s" });
      }
      const outer = inner === "e" ? "w" : "e";
      return [
        keep([x, 0, TOWER, d], "keep", {
          walls: {
            ...{ s: "door", n: "window" },
            // (vers la cour, et vers la salle des gardes)
            [inner]: [
              { at: 1, kind: "door" },
              { at: d - 3, kind: "door" },
            ],
          },
        }),
        keep([x, 0, TOWER, d], inner === "e" ? "armory" : high, {
          ...{ level: 1, top: flat ? "terrace" : "gable" },
          walls: {
            ...{ s: "window", n: "window", [outer]: spread(d, ["window"]) },
            [inner]: [
              { at: 1, kind: "window" },
              { at: d - 3, kind: "door" },
            ],
          },
        }),
      ];
    };
    const guard = (x: number, long: number, inner: "e" | "w"): Hall =>
      keep([x, line, long, WALL], "armory", {
        ...FLAT,
        walls: {
          ...{ s: "window", n: "window" },
          [inner]: [{ at: 0, kind: "door" }],
        },
      });
    const halls = [
      ...[...tower(0, "e"), ...tower(w - TOWER, "w")],
      guard(TOWER, side, "e"),
      guard(gate + PORCH, wide - side - PORCH, "w"),
      keep([gate, line, PORCH, 2], "keep", {
        ...{ ...FLAT, walls: { n: "arch", s: "arch" } },
      }),
      keep([gate, line + 2, PORCH, 2], "keep", {
        ...{ ...FLAT, walls: { s: "arch" } },
      }),
      keep([TOWER, 0, wide, line], "court", {
        walls: { n: [{ at: Math.floor(wide / 2) - 1, kind: "arch" }] },
      }),
    ];
    const z = line + 2;
    const gadgets: readonly Gadget[] = [
      { id: 1, kind: "gate", x: gate + 2, z, to: "s" },
      { id: 2, kind: "button", x: gate + 0.5, z: z + HALF, to: "s" },
      { id: 3, kind: "button", x: gate + 3.5, z: z - HALF, to: "n" },
      { id: 4, kind: "button", x: gate - HALF, z: d - 1, to: "w" },
    ];
    const sign: Sign = {
      ...{ image: "castle/frost", x: gate + 2, z: d + 0.21, y: 3.22 },
      ...{ to: "s", wide: 2.08, high: 0.65 },
    };
    return stampOf(w, d, halls, {
      ...{ flights, gadgets, signs: [sign] },
      wires: [2, 3, 4].map((from) => ({ from, to: 1 })),
      things: [
        ...(peaked === "w" ? [] : watch(0.95, 0.95)),
        ...(peaked === "e" ? [] : watch(w - 0.95, 0.95)),
      ],
    });
  },
};

/** Le château de Froidecuisse et son bourg */
export const CASTLE: Skin = {
  wear,
  known: false,
  gate: fort,
  homes: [inn, dance, dance, lookout, lookout, rampart, perch, barn, cabin],
  village: [lookout, lookout, rampart, dance, inn, barn, cabin],
  themes: [
    {
      // Un donjon
      ...{ core: "castle/keep", facade: "castle/ashlar" },
      low: castle("hall kitchen armory keep cellar hall"),
      high: castle("chamber library keep chamber chapel"),
    },
    {
      // Une abbaye
      ...{ core: "castle/keep", facade: "castle/mossy" },
      low: castle("chapel kitchen cellar library keep hall"),
      high: castle("library chamber chapel library"),
    },
    {
      // Chez le mage
      ...{ core: "castle/keep", facade: "castle/mage" },
      low: castle("mage library kitchen hall mage keep"),
      high: castle("mage library chamber mage"),
    },
    {
      // Une caserne
      ...{ core: "castle/armory", facade: "castle/ashlar" },
      low: castle("armory stable kitchen hall jail armory"),
      high: castle("keep chamber armory library"),
    },
  ],
  heap: (dice) =>
    dice.chance(0.5)
      ? // La fontaine à la cuisse d'or, et ses gardes
        [
          ["castle/fontaine", 0, 0, 0],
          ["castle/bonhomme", -2.7, 0.4, 90],
          ["castle/oie", 2.4, 1.1, 200],
          ["castle/oie", 2.6, -0.9, 160],
        ]
      : // Un siège qui manque de boulets
        [
          ["castle/catapulte", 0, 0, 0],
          ["castle/vache-blason", 2.7, 0.3, 90],
          ["castle/boulets", -2.1, 0.9, 0],
          ["castle/boulets", -2.3, -0.7, 0],
          ["castle/corde", -3.3, 0.2, 0],
        ],
  // Une armée de neige
  plots: castle("bonhomme bonhomme epouvantail bonhomme"),
  offering: null,
  // (sous la neige, l'herbe est rare)
  grass: { some: 1.9, wild: 1.3 },
  plants: {
    ...TOWN.plants,
    castle: [
      ...["pierre", "pierre", "castle/flaque", "castle/bonhomme"],
      ...["castle/fagot", "castle/flaque"],
    ],
  },
  covers: castle(
    "etal fagot caisse tonneau tonneau catapulte fontaine treuil fumier",
  ),
  lone: castle("catapulte fontaine fumier treuil"),
  yards: ["castle/marche", "castle/siege", "castle/guet"],
  large: castle(
    "etal treuil catapulte vache-blason epouvantail chaudron-siege boulets bonhomme caisse",
  ),
  small: castle("oie corde flaque oie seau"),
  leaning: castle("tonneau caisse tonneau fagot sac seau echelle"),
};
