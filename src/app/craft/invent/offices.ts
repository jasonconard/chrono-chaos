import type { Cut, Hall, Sign, Thing, Wall } from "../blueprint";
import { KITS } from "../sheets";
import type { Stamp } from "../stamp";
import type { Dice } from "./dice";
import { barn, cabin, dance, inn, perch, shop } from "./homes";
import { type Skin, TOWN } from "./skin";

const tower = (names: string): readonly string[] =>
  names.split(" ").map((one) => `tower/${one}`);

/** Ce que devient chaque pièce du western ; une au hasard, la même pour tout le bâtiment */
const ROOMS: Readonly<Record<string, readonly string[]>> = {
  saloon: tower("open cafeteria open"),
  parlor: tower("meeting open"),
  store: tower("open office"),
  office: tower("office"),
  kitchen: tower("cafeteria restroom"),
  lobby: tower("lobby"),
  suite: tower("boss meeting"),
  house: tower("office boss"),
  cabin: tower("office servers site"),
  barn: tower("parking site"),
  adobe: tower("open servers"),
  ...{ porch: tower("roof"), yard: tower("roof") },
};
/** Et sous terre */
const VAULTS: Readonly<Record<string, readonly string[]>> = {
  ...{ cellar: tower("parking"), tunnel: tower("parking stairwell") },
  ...{ saloon: tower("servers cafeteria"), adobe: tower("servers") },
};
/** Là, les murs sont bruts, dehors comme dedans */
const RAW: ReadonlySet<string> = new Set(tower("site parking"));
const FACADES = tower("panels blue smoked marble");
/** Deux bâtiments côte à côte restent de deux couleurs */
const PAINTS: Readonly<Record<string, string>> = {
  ...{ red: "tower/panels", teal: "tower/blue", cream: "tower/marble" },
  ...{ plum: "tower/smoked", barn: "tower/concrete" },
};
/** L'enseigne d'un service, d'un immeuble, d'un chantier ou d'un sous-sol */
const SIGNS: Readonly<Record<string, readonly string[]>> = {
  ...{ hotel: tower("ad2 logob grandprix"), ecurie: tower("works mur") },
  mine: tower("coffre server"),
};
const SHOPS = tower("compta sav ventes logob");
/** Ce qui remplace les bêtes d'un enclos : c'est un chantier */
const GOODS: Readonly<Record<string, readonly string[]>> = {
  cheval: tower("touret bidons betonniere caisse-bois"),
  abreuvoir: tower("etabli"),
};

/** Sa hauteur au plus : au-dessus d'un étage, ou serrée au bord du toit (m) */
const TALLEST = { high: 1.1, low: 0.75 } as const;
/** Une fausse façade montait plus haut que ce garde-corps : son enseigne descend (m) */
const RAISED = { from: 5, to: 4.35 } as const;

/** Une enseigne garde ses proportions, sans dépasser la largeur de celle qu'elle remplace */
function signed({ image, ...rest }: Sign, dice: Dice): Sign {
  const name = dice.pick(SIGNS[image] ?? SHOPS);
  const [, , w, h] = KITS.tower!.signs[name.slice("tower/".length)]!;
  const most = rest.y > RAISED.from ? TALLEST.high : TALLEST.low;
  const wide = Math.min(rest.wide, (most * w) / h);
  return {
    ...{ ...rest, image: name, wide: Math.round(100 * wide) / 100 },
    y: rest.y === RAISED.from ? RAISED.to : rest.y,
    high: Math.round((100 * wide * h) / w) / 100,
  };
}

/** Une vitrine devient une baie, et des portes battantes une porte */
const paned = (wall: Wall | undefined): Wall | undefined =>
  typeof wall === "string" || wall === undefined
    ? wall
    : wall.map((cut): Cut => ({
        ...cut,
        kind:
          cut.kind === "glass"
            ? "curtain"
            : cut.kind === "swing"
              ? "door"
              : cut.kind,
      }));
const glazed = (walls: Hall["walls"]): Hall["walls"] =>
  walls &&
  Object.fromEntries(
    Object.entries(walls).map(([side, wall]) => [side, paned(wall)]),
  );

