import type { Thing } from "./blueprint";
import { computerOn, mugOn, phoneOn } from "./desks";
import * as kit from "./lot-parts";
import { type Lot, glass, island, on, outside } from "./lot-parts";

/** Tout ce qui suit est du kit de la tour, sauf ce qui se casse */
const at = (piece: string, x: number, z: number, turn = 0): Thing =>
  kit.at(`tower/${piece}`, x, z, turn);
const back = (piece: string, x: number, lift = 0): Thing =>
  kit.back(`tower/${piece}`, x, lift);
const over = (
  support: Thing,
  piece: string,
  spot?: readonly [number, number],
  turn?: number,
): Thing => on(support, `tower/${piece}`, spot, turn);
/** De quoi casser, sur un meuble (breakables.ts) */
const frail = (
  piece: string,
  support: Thing,
  ...spots: readonly (readonly [dx: number, dz: number])[]
): Thing[] => glass(`tower/${piece}`, support, ...spots);
const make = (
  [id, name, w, d]: readonly [string, string, number, number],
  suits: string,
  things: readonly Thing[],
  fragile: readonly Thing[] = [],
): Lot =>
  kit.make(
    [`tower/${id}`, name, w, d],
    suits.split(" ").map((one) => `tower/${one}`),
    ...([things, fragile] as const),
  );

/** (une chaise regarde le sud : tournée d'un demi-tour, on y est assis face au nord) */
const [NORTH, EAST, WEST] = [180, 270, 90];

function desk(): Lot {
  const table = back("bureau-poste", 1.2);
  return make(
    ["poste", "Poste de travail", 3, 2],
    "office open",
    [
      ...[table, at("chaise-reunion", 1.2, 1.35, NORTH + 12)],
      ...[...computerOn(table), ...phoneOn(table)],
      ...[at("poubelle-bureau", 2.6, 0.72), over(table, "cactus", [0.65, 0])],
    ],
    [...mugOn(table), back("cadre", 2.6, 0.1)],
  );
}

/** Quatre postes dos à dos, de part et d'autre d'une cloison : on s'y accroupit */
function cubicles(): Lot {
  const desks = [1.9, 4.1].flatMap((x) => [
    at("bureau-poste", x, 1.4, NORTH),
    at("bureau-poste", x, 2.6),
  ]);
  return island(
    make(["cloisons", "Îlot de bureaux", 6, 4], "open office", [
      ...[at("cloison", 3, 2), ...desks],
      ...[at("chaise-reunion", 1.9, 0.5, 8), at("chaise-reunion", 4, 0.45)],
      at("chaise-reunion", 1.8, 3.55, NORTH),
      at("chaise-reunion", 4.1, 3.5, NORTH - 14),
      ...desks.flatMap((desk, k) => computerOn(desk, k === 2)),
      ...phoneOn(desks[3]!),
      over(desks[1]!, "agrafeuse-gelee", [0.65, 0], 20),
      over(desks[2]!, "canard-bain", [-0.65, 0], 200),
      ...[...mugOn(desks[0]!), ...mugOn(desks[3]!)],
    ]),
  );
}

function meeting(): Lot {
  const table = at("table-reunion", 3.5, 2);
  const seats = [2, 3.5, 5].flatMap((x) => [
    at("chaise-reunion", x, 0.75),
    at("chaise-reunion", x, 3.25, NORTH),
  ]);
  return island(
    make(
      ["reunion", "Table de réunion", 7, 4],
      "meeting boss",
      [
        ...[table, ...seats, over(table, "retroprojecteur", [1.7, 0], EAST)],
        over(table, "gobelets", [-1.4, 0.3], 30),
      ],
      [
        ...frail("carafe", table, [-0.35, 0.05]),
        ...frail("mug", table, [-0.3, -0.5], [0.05, 0.5], [-1.5, -0.5]),
      ],
    ),
  );
}

