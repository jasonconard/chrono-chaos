import { board, leant, room, thing } from "../alley-parts";
import type { Cut, Gadget, Hall, Sign, Thing } from "../blueprint";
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

const alley = (names: string): readonly string[] => named("alley", names);

/** Ce que devient chaque pièce du western ; une au hasard, la même pour tout le bâtiment */
const ROOMS: Readonly<Record<string, readonly string[]>> = {
  saloon: alley("speakeasy hotel cinema"),
  parlor: alley("flat hotel office"),
  store: alley("store laundry"),
  office: alley("office"),
  kitchen: alley("kitchen laundry"),
  lobby: alley("bank hotel cinema"),
  suite: alley("hotel flat"),
  house: alley("flat office kitchen"),
  cabin: alley("store flat laundry"),
  barn: alley("garage store"),
  adobe: alley("flat laundry office"),
  ...{ porch: alley("roof"), yard: alley("lane") },
};
/** Et sous terre */
const VAULTS: Readonly<Record<string, readonly string[]>> = {
  ...{ cellar: alley("cellar store"), tunnel: alley("cellar") },
  ...{ saloon: alley("speakeasy"), adobe: alley("cellar") },
};
const OUTSIDE: ReadonlySet<string> = new Set(alley("street lane roof"));
const FACADES = alley("brick brick brick2 brick3 brickp");
/** Deux camps face à face restent de deux couleurs */
const PAINTS: Readonly<Record<string, string>> = {
  ...{ red: "alley/brick", teal: "alley/brick3", cream: "alley/brickp" },
  ...{ plum: "alley/brick2", barn: "alley/shop", log: "alley/brick2" },
};
/** Une vitrine devient une devanture là où l'on vend, une fenêtre là où l'on dort */
const PLAIN: Swaps = { glass: "window", swing: "door" };
const SHOP: Swaps = { glass: "curtain", swing: "door" };
const SHOPS: ReadonlySet<string> = new Set(
  alley("store laundry speakeasy bank cinema garage kitchen"),
);

const SIGNS: Signs = {
  era: "alley",
  own: {
    hotel: alley("hotelb trio bijou"),
    ecurie: alley("garage trio"),
    mine: alley("works arrow"),
  },
  shops: alley("laundry deli funeral garage trio marquee colombier artists"),
  // (sur la brique du parapet, au-dessus de l'auvent)
  ...{ tallest: { high: 1, low: 0.6 }, raised: 4.3 },
};
/** Ce qu'on trouve dans un enclos : un dépôt */
const GOODS: Readonly<Record<string, readonly string[]>> = {
  cheval: alley("caisses tonneaux fut-petrole poubelles"),
  abreuvoir: alley("bidons"),
};

/** Le sol de ce qui est dehors : un trottoir devant une maison, des planches entre deux toits */
const underfoot = (level: number) =>
  ({ floor: level > 0 ? "alley/plank" : "alley/pave" }) as const;

/** Un bâtiment du western, rhabillé en brique : les mêmes murs, un toit plat */
function wear(dice: Dice, stamp: Stamp): Stamp {
  const { halls, things, signs } = stamp;
  const once = chooser(dice);
  const facade = dice.pick(FACADES);
  const dressed = ({ dress, level = 0, top }: Hall): string => {
    if (level < 0) {
      return once(`-${dress}`, VAULTS[dress] ?? VAULTS["cellar"]!);
    }
    // (une ruine : la brique nue prend la pluie)
    const outside = dress === "porch" || dress === "yard";
    return top === "open" && !outside
      ? "alley/store"
      : once(dress, ROOMS[dress]!);
  };
  return {
    ...stamp,
    halls: halls.map(({ front, finish, ...hall }): Hall => {
      const { level = 0 } = hall;
      const painted = finish?.facade;
      const own = painted?.startsWith("alley/")
        ? painted
        : ((painted && PAINTS[painted]) ?? facade);
      if (hall.dress.startsWith("alley/")) {
        if (OUTSIDE.has(hall.dress)) {
          return level > 0 ? { ...hall, finish: underfoot(level) } : hall;
        }
        // (une banque garde sa pierre, sauf aux couleurs d'un camp)
        const plain = !painted && hall.dress === "alley/bank";
        return plain
          ? { ...hall, ...(finish ? { finish } : {}) }
          : { ...hall, finish: { ...finish, facade: own } };
      }
      const dress = dressed(hall);
      const outside = OUTSIDE.has(dress);
      const swaps = SHOPS.has(dress) ? SHOP : PLAIN;
      return {
        ...{ ...hall, dress },
        // (au lieu d'une fausse façade, un parapet qui porte l'enseigne)
        ...(front ? ({ top: "terrace", rim: "parapet" } as const) : {}),
        ...(hall.dress === "porch" ? { finish: underfoot(level) } : {}),
        ...(outside || level < 0 ? {} : { finish: { facade: own } }),
        ...(hall.walls ? { walls: reglazed(hall.walls, swaps) } : {}),
        ...(hall.upper ? { upper: reglazed(hall.upper, swaps) } : {}),
      };
    }),
    ...(things
      ? {
          things: things.map((one): Thing => {
            const goods = GOODS[one.piece];
            return goods
              ? { ...one, piece: dice.pick(goods), turn: 90 * dice.int(0, 3) }
              : one;
          }),
        }
      : {}),
    ...(signs
      ? {
          signs: signs.map((one) =>
            one.image.startsWith("alley/") ? one : signed(one, dice, SIGNS),
          ),
        }
      : {}),
  };
}

