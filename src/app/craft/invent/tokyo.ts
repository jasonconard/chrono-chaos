import type { Cut, Hall, Joint, Sign, Thing } from "../blueprint";
import { board, leant, room, thing } from "../karaoke-parts";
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
import {
  type Signs,
  type Swaps,
  chooser,
  named,
  reglazed,
  signed,
} from "./wardrobe";

const tokyo = (names: string): readonly string[] => named("karaoke", names);

/** Ce que devient chaque pièce du western ; une au hasard, la même pour tout le bâtiment */
const ROOMS: Readonly<Record<string, readonly string[]>> = {
  saloon: tokyo("bar karaoke ramen"),
  parlor: tokyo("tatami karaoke arcade"),
  store: tokyo("konbini ramen arcade"),
  office: tokyo("capsule backroom"),
  kitchen: tokyo("ramen backroom sushi"),
  lobby: tokyo("capsule dance arcade"),
  suite: tokyo("capsule tatami"),
  house: tokyo("tatami capsule sushi"),
  cabin: tokyo("ramen bar tatami"),
  barn: tokyo("arcade dance konbini"),
  adobe: tokyo("baths sushi bar"),
  ...{ porch: tokyo("roof"), yard: tokyo("lane") },
};
/** Et sous terre */
const VAULTS: Readonly<Record<string, readonly string[]>> = {
  ...{ cellar: tokyo("backroom"), tunnel: tokyo("backroom") },
  ...{ saloon: tokyo("bar karaoke"), adobe: tokyo("baths") },
};
const OUTSIDE: ReadonlySet<string> = new Set(tokyo("street lane roof"));
const FACADES = tokyo("tilea tilec tiled brick brick2 panelw concrete");
/** Deux camps face à face restent de deux couleurs */
const PAINTS: Readonly<Record<string, string>> = {
  ...{ red: "karaoke/brick", teal: "karaoke/tilea", cream: "karaoke/tilec" },
  ...{ plum: "karaoke/tiled", barn: "karaoke/slat", log: "karaoke/brick2" },
};
/** Une vitrine devient une devanture là où l'on vend, une fenêtre là où l'on dort */
const PLAIN: Swaps = { glass: "window" };
const SHOP: Swaps = { glass: "curtain" };
const SHOPS: ReadonlySet<string> = new Set(
  tokyo("arcade dance ramen sushi konbini karaoke"),
);
const SIGNS: Signs = {
  era: "karaoke",
  own: {
    hotel: tokyo("hotel"),
    ecurie: tokyo("superette jeux"),
    mine: tokyo("pinceo"),
  },
  shops: tokyo("jeux ramen hotel superette tako cafe fleurs"),
  // (sur le parapet, au-dessus de l'auvent)
  ...{ tallest: { high: 0.9, low: 0.6 }, raised: 4.3 },
};
/** Ce qu'on trouve dans un enclos : l'arrière d'une supérette */
const GOODS: Readonly<Record<string, readonly string[]>> = {
  cheval: tokyo("casiers cartons poubelles"),
  abreuvoir: tokyo("bac"),
};

/** Un bâtiment du western, rhabillé : les mêmes murs, un toit plat */
function wear(dice: Dice, stamp: Stamp): Stamp {
  const once = chooser(dice);
  const facade = dice.pick(FACADES);
  const dressed = ({ dress, level = 0, top }: Hall): string => {
    if (level < 0) {
      return once(`-${dress}`, VAULTS[dress] ?? VAULTS["cellar"]!);
    }
    // (une ruine : le béton nu prend la pluie)
    return top === "open" && dress !== "porch" && dress !== "yard"
      ? "karaoke/backroom"
      : once(dress, ROOMS[dress]!);
  };
  return {
    ...stamp,
    halls: stamp.halls.map(({ front, finish, ...hall }): Hall => {
      const painted = finish?.facade;
      const camp = painted && PAINTS[painted];
      if (hall.dress.startsWith("karaoke/")) {
        const own = camp ? { ...finish, facade: camp } : finish;
        return { ...hall, ...(own ? { finish: own } : {}) };
      }
      const dress = dressed(hall);
      const swaps = SHOPS.has(dress) ? SHOP : PLAIN;
      const plain = OUTSIDE.has(dress) || (hall.level ?? 0) < 0;
      return {
        ...{ ...hall, dress },
        // (au lieu d'une fausse façade, un parapet qui porte l'enseigne)
        ...(front ? ({ top: "terrace", rim: "parapet" } as const) : {}),
        ...(plain ? {} : { finish: { facade: camp || facade } }),
        ...(hall.walls ? { walls: reglazed(hall.walls, swaps) } : {}),
        ...(hall.upper ? { upper: reglazed(hall.upper, swaps) } : {}),
      };
    }),
    ...(stamp.things
      ? {
          things: stamp.things.map((one): Thing => {
            const goods = GOODS[one.piece];
            return goods
              ? { ...one, piece: dice.pick(goods), turn: 90 * dice.int(0, 3) }
              : one;
          }),
        }
      : {}),
    ...(stamp.signs
      ? {
          signs: stamp.signs.map((one) =>
            one.image.startsWith("karaoke/") ? one : signed(one, dice, SIGNS),
          ),
        }
      : {}),
  };
}

