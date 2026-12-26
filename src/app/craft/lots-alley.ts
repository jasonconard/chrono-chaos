import type { Thing } from "./blueprint";
import * as kit from "./lot-parts";
import { type Lot, glass, island, outside } from "./lot-parts";

/** Tout ce qui suit est du kit de Bourbon Alley, sauf ce qui se casse */
const at = (piece: string, x: number, z: number, turn = 0): Thing =>
  kit.at(`alley/${piece}`, x, z, turn);
const back = (piece: string, x: number, lift = 0): Thing =>
  kit.back(`alley/${piece}`, x, lift);
const on = (
  support: Thing,
  piece: string,
  spot: readonly [number, number] = [0, 0],
  turn = 0,
): Thing => kit.on(support, `alley/${piece}`, spot, turn);
const make = (
  [id, name, w, d]: readonly [string, string, number, number],
  suits: string,
  things: readonly Thing[],
  fragile: readonly Thing[] = [],
): Lot =>
  kit.make(
    [`alley/${id}`, name, w, d],
    suits.split(" ").map((one) => `alley/${one}`),
    ...([things, fragile] as const),
  );
/** Debout sur les planches de la scène (m) */
const PLANKS = 0.45;
const onStage = (piece: string, x: number, z: number, turn = 0): Thing => ({
  ...at(piece, x, z, turn),
  y: PLANKS,
});

/** Les Trois Sourds jouent à trois, et le micro est débranché par égard pour les voisins */
function jazz(): Lot {
  return make(["jazz", "Coin jazz", 7, 4], "speakeasy", [
    ...[back("scene", 3.5), onStage("batterie", 3.6, 0.95)],
    ...[onStage("contrebasse", 1.4, 1.2), onStage("micro", 3.4, 2.6)],
    onStage("coin-trompette", 5.5, 1.5, 330),
  ]);
}

function bar(): Lot {
  const counter = at("comptoir-bar", 3.2, 2.4);
  return make(
    ["comptoir", "Comptoir de bar", 7, 4],
    "speakeasy",
    [
      ...[back("mur-bouteilles", 3.2), counter, back("flechettes", 6.33)],
      ...[1.1, 2.4, 3.8, 5.2].map((x) => at("tabouret-bar", x, 3.2)),
    ],
    [
      ...glass("bouteille", counter, [-2.1, 0], [-1.8, 0.1], [0.5, 0]),
      ...glass("bouteille", counter, [0.8, 0.1], [2.2, 0]),
    ],
  );
}

/** Une nappe, deux tabourets, et l'addition */
function supper(): Lot {
  const table = at("table-nappe", 1.75, 1.5);
  return island(
    make(
      ["souper", "Souper pour deux", 4, 3],
      "speakeasy hotel",
      [
        ...[
          table,
          at("tabouret-bar", 0.65, 1.5),
          at("tabouret-bar", 2.85, 1.5),
        ],
        at("billets-perdus", 2, 1.5),
      ],
      glass("bouteille", table, [-0.25, 0.2], [0.3, -0.25]),
    ),
  );
}

function bandits(): Lot {
  return make(["machines", "Machines à sous", 5, 3], "speakeasy hotel", [
    ...[1, 2.5, 4].map((x) => back("machine-sous", x)),
    ...[1, 4].map((x) => at("tabouret-bar", x, 1.2)),
    ...[at("billets-perdus", 2.5, 1.32), at("billets-perdus", 3.5, 1.55, 100)],
  ]);
}

/** « Votre argent est en lieu sûr » : le client attend, le guichet aussi */
function counter(): Lot {
  return make(["guichets", "Guichet et file", 7, 5], "bank", [
    ...[at("bureau-employe", 2, 1.6, 180), at("bureau-employe", 5, 1.6, 180)],
    ...[back("classeurs", 2), back("casiers", 5), back("horloge-parquet", 3.5)],
    ...[at("file-attente", 2, 3.4), at("file-attente", 5, 3.4)],
    at("buste-fondateur", 3.5, 2.6),
  ]);
}

function vault(): Lot {
  return make(["coffre", "Coffre et lingots", 5, 4], "bank", [
    ...[0.8, 2.5, 4.2].map((x) => back("etagere-lingots", x)),
    ...[at("chariot-lingots", 2.4, 2.4), at("billets-perdus", 3.5, 2.25, 40)],
    at("billets-perdus", 1.26, 2, 200),
  ]);
}

function bedroom(): Lot {
  const chest = back("commode", 3.4);
  return make(
    ["hotel", "Chambre d’hôtel", 6, 4],
    "hotel flat",
    [
      ...[back("lit", 1.3), chest, back("armoire", 5.2)],
      ...[at("tapis", 1.3, 3), at("bagages", 3.6, 2.3, 340)],
      ...[at("fauteuil", 5.2, 2.7, 300), back("fil-chaussettes", 1.3)],
    ],
    glass("lampe", chest, [0.3, 0]),
  );
}