/** Une devanture : sa porte entre deux baies */
const WINDOWED = ["curtain", "door", "curtain"] as const;
/** Au-dessus de celle qui regarde le sud, son enseigne ; et de quoi la lire la nuit */
function front(
  dice: Dice,
  [x, w]: readonly [x: number, w: number],
  line: number,
): { readonly signs: readonly Sign[]; readonly things: readonly Thing[] } {
  const image = dice.pick(["deli", "funeral", "laundry", "colombier"]);
  // (entre les baies : une lampe veut un mur derrière elle)
  const cuts = spread(w, WINDOWED);
  const full = Array.from({ length: w }, (_, k) => k).filter((k) =>
    cuts.every(({ at }) => k < at || k > at + 1),
  );
  return {
    signs: [board(image, "s", line, [x + w / 2, 4.3, 3.4])],
    things: [full[0]!, full.at(-1)!].map((k) =>
      leant("applique", "n", line, x + k + 0.5),
    ),
  };
}

/** Une boutique, le logement au-dessus, et sa terrasse sur la rue */
export const walkup: Home = {
  ...{ id: "immeuble", least: [11, 8], most: [14, 11] },
  make(dice, w, d) {
    const [deep, half] = [d - 3, Math.floor(w / 2)];
    const facade = { finish: { facade: dice.pick(FACADES) } };
    return stampOf(
      ...[w, d],
      [
        room([0, 0, w, d], dice.pick(["store", "laundry", "office"]), {
          ...{ ...facade, top: "terrace", rim: "parapet" },
          walls: {
            s: spread(w, WINDOWED),
            e: spread(d, ["window", "door"]),
            ...{ w: spread(d, ["window"]), n: "wall" },
          },
        }),
        room([0, 0, w, deep], dice.pick(["flat", "hotel", "office"]), {
          ...{ ...facade, level: 1 },
          walls: {
            s: [
              { at: 1, kind: "window" },
              { at: half, kind: "door" },
              { at: w - 3, kind: "window" },
            ],
            ...{ w: "window", e: "window", n: [{ at: 1, kind: "window" }] },
          },
        }),
      ],
      { flights: [{ x: 2, z: 0, to: "e" }], ...front(dice, [0, w], d) },
    );
  },
};

/** La profondeur d'une boutique qui en cache une autre, et la largeur d'un coffre (cases) */
const [SHOPFRONT, VAULT] = [4, 4];
const wall = (long: number): Cut => ({ at: 0, kind: "wall", long });

/**
 * Une boutique qui ne vend rien, et le bar derrière son mur ; `x` : où commence la maison,
 * `back` : une porte de plus, vers la réserve d'à côté.
 */
function den(
  dice: Dice,
  [x, w, d]: readonly [x: number, w: number, d: number],
  back = false,
): { readonly halls: readonly Hall[]; readonly gadget: Omit<Gadget, "id"> } {
  const deep = d - SHOPFRONT;
  const at = dice.int(1, w - 3);
  return {
    halls: [
      room([x, deep, w, SHOPFRONT], dice.pick(["store", "laundry"]), {
        finish: { facade: "alley/shop" },
        walls: {
          s: spread(w, WINDOWED),
          n: [{ at, kind: "door" }],
          ...{ w: "wall", e: "wall" },
        },
      }),
      room([x, 0, w, deep], "speakeasy", {
        walls: {
          n: "wall",
          e: back ? "wall" : [{ at: 1, kind: "door" }],
          w: back ? [{ at: 0, kind: "door" }] : "wall",
        },
      }),
    ],
    gadget: { kind: "secret", x: x + at + 1, z: deep, to: "s" },
  };
}