/** Le commerce du bas : sa salle, l'enseigne au-dessus de sa porte (m), et son drapeau */
const BELOW = [
  ["arcade", "jeux", 4.6, "drapeau-jeux"],
  ["ramen", "ramen", 3.8, "drapeau-brochettes"],
  ["konbini", "superette", 6, "drapeau-parapluies"],
  ["sushi", "tako", 3.2, "drapeau-sushi"],
  ["bar", "cafe", 2.6, "drapeau-bar"],
  ["capsule", "hotel", 4.8, "drapeau-hotel"],
] as const;
/** Ce qu'il y a au-dessus : on n'y monte que si l'on sait ce qu'on cherche */
const ABOVE = "dance karaoke capsule tatami bar arcade baths".split(" ");
const FLAGS =
  "drapeau-chant drapeau-voyante drapeau-dentiste drapeau-go drapeau-bains drapeau-disques drapeau-clefs drapeau-lunettes".split(
    " ",
  );
/** Une devanture : sa porte entre deux baies */
const WINDOWED = ["curtain", "swing", "curtain"] as const;

/** Tant de cases de ce côté-là, ouvertes autrement */
const cut = (kind: Joint, at: number): Cut => ({ at, kind });

interface Floors {
  readonly halls: readonly Hall[];
  readonly flights: NonNullable<Stamp["flights"]>;
  readonly signs: readonly Sign[];
  readonly things: readonly Thing[];
}

/**
 * Un immeuble étroit : un commerce, un autre au-dessus, et un toit où l'on marche. Les
 * escaliers se croisent contre le mur du fond ; `link` : le côté des passerelles.
 */
function tower(
  dice: Dice,
  [x, w, d]: readonly [x: number, w: number, d: number],
  storeys: number,
  link?: "w" | "e",
): Floors {
  const facade = { finish: { facade: dice.pick(FACADES) } };
  const [below, name, wide, flag] = dice.pick(BELOW);
  const lofts = dice.shuffled(ABOVE.filter((one) => one !== below));
  const bridge = [cut("swing", d - 3)];
  const halls = Array.from({ length: storeys }, (_, level) => {
    const top = level === storeys - 1;
    return room([x, 0, w, d], level > 0 ? lofts[level - 1]! : below, {
      ...{ ...facade, ...(level > 0 ? { level } : {}) },
      ...(top ? ({ top: "terrace", rim: "parapet" } as const) : {}),
      walls: {
        n: level > 0 ? "wall" : [cut("swing", w - 2)],
        s:
          level > 0
            ? spread(w, ["window", "window", "window"])
            : spread(w, WINDOWED),
        w: level === 1 && link === "w" ? bridge : [cut("window", 4)],
        e: level === 1 && link === "e" ? bridge : [cut("window", 4)],
      },
    });
  });
  const flags = dice.shuffled(FLAGS);
  return {
    halls,
    // (le pied de l'un est au bout de l'autre, une rangée plus loin)
    flights: Array.from({ length: storeys }, (_, level) => ({
      ...{ x: x + 2, z: 2 * (level % 2) },
      ...(level > 0 ? { level } : {}),
      to: level % 2 ? ("w" as const) : ("e" as const),
    })),
    signs: [board(name, "s", d, [x + w / 2, 3.3, wide])],
    things: [
      leant(flag, "n", d, x + 0.5, 1),
      ...(storeys > 2 ? [leant(flags[0]!, "n", d, x + w - 0.5, 2)] : []),
    ],
  };
}

/** Sur un toit : de quoi s'abriter, et ce qui ronronne */
const onRoof = (
  level: number,
  ...all: readonly (readonly [piece: string, x: number, z: number])[]
): readonly Thing[] =>
  all.map(([piece, x, z]) => thing(piece, x, z, { level }));

export const walkup: Home = {
  ...{ id: "petit-immeuble", least: [10, 8], most: [13, 12] },
  make(dice, w, d) {
    const one = tower(dice, [0, w, d], 2);
    return stampOf(w, d, one.halls, {
      ...{ flights: one.flights, signs: one.signs },
      things: [
        ...one.things,
        ...onRoof(2, ["clim", w - 1.6, d - 1.6], ["antenne", 0.8, d - 0.8]),
      ],
    });
  },
};

export const highrise: Home = {
  ...{ id: "immeuble", least: [10, 8], most: [12, 12] },
  make(dice, w, d) {
    const one = tower(dice, [0, w, d], 3);
    return stampOf(w, d, one.halls, {
      ...{ flights: one.flights, signs: one.signs },
      things: [
        ...one.things,
        ...onRoof(3, ["citerne", w - 1.6, d - 1.6], ["cheminee", 1.2, d - 1.4]),
      ],
    });
  },
};