/** L'eau chaude est une rumeur */
function bath(): Lot {
  return make(["bains", "Bain et toilette", 5, 3], "hotel flat", [
    ...[at("baignoire", 1.3, 0.75), back("table-toilette", 3)],
    ...[back("lessive", 4.2), at("tapis", 1.3, 1.9)],
    back("porte-manteau", 3),
  ]);
}

/** Il cherche qui a volé la chaise du client */
function detective(): Lot {
  const desk = at("bureau-enquete", 2.4, 2, 180);
  return make(["detective", "Détective privé", 5, 4], "office", [
    ...[desk, back("classeurs", 1.3), back("casiers", 3)],
    ...[back("porte-manteau", 4.4), at("globe", 4.3, 2)],
    ...[at("fauteuil", 2.4, 3.2, 180), at("livres", 0.6, 1.3, 20)],
  ]);
}

function kitchen(): Lot {
  const table = at("table-bois", 2.6, 2.4);
  return make(
    ["fourneaux", "Cuisine du palier", 6, 4],
    "kitchen flat",
    [
      ...[back("cuisiniere", 1), back("garde-manger", 5.2), table],
      ...[back("batterie-cuisine", 3.1), at("caisse-poisson", 4.7, 2.4)],
      at("gamelles", 0.8, 2, 40),
    ],
    [
      ...glass("cruche", table, [-0.6, 0.1]),
      ...glass("vase", table, [0.5, -0.1]),
    ],
  );
}

/** « Blanchiment toutes devises » : les billets sèchent avec les chemises */
function laundry(): Lot {
  return make(["buanderie", "Buanderie", 6, 4], "laundry", [
    ...[at("cuve-lessive", 1.4, 1), back("lessive", 2.8), back("lessive", 3.8)],
    ...[at("panier-linge", 2.2, 2.7), at("tringle-chemises", 4.2, 2.3)],
    ...[at("billets-perdus", 4.1, 2.3, 60), back("compteurs", 5.3)],
  ]);
}

function garage(): Lot {
  const barrels = at("fut-petrole", 0.8, 2.6);
  return make(["atelier", "Atelier de garage", 6, 4], "garage", [
    ...[back("etabli", 2.3), at("pneus", 5, 0.85), barrels],
    ...[at("banquette-auto", 4.6, 2.9, 270), back("velo", 5)],
    at("flaque", 2.6, 2.6, 20),
  ]);
}

/** Impasse, sauf pour les chats */
function dumpster(): Lot {
  return outside(
    make(["benne", "Coin de la benne", 6, 4], "lane street", [
      ...[
        back("benne", 1.7),
        at("poubelles", 3.6, 0.9),
        at("chat", 1.7, 1.6, 20),
      ],
      ...[at("caisses", 5, 2.4, 90), at("caisse-poisson", 1.2, 2.5, 25)],
      ...[at("gamelles", 2.4, 2.1), at("rat", 3.3, 2.8, 250)],
      ...[
        at("flaque", 2.2, 3.08),
        at("herbes", 4.6, 0.5),
        at("pigeon", 5, 0.5, 30),
      ],
    ]),
  );
}

function still(): Lot {
  const crate = at("table-bois", 4.4, 2.9);
  return make(
    ["alambic", "Alambic en cave", 6, 4],
    "cellar store",
    [
      ...[at("alambic", 1.2, 1), back("futs-couches", 3.2), crate],
      ...[at("tonneaux", 5.1, 1.2), at("tapis", 2.2, 2.8, 90)],
      on(crate, "plan-casse", [0.45, 0]),
    ],
    glass("bouteille", crate, [-0.4, 0.1], [-0.7, -0.2], [-0.15, 0.3]),
  );
}

/** « Muet, mais qui n'en pense pas moins » */
function cinema(): Lot {
  return make(["cinema", "Scène de cinéma", 7, 6], "cinema", [
    ...[back("scene", 3.5), onStage("micro", 4.3, 2.4)],
    ...[onStage("piano", 1.7, 1.1), onStage("globe", 5.6, 0.9)],
    ...[1.7, 5.3].map((x) => at("banquette-auto", x, 5, 180)),
  ]);
}

/** Vue sur les mitrons, tomates comprises */
function roof(): Lot {
  return outside(
    make(["transats", "Toit et transats", 6, 5], "roof", [
      ...[
        at("potager", 3.7, 0.6),
        at("transat", 0.8, 3.1),
        at("transat", 3.1, 3.1),
      ],
      ...[at("parasol", 1.9, 3.1), at("caisse-assise", 1.95, 4.1)],
      ...[at("table-echecs", 5.1, 2.3), at("caisse-assise", 5.1, 3.2)],
      ...[at("pigeon", 1, 1, 200), at("antenne", 5.25, 4.4)],
    ]),
  );
}

export const ALLEY_LOTS: readonly Lot[] = [
  ...[jazz(), bar(), supper(), bandits(), counter(), vault()],
  ...[bedroom(), bath(), detective(), kitchen(), laundry(), garage()],
  ...[still(), cinema(), dumpster(), roof()],
];
