import type { Thing } from "./blueprint";
import * as kit from "./lot-parts";
import { type Lot, glass, island, on, outside } from "./lot-parts";

/** Tout ce qui suit est du kit du château, sauf le lit, la commode, la paillasse et ce qui se casse */
const at = (piece: string, x: number, z: number, turn = 0): Thing =>
  kit.at(`castle/${piece}`, x, z, turn);
const back = (piece: string, x: number, lift = 0): Thing =>
  kit.back(`castle/${piece}`, x, lift);
const over = (
  support: Thing,
  piece: string,
  spot?: readonly [number, number],
  turn?: number,
): Thing => on(support, `castle/${piece}`, spot, turn);
const make = (
  [id, name, w, d]: readonly [string, string, number, number],
  suits: string,
  things: readonly Thing[],
  fragile: readonly Thing[] = [],
): Lot =>
  kit.make(
    [`castle/${id}`, name, w, d],
    suits.split(" ").map((one) => `castle/${one}`),
    ...([things, fragile] as const),
  );

/** (tables et bancs sont dessinés en long, du nord au sud) */
const ACROSS = 90;
/** Le milieu d'une étagère, devant son mur (m) */
const SHELF = 0.17;

function banquet(): Lot {
  const table = at("table-banquet", 2.5, 2, ACROSS);
  return island(
    make(
      ["banquet", "Table de banquet", 5, 4],
      "hall keep",
      [
        ...[table, at("banc", 2.5, 0.95, ACROSS), at("banc", 2.5, 3.05, 90)],
        ...[at("tabouret", 0.6, 2), over(table, "chandelle", [-0.85, 0.3])],
        // (elle attend que ça tombe)
        at("oie", 4.5, 3, 200),
      ],
      [
        ...glass("cruche", table, [1.2, 0.25]),
        ...glass("bouteille", table, [-1.2, -0.3], [0.7, -0.4]),
      ],
    ),
  );
}

function throne(): Lot {
  return make(["trone", "Trône", 5, 3], "hall", [
    ...[back("trone", 2.5), back("cierges", 1), back("cierges", 4)],
    ...[back("banniere", 1), back("banniere", 4)],
    ...[at("tabouret", 2.5, 1.5), at("oie", 3.9, 2, 230)],
  ]);
}

function bedroom(): Lot {
  const [bed, chest] = [kit.back("lit", 1.2), kit.back("commode", 3.1)];
  return make(
    ["chambre", "Lit royal", 5, 3],
    "chamber",
    [
      ...[bed, chest, back("portrait", 1.2, 0.1), back("banniere", 4.25)],
      ...[over(chest, "chandelle", [0.45, 0.05]), at("valises", 1.2, 2.6)],
      at("globe", 4.4, 2.3, 30),
    ],
    glass("vase", chest, [-0.4, 0.05]),
  );
}

/** Deux rangées de bancs, une allée de deux mètres, et la Sainte Cuisse au bout */
function chapel(): Lot {
  const altar = at("autel-cuisse", 3.5, 0.95, ACROSS);
  const pew = (x: number, z: number) => at("banc-chapelle", x, z, ACROSS);
  return make(
    ["chapelle", "Autel et bancs", 7, 6],
    "chapel",
    [
      ...[altar, back("rosace", 3.5), back("cierges", 1.4)],
      ...[back("cierges", 5.6), at("benitier", 0.6, 1.6)],
      ...[2.9, 4.1, 5.3].flatMap((z) => [pew(1.4, z), pew(5.6, z)]),
      ...[over(altar, "chandelle", [-0.85, 0.1])],
    ],
    glass("vase", altar, [0.8, 0.1]),
  );
}

function kitchen(): Lot {
  const [shelf, table] = [
    ...([back("etagere-murale", 3), at("table-cuisine", 2.6, 2.6)] as const),
  ] as [Thing, Thing];
  return make(
    ["cuisine", "Cuisine royale", 6, 4],
    "kitchen",
    [
      ...[back("buffet", 1.2), table, shelf, back("casseroles", 4.9)],
      ...[back("baratte", 4.4), back("tonneau", 5.4), at("legumes", 3, 0.45)],
      ...[at("tabouret", 1.1, 2.6), over(table, "meule", [-0.75, 0.05])],
      at("seau", 4.3, 2.4),
    ],
    [
      ...glass("cruche", shelf, [-0.5, SHELF], [0.5, SHELF]),
      ...glass("vase", shelf, [0, SHELF]),
      ...glass("bouteille", table, [0.85, -0.3]),
    ],
  );
}

function cell(): Lot {
  const bed = kit.back("chalit", 1.3);
  return make(
    ["cachot", "Cachot", 3, 2],
    "jail",
    [
      // (il attend toujours son procès)
      ...[bed, over(bed, "squelette", [-0.35, 0.1])],
      ...[back("chaines-murales", 2.38), at("seau", 2.6, 0.45)],
      at("boulet-prisonnier", 1.6, 1.45, 340),
    ],
    glass("cruche", bed, [0.75, -0.1]),
  );
}