/** Un bâtiment du western, rhabillé en bureaux : les mêmes murs, les mêmes passages */
function wear(dice: Dice, stamp: Stamp): Stamp {
  const { halls, flights = [], things, signs } = stamp;
  const chosen = new Map<string, string>();
  const once = (key: string, all: readonly string[]): string => {
    const one = chosen.get(key) ?? dice.pick(all);
    chosen.set(key, one);
    return one;
  };
  const facade = dice.pick(FACADES);
  // (presque toute la salle est un escalier qui descend)
  const hut = flights.some(({ level }) => level === -1) && halls.length === 2;
  const dressed = ({ dress, level = 0, top }: Hall): string => {
    if (dress.startsWith("tower/")) {
      return dress;
    }
    if (level < 0) {
      return once(`-${dress}`, VAULTS[dress] ?? VAULTS["cellar"]!);
    }
    const outside = dress === "porch" || dress === "yard";
    if (top === "open" && !outside) {
      return "tower/site";
    }
    return hut ? "tower/stairwell" : once(dress, ROOMS[dress]!);
  };
  return {
    ...stamp,
    halls: halls.map(({ front, finish, ...hall }): Hall => {
      const dress = dressed(hall);
      const painted = finish?.facade;
      const paint = RAW.has(dress)
        ? "tower/concrete"
        : painted
          ? (PAINTS[painted] ??
            (painted.startsWith("tower/") ? painted : facade))
          : facade;
      const own =
        dress === "tower/roof"
          ? { floor: hall.dress === "yard" ? "tower/asphalt" : "tower/slab" }
          : (hall.level ?? 0) < 0
            ? {}
            : { facade: paint };
      return {
        ...{ ...hall, dress },
        // (au lieu d'une fausse façade, de quoi porter l'enseigne)
        ...(front ? ({ top: "terrace", rim: "parapet" } as const) : {}),
        ...(Object.keys(own).length > 0 ? { finish: own } : {}),
        ...(hall.walls ? { walls: glazed(hall.walls) } : {}),
        ...(hall.upper ? { upper: glazed(hall.upper) } : {}),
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
    ...(signs ? { signs: signs.map((one) => signed(one, dice)) } : {}),
  };
}

const GROUND = tower("jardiniere jardiniere cone gravats caisse-bois pigeon");

/** La tour de bureaux et sa rue */
export const OFFICES: Skin = {
  wear,
  known: false,
  // (une avenue : des étages d'abord, et peu de guérites)
  homes: [inn, inn, inn, dance, dance, shop, perch, perch, barn, cabin],
  themes: [
    {
      // Un siège social
      ...{ core: "tower/stairwell", facade: "tower/panels" },
      low: tower("lobby cafeteria open meeting restroom office"),
      high: tower("open office meeting boss open"),
    },
    {
      // Un centre de calcul
      ...{ core: "tower/stairwell", facade: "tower/smoked" },
      low: tower("servers open cafeteria office restroom servers"),
      high: tower("servers open meeting office"),
    },
    {
      // Une banque
      ...{ core: "tower/lobby", facade: "tower/marble" },
      low: tower("lobby office meeting cafeteria open lobby"),
      high: tower("boss office meeting open"),
    },
    {
      // Un étage terminé, le reste en chantier
      ...{ core: "tower/stairwell", facade: "tower/concrete" },
      low: tower("site open parking cafeteria site office"),
      high: tower("site open site office"),
    },
  ],
  heap: (dice) =>
    dice.chance(0.5)
      ? // Une fontaine entre deux bacs
        [
          ["tower/fontaine", 0, 0, 0],
          ["tower/jardiniere", -2.5, 0, 0],
          ["tower/jardiniere", 2.5, 0, 0],
          ["tower/pigeon", 1.7, 1.4, 130],
          ["tower/pigeon", -1.6, -1.5, 300],
        ]
      : // Un trou qu'on allait reboucher
        [
          ["tower/betonniere", 0, 0, 0],
          ["tower/sacs-ciment", -2, 0, 0],
          ["tower/gravats", 2.2, 0.3, 0],
          ["tower/cone", -3.3, 1.3, 20],
          ["tower/cone", 3.5, -1.2, 60],
          ["tower/cone", -3.4, -1.2, 40],
          ["tower/pigeon", 3.3, 1.3, 220],
        ],
  // Un dépôt de chantier
  plots: tower("caisse-bois touret bidons gravats"),
  offering: null,
  // (entre deux dalles, là où personne ne passe)
  grass: { some: 1.9, wild: 1.3 },
  plants: { ...TOWN.plants, tower: GROUND, alley: GROUND },
  covers: tower(
    "jardiniere jardiniere caisse-bois touret bidons betonniere echafaudage",
  ),
  lone: tower("betonniere echafaudage"),
  yards: ["tower/materiaux", "tower/fontaine", "tower/terrasse"],
  large: tower(
    "toilettes-chantier echafaudage poutrelles plaques-platre jardiniere etabli touret jardiniere",
  ),
  small: tower("pigeon cone pigeon"),
  leaning: tower("cartons poubelle-bureau cartons bidons caisse-bois"),
};