/** De l'un à l'autre : la largeur de la ruelle (cases) */
const LANE = 3;

/**
 * Deux immeubles et leur ruelle : une passerelle au premier, une autre d'un toit à l'autre.
 * Chaque étage a deux accès, et l'on ne redescend jamais par où l'on est monté.
 */
export const twins: Home = {
  ...{ id: "toits-relies", least: [23, 8], most: [27, 12] },
  make(dice, w, d) {
    const a = Math.floor((w - LANE) / 2);
    const east = a + LANE;
    const [left, right] = [
      tower(dice, [0, a, d], 2, "e"),
      tower(dice, [east, w - east, d], 2, "w"),
    ];
    const deck = (level: number) =>
      room([a, d - 3, LANE, 2], "roof", {
        ...{ level, top: "open", finish: { floor: "karaoke/braille" } },
        walls: {
          ...(level > 1 ? { w: "none", e: "none" } : {}),
          ...{ n: "rail", s: "rail" },
        },
      });
    return stampOf(
      ...[w, d],
      [...left.halls, ...right.halls, deck(1), deck(2)],
      {
        flights: [...left.flights, ...right.flights],
        signs: [...left.signs, ...right.signs],
        things: [
          ...[...left.things, ...right.things],
          leant("distributeurs", "e", a, 1.6),
          thing("flaque", a + 1.7, 4.4),
          ...onRoof(
            2,
            ["clim", a - 1.6, 1.4],
            ["antenne", 0.8, d - 0.8],
            ["citerne", w - 1.7, d - 1.7],
          ),
        ],
      },
    );
  },
};

/** Karaoké-chō et ses environs */
export const TOKYO: Skin = {
  wear,
  known: false,
  gate: twins,
  must: [highrise, walkup],
  homes: [
    ...[highrise, highrise, highrise, walkup, walkup, walkup, walkup],
    ...[inn, dance, perch, shop, shop, barn, cabin],
  ],
  village: [walkup, highrise, walkup, perch, dance, barn, cabin],
  themes: [
    {
      // Un immeuble de jeux
      ...{ core: "karaoke/arcade", facade: "karaoke/tiled" },
      low: tokyo("arcade konbini ramen arcade backroom dance"),
      high: tokyo("dance arcade karaoke bar dance"),
    },
    {
      // Un hôtel où l'on dort en tiroir
      ...{ core: "karaoke/capsule", facade: "karaoke/tilec" },
      low: tokyo("capsule baths konbini capsule backroom ramen"),
      high: tokyo("capsule tatami capsule bar"),
    },
    {
      // Un immeuble de restaurants
      ...{ core: "karaoke/ramen", facade: "karaoke/brick2" },
      low: tokyo("ramen sushi backroom konbini bar ramen"),
      high: tokyo("sushi tatami bar karaoke"),
    },
    {
      // Trois étages de fausses notes
      ...{ core: "karaoke/karaoke", facade: "karaoke/brick" },
      low: tokyo("karaoke bar konbini karaoke backroom dance"),
      high: tokyo("karaoke dance karaoke tatami"),
    },
  ],
  heap: (dice) =>
    dice.chance(0.5)
      ? // Le compteur tourne toujours
        [
          ["karaoke/taxi", 0, 0, 0],
          ["karaoke/cones", 2.9, 0.9, 0],
          ["karaoke/cones", 2.9, -0.8, 0],
          ["karaoke/flaque", -1.4, 1.7, 20],
          ["karaoke/chat", -3.1, 0.5, 60],
        ]
      : // Le dernier journal, et le premier café
        [
          ["karaoke/kiosque", 0, 0, 0],
          ["karaoke/distributeurs", 2.6, 0.2, 0],
          ["karaoke/chevalet", -2, 0.9, 20],
          ["karaoke/chat", -2.4, -0.7, 130],
        ],
  // L'arrière d'une supérette
  plots: tokyo("casiers casiers cartons poubelles pots"),
  offering: null,
  // (entre deux dalles, là où personne ne passe)
  grass: { some: 2.2, wild: 1.6 },
  plants: {
    ...TOWN.plants,
    alley: tokyo("flaque pots plaque-egout flaque pots plante"),
  },
  covers: tokyo(
    "bac taxi distributeurs lampadaire kiosque lampadaire mini echoppe lampadaire bac sportive lampadaire bambou",
  ),
  lone: tokyo("taxi kiosque mini echoppe sportive camionnette"),
  yards: ["karaoke/distributeurs", "karaoke/echoppe", "karaoke/plantes"],
  large: tokyo(
    "lampadaire lampadaire bac lampadaire benne lampadaire poteau-rue taxi lampadaire",
  ),
  small: tokyo("plaque-egout flaque pots cones chat flaque"),
  // (des lampes, avant tout : il fait nuit)
  leaning: tokyo(
    "neon-rose distributeurs neon-bleu neon-vert poubelles neon-rose neon-bleu bambou",
  ),
};