export const hideout: Home = {
  ...{ id: "bar-cache", least: [8, 9], most: [13, 12] },
  make(dice, w, d) {
    const { halls, gadget } = den(dice, [0, w, d]);
    return stampOf(w, d, halls, {
      ...{ gadgets: [{ id: 1, ...gadget }], ...front(dice, [0, w], d) },
    });
  },
};

/**
 * Le hall de deux étages, les guichets derrière leurs barreaux, et la porte ronde rabattue
 * contre le mur : le coffre est ouvert, et donne aussi sur un bureau à l'écart.
 */
function savings(
  w: number,
  d: number,
): {
  readonly halls: readonly Hall[];
  readonly things: readonly Thing[];
  readonly signs: readonly Sign[];
} {
  const wide = w - VAULT;
  // (l'escalier en prend six, et deux à son pied)
  const loft = Math.min(4, d - 8);
  const front = d - SHOPFRONT;
  const steel = { walls: "alley/subway", floor: "alley/concrete" } as const;
  return {
    halls: [
      room([0, loft, wide, d - loft], "bank", {
        tall: 2,
        walls: {
          s: [{ at: Math.floor(wide / 2), kind: "arch" }],
          ...{ w: "wall", e: "wall" },
        },
        upper: { s: spread(wide, ["window", "window"]), w: "window" },
      }),
      room([0, 0, wide, loft], "bank", {
        walls: {
          ...{ n: spread(wide, ["window", "door"]), w: "wall", e: "wall" },
          s: [
            wall(2),
            { at: 2, kind: "bars", long: wide - 5 },
            { at: wide - 3, kind: "none", long: 3 },
          ],
        },
      }),
      room([0, 0, wide, loft], "bank", {
        ...{ level: 1, finish: { floor: "alley/carpet" } },
        walls: {
          n: spread(wide, ["window", "window"]),
          e: [{ at: 0, kind: "door" }],
          s: [
            { at: 0, kind: "none", long: 2 },
            { at: 2, kind: "rail", long: wide - 2 },
          ],
        },
      }),
      room([wide, 0, VAULT, front], "bank", {
        finish: steel,
        walls: {
          w: [{ at: loft + 1, kind: "arch" }],
          ...{ n: "wall", e: "wall", s: [{ at: 1, kind: "door" }] },
        },
      }),
      room([wide, front, VAULT, SHOPFRONT], "office", {
        walls: { s: [{ at: 1, kind: "door" }], w: "wall", e: "wall" },
      }),
    ],
    things: [
      leant("porte-coffre", "e", wide, loft + 4.4),
      leant("etagere-lingots", "e", w, 1),
      leant("etagere-lingots", "e", w, 2.4),
      thing("chariot-lingots", wide + 1.4, 1.2),
      ...[1, wide - 1, w - 0.5].map((at) => leant("applique", "n", d, at)),
    ],
    signs: [board("bank", "s", d, [wide / 2, 3.6, 4.4])],
  };
}

export const bank: Home = {
  ...{ id: "banque", least: [12, 11], most: [14, 12] },
  make(_, w, d) {
    const { halls, ...more } = savings(w, d);
    return stampOf(w, d, halls, {
      ...{ ...more, flights: [{ x: 0, z: d - 8, to: "n" }] },
    });
  },
};

/** Deux maisons, un escalier dans chacune, et une planche d'un toit à l'autre */
export const linked: Home = {
  ...{ id: "toits", least: [19, 10], most: [19, 12] },
  make: (dice, _, d) => bridged(dice, d),
};

/** Sur un toit : au premier étage */
const up = (piece: string, x: number, z: number): Thing =>
  thing(piece, x, z, { level: 1 });

/** La façade de la banque du pâté de maisons, et la largeur de sa ruelle (cases) */
const [BANK, LANE] = [12, 5];

/**
 * Tout un pâté de maisons : la banque, une impasse et son escalier de secours, puis une
 * boutique au bar caché. Tous les toits se touchent ; devant, une planche passe la ruelle.
 */