function boss(): Lot {
  const table = at("bureau-patron", 3, 2.4, NORTH);
  return make(
    ["direction", "Grand bureau", 6, 4],
    "boss",
    [
      ...[table, at("chaise-course", 3, 1.15), back("trophee-truite", 3, 0.1)],
      ...[back("bibliotheque", 1), at("buste-dore", 5.5, 0.5)],
      ...[at("globe-bar", 5.4, 2.3), over(table, "peluche", [-1.1, 0], NORTH)],
    ],
    [...frail("lampe-bureau", table, [1.25, -0.1]), back("cadre", 4.3, 0.1)],
  );
}

function reception(): Lot {
  const counter = at("accueil", 3.5, 1.9);
  return island(
    make(
      ["accueil", "Comptoir d’accueil", 7, 3],
      "lobby",
      [
        ...[
          counter,
          at("chaise-reunion", 2.4, 0.8),
          at("parapluies", 6.7, 0.6),
        ],
        ...[
          at("chaise-reunion", 4.6, 0.8, 10),
          over(counter, "cactus", [2.5, 0]),
        ],
      ],
      [
        ...glass("vase", counter, [-2.4, 0]),
        ...frail("plante", counter, [1.6, 0]),
      ],
    ),
  );
}

function lounge(): Lot {
  const table = at("table-basse", 1.8, 1.7);
  return make(["attente", "Coin attente", 6, 3], "lobby boss meeting", [
    ...[back("canape-hall", 1.8), table, back("aquarium", 4.6)],
    ...[over(table, "gobelets", [0.25, 0], 40)],
    at("jardiniere", 4.5, 2.5, 90),
  ]);
}

/** Deux rangées face à face : une allée sombre, et de quoi se cacher au bout */
function racks(): Lot {
  return island(
    make(["serveurs", "Allée de serveurs", 5, 4], "servers", [
      ...[at("serveurs", 2.5, 0.6), at("serveurs", 2.5, 3.4, NORTH)],
    ]),
  );
}

function control(): Lot {
  const [desk, box] = [back("pupitre", 1.3), back("cartons", 3.3)];
  return make(
    ["console", "Console", 4, 2],
    "servers stairwell",
    [
      ...[desk, box, at("chaise-reunion", 1.3, 1.4, NORTH)],
      ...[back("extincteur", 2.5), over(desk, "gobelets", [0.6, 0], 10)],
    ],
    frail("ecran", desk, [-0.45, -0.1]),
  );
}

function canteen(): Lot {
  const [sink, one, two] = [
    ...([back("plan-cuisine", 2.4), at("table-cafeteria", 1.7, 3)] as const),
    at("table-cafeteria", 4.9, 2.9, 30),
  ] as [Thing, Thing, Thing];
  return make(
    ["cafeteria", "Cuisine équipée", 7, 4],
    "cafeteria",
    [
      ...[sink, back("frigo", 5.8), over(sink, "micro-ondes", [-1.7, 0])],
      ...[one, at("chaise-reunion", 0.7, 3, EAST)],
      ...[at("chaise-reunion", 2.7, 3, WEST), over(one, "pizza", [0, 0.1], 20)],
      ...[two, at("chaise-reunion", 5.9, 2.9, WEST)],
    ],
    glass("bouteille", two, [0.1, 0.1], [-0.15, 0]),
  );
}

function pause(): Lot {
  return make(
    ["pause", "Coin pause", 4, 2],
    "office open cafeteria lobby stairwell parking",
    [
      ...[back("distributeur", 0.7), back("fontaine-eau", 1.8)],
      at("poubelle-bureau", 3, 0.72),
    ],
  );
}

function copies(): Lot {
  const [machine, files] = [back("photocopieuse", 1), back("classeurs", 3.9)];
  return make(["copie", "Reprographie", 6, 3], "office open", [
    ...[machine, files, at("ramettes", 2.6, 1.6, 15)],
    ...[at("cartons", 5.2, 1.6, 80), over(files, "machine-a-ecrire", [1, 0])],
  ]);
}

function archives(): Lot {
  const files = back("classeurs", 2);
  return make(["archives", "Archives", 6, 2], "office meeting boss stairwell", [
    ...[files, back("bibliotheque", 4.95)],
    ...[over(files, "cactus", [-1.5, 0]), over(files, "sapin-mini", [1.4, 0])],
    at("cartons", 1, 1.4, 25),
  ]);
}