/** L'instrument de torture le plus redouté de Froidecuisse */
function tickles(): Lot {
  return make(["chatouilles", "Chatouilles", 5, 3], "jail", [
    ...[at("table-chatouilles", 2, 1.5), at("plumeaux", 0.45, 0.65)],
    ...[back("cage", 4.2), back("chaines-murales", 2.9)],
    ...[at("tabouret", 3.6, 2.1), at("plumeaux", 4.4, 2.4, 60)],
  ]);
}

function mage(): Lot {
  const desk = at("table-mage", 2.3, 1.6);
  return make(
    ["mage", "Établi du mage", 5, 3],
    "mage",
    [
      ...[back("bibliotheque", 1.05), desk, back("etagere-murale", 2.8)],
      ...[at("chaudron", 4.2, 1.9), back("parchemins", 2.2)],
      ...[over(desk, "alambic", [-0.15, 0.2]), over(desk, "crane", [0.45, 0])],
      ...[at("tabouret", 2.3, 0.85), back("balai", 4.6)],
    ],
    glass(
      "bouteille",
      ...([back("etagere-murale", 2.8), [-0.5, SHELF], [0, SHELF]] as const),
      [0.45, SHELF],
    ),
  );
}

function books(): Lot {
  const desk = at("table-mage", 2.6, 2.1);
  return make(["rayonnages", "Rayonnages", 5, 3], "library mage chamber", [
    ...[back("bibliotheque", 1.05), back("bibliotheque", 2.8), desk],
    ...[back("echelle", 3.95), at("globe", 4.4, 0.6, 40)],
    ...[over(desk, "livres", [-0.35, 0.1], 20), at("tabouret", 1.6, 2.1)],
    ...[over(desk, "chandelle", [0.45, -0.2]), at("parchemins", 3.6, 2.2)],
  ]);
}

function armory(): Lot {
  return make(["armurerie", "Râtelier d’armes", 5, 3], "armory keep", [
    ...[back("ratelier-lances", 1), back("ecu", 2.7)],
    ...[back("armure-calecon", 4.4), at("tonneau-lances", 3.6, 0.6)],
    ...[at("caisse", 1, 2.1), at("boulets", 2.7, 0.7), at("selle", 2, 2.4, 60)],
  ]);
}

function cellar(): Lot {
  const [cask, other] = [back("tonneau", 3.5), back("tonneau", 4.3)];
  return make(
    ["cellier", "Cellier", 5, 3],
    "cellar kitchen keep",
    [
      ...[back("foudre", 0.9), back("foudre", 2.2), cask, other],
      ...[over(cask, "tonneau"), at("seau", 0.9, 1.45), at("sac", 4.5, 1.3)],
      at("legumes", 3.5, 1.3, 80),
    ],
    glass("cruche", other, [0, 0]),
  );
}

function stall(): Lot {
  return make(["stalle", "Stalle", 5, 3], "stable", [
    ...[at("cheval", 1, 1), back("fagot", 3), at("fumier", 4.1, 2.15)],
    ...[at("seau", 1.8, 2.3), back("corde-murale", 1.8)],
    ...[at("selle", 2.4, 1.6, 30), back("pelle", 4.4)],
  ]);
}

/** Le marché de la cour : un étal, et la fontaine à la cuisse d'or */
function market(): Lot {
  const stand = at("etal", 2.5, 1.1);
  return outside(
    make(
      ["marche", "Étal et fontaine", 5, 7],
      "court",
      [
        ...[stand, at("fontaine", 2.5, 5.2), at("legumes", 0.6, 0.6, 80)],
        ...[at("tonneau", 4.5, 0.9), at("oie", 4.4, 3.1, 220)],
        at("oie", 0.6, 3.3, 20),
      ],
      [
        ...glass("pasteque", stand, [0.5, 0], [0.85, 0.1]),
        ...glass("cruche", stand, [-0.1, 0]),
      ],
    ),
  );
}

/** On y charge une vache : les boulets coûtent plus cher */
function siege(): Lot {
  return outside(
    make(["siege", "Machine de siège", 6, 4], "court rampart", [
      ...[at("catapulte", 1.7, 2), at("vache-blason", 4.6, 1.2, 30)],
      ...[
        at("boulets", 3.9, 3),
        at("boulets", 5.2, 2.9),
        at("corde", 3.4, 0.6),
      ],
    ]),
  );
}

function lookout(): Lot {
  const cask = at("tonneau", 3.4, 0.7);
  return outside(
    make(
      ["guet", "Poste de guet", 4, 3],
      "rampart",
      [
        ...[at("longue-vue", 0.9, 0.7), at("epouvantail", 2.2, 0.6), cask],
        ...[at("chaudron-siege", 0.8, 2.3), at("boulets", 3.3, 2.4)],
        ...[over(cask, "chandelle", [-0.12, 0.05]), at("tabouret", 2.2, 1.5)],
      ],
      glass("bouteille", cask, [0.15, 0.05]),
    ),
  );
}

export const CASTLE_LOTS: readonly Lot[] = [
  ...[banquet(), throne(), bedroom(), books(), mage(), chapel()],
  ...[kitchen(), cellar(), armory(), cell(), tickles()],
  ...[stall(), market(), siege(), lookout()],
];