export const block: Home = {
  ...{ id: "pate-de-maisons", least: [25, 11], most: [30, 12] },
  make(dice, w, d) {
    const east = BANK + LANE;
    const { halls, things, signs } = savings(BANK, d);
    const { halls: bar, gadget } = den(dice, [east, w - east, d], true);
    const shop = front(dice, [east, w - east], d);
    return stampOf(
      ...[w, d],
      [
        ...[...halls, ...bar],
        // (la réserve au fond : son toit est le palier de l'escalier)
        room([BANK, 0, LANE, 3], "store", {
          walls: {
            ...{ w: "wall", n: [{ at: 1, kind: "door" }] },
            s: [{ at: 3, kind: "door" }],
          },
        }),
        // (sans toit, même sous la planche)
        room([BANK, 3, LANE, d - 3], "lane", {
          ...{ top: "open", walls: { w: "wall", e: "wall", s: "none" } },
        }),
        room([BANK, d - 2, LANE, 2], "roof", {
          ...{ level: 1, top: "open", finish: { floor: "alley/plank" } },
          walls: { w: "none", e: "none", n: "rail", s: "rail" },
        }),
      ],
      {
        flights: [
          { x: 0, z: d - 8, to: "n" },
          { x: BANK, z: 3, to: "n" },
        ],
        gadgets: [{ id: 1, ...gadget }],
        signs: [...signs, ...shop.signs],
        things: [
          ...[...things, ...shop.things],
          leant("applique", "n", 3, BANK + 2.3),
          leant("applique", "w", BANK, d - 0.6),
          // Là-haut, de quoi s'abriter d'un toit à l'autre
          ...[up("chateau-eau", w - 2.2, 2.2), up("verriere", east + 2.4, 4.6)],
          ...[up("mitrons", east + 1.2, 0.7), up("transat", w - 1.2, d - 2.4)],
          ...[up("aeration", BANK - 1, 4.9), up("antenne", BANK - 1.1, 7.6)],
        ],
      },
    );
  },
};

/** Bourbon Alley et ses environs */
export const RUELLE: Skin = {
  wear,
  known: false,
  gate: block,
  // (des toits où l'on passe de l'un à l'autre, avant tout)
  homes: [
    ...[linked, linked, bank, inn, dance, walkup, walkup, walkup],
    ...[hideout, hideout, perch, shop, shop, barn, cabin],
  ],
  village: [linked, bank, hideout, walkup, walkup, inn, perch, barn, cabin],
  themes: [
    {
      // Un immeuble de rapport
      ...{ core: "alley/flat", facade: "alley/brick" },
      low: alley("store kitchen laundry flat office speakeasy"),
      high: alley("flat kitchen office flat hotel"),
    },
    {
      // L'Hôtel des Soupirs
      ...{ core: "alley/hotel", facade: "alley/brick2" },
      low: alley("hotel speakeasy kitchen laundry office hotel"),
      high: alley("hotel flat hotel office hotel"),
    },
    {
      // Une banque qui prête à 40 %
      ...{ core: "alley/bank", facade: "alley/lime" },
      low: alley("bank office bank kitchen store hotel"),
      high: alley("office bank hotel office"),
    },
    {
      // Un cinéma sur un garage
      ...{ core: "alley/hotel", facade: "alley/brickp" },
      low: alley("cinema garage store speakeasy kitchen garage"),
      high: alley("cinema office flat laundry"),
    },
  ],
  heap: (dice) =>
    dice.chance(0.5)
      ? // Le lait du matin n'ira pas plus loin
        [
          ["alley/camion", 0, 0, 0],
          ["alley/bidons", 2.2, 1.7, 90],
          ["alley/flaque", -1.4, 1.8, 20],
          ["alley/chat", -3.1, 0.5, 60],
        ]
      : // Les nouvelles d'hier, et de quoi appeler demain
        [
          ["alley/kiosque", 0, 0, 0],
          ["alley/cabine", 2.1, 0.1, 0],
          ["alley/pigeon", -1.7, 1.2, 130],
          ["alley/bouche-incendie", -2, -0.5, 0],
        ],
  // Le dépôt du vinaigrier
  plots: alley("tonneaux tonneaux fut-petrole poubelles bidons"),
  offering: null,
  // (entre deux pavés, là où personne ne passe)
  grass: { some: 1.9, wild: 1.3 },
  plants: {
    ...TOWN.plants,
    alley: alley("herbes flaque plaque-egout herbes flaque grille-aeration"),
  },
  covers: alley(
    "caisses benne berline reverbere tonneaux taxi reverbere camion cabine reverbere coupe kiosque reverbere",
  ),
  lone: alley("berline camion taxi kiosque coupe livraison cabine"),
  yards: ["alley/benne"],
  large: alley(
    "reverbere reverbere reverbere benne reverbere taxi reverbere cabine reverbere",
  ),
  small: alley("plaque-egout flaque gamelles pigeon herbes grille-aeration"),
  // (des lampes, avant tout : il fait nuit)
  leaning: alley(
    "applique poubelles applique bidons caisses applique tonneaux fut-petrole",
  ),
};