function washroom(): Lot {
  return make(["sanitaires", "Lavabos", 7, 2], "restroom", [
    ...[back("lavabos", 1.7), back("urinoirs", 5)],
    ...[at("panneau-mouille", 3.4, 1.5, 25), at("seau-serpillere", 3.4, 0.6)],
  ]);
}

function stalls(): Lot {
  return make(["cabinets", "Cabinets", 3, 2], "restroom", [
    back("wc", 0.7),
    back("wc", 2.1),
  ]);
}

function lockers(): Lot {
  return make(["vestiaire", "Vestiaire", 5, 3], "restroom stairwell site", [
    ...[back("casiers", 2.5), at("banc-vestiaire", 2.5, 1.9)],
    at("cireuse", 4.5, 1.8, 40),
  ]);
}

function party(): Lot {
  const table = back("buffet-noel", 2.1);
  return make(
    ["fete", "Pot de Noël", 7, 3],
    "cafeteria meeting open",
    [
      ...[table, back("enceinte", 4.5), back("ecran-karaoke", 5.9)],
      ...[at("cadeaux", 0.8, 1.8, 20), at("ballon", 4.5, 1.2)],
      ...[over(table, "fontaine-chocolat", [0.9, 0]), at("ballon", 4.9, 1, 50)],
    ],
    glass("bouteille", table, [-1.4, 0.1], [-1.2, -0.05]),
  );
}

function gym(): Lot {
  return make(["sport", "Coin sport", 5, 3], "boss open", [
    ...[at("velo-appartement", 0.8, 1), at("putting", 2.8, 2.2)],
    back("fontaine-eau", 2),
  ]);
}

function works(): Lot {
  const [bench, slabs] = [back("etabli", 1.4), at("plaques-platre", 5.4, 1)];
  return make(["chantier", "Travaux", 7, 4], "site parking", [
    ...[bench, slabs, at("echafaudage", 2.4, 2.9, WEST)],
    ...[at("pots-peinture", 0.6, 1.6), at("bidons", 6.2, 2.8)],
    ...[over(bench, "radio-chantier", [0.7, 0]), at("cone", 4.6, 2.2)],
    at("cone", 4.9, 3.4),
  ]);
}

function supplies(): Lot {
  return outside(
    make(["materiaux", "Matériaux", 6, 4], "site roof parking", [
      ...[at("sacs-ciment", 0.8, 1.5), at("poutrelles", 3.8, 0.6)],
      ...[at("betonniere", 2.6, 2.6), at("brouette", 4.3, 2.5, 30)],
      ...[at("touret", 5.4, 2), at("caisse-bois", 5.2, 3.3, 12)],
    ]),
  );
}

function terrace(): Lot {
  return outside(
    make(["terrasse", "Terrasse", 6, 4], "roof", [
      ...[at("jardiniere", 0.5, 2), at("jardiniere", 5.5, 2, NORTH)],
      ...[at("table-cafeteria", 3, 1.7), at("telescope", 4.4, 0.7)],
      ...[at("chaise-reunion", 2, 1.7, EAST), at("pigeon", 2.4, 3.3, 40)],
      ...[at("chaise-reunion", 4, 1.8, WEST), at("pigeon", 3.4, 3.5, 200)],
    ]),
  );
}

function fountain(): Lot {
  return outside(
    make(["fontaine", "Fontaine", 5, 5], "roof lobby", [
      ...[at("fontaine", 2.3, 2.5), at("jardiniere", 2.4, 0.5, 90)],
      ...[at("jardiniere", 2.4, 4.5, 90), at("pigeon", 4.4, 1, 120)],
      at("pigeon", 4.2, 3.8, 300),
    ]),
  );
}

export const TOWER_LOTS: readonly Lot[] = [
  ...[desk(), cubicles(), meeting(), boss(), reception(), lounge()],
  ...[copies(), archives(), racks(), control(), canteen(), pause()],
  ...[party(), gym(), washroom(), stalls(), lockers()],
  ...[works(), supplies(), terrace(), fountain()],
];
