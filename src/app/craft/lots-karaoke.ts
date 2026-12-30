import type { Thing } from "./blueprint";
import * as kit from "./lot-parts";
import { type Lot, glass, island, outside } from "./lot-parts";

/** Tout ce qui suit est du kit de Karaoké-chō, sauf ce qui se casse */
const at = (piece: string, x: number, z: number, turn = 0): Thing =>
  kit.at(`karaoke/${piece}`, x, z, turn);
const back = (piece: string, x: number, lift = 0): Thing =>
  kit.back(`karaoke/${piece}`, x, lift);
const make = (
  [id, name, w, d]: readonly [string, string, number, number],
  suits: string,
  things: readonly Thing[],
  fragile: readonly Thing[] = [],
): Lot =>
  kit.make(
    [`karaoke/${id}`, name, w, d],
    suits.split(" ").map((one) => `karaoke/${one}`),
    ...([things, fragile] as const),
  );
const stools = (z: number, ...all: readonly number[]) =>
  all.map((x) => at("tabouret", x, z));
/** Debout sur les planches de la scène (m) */
const onStage = (piece: string, x: number, z: number, turn = 0): Thing => ({
  ...at(piece, x, z, turn),
  y: 0.4,
});

/** « On ne les attrape pas » : au moins, c'est écrit dessus */
function claws(): Lot {
  return make(["grappins", "Grappins et lots", 8, 4], "arcade", [
    ...[back("pinces", 1.7), back("neon-pince", 1.7, 0.2)],
    ...[back("gacha", 4.4), at("lots", 7.2, 1.7)],
    ...[at("tabouret", 1.2, 2.2), at("tabouret", 6, 1.7)],
  ]);
}

function cabinets(): Lot {
  return island(
    make(["bornes", "Bornes de jeu", 6, 4], "arcade", [
      ...[at("bornes", 1.6, 2), at("bornes", 4.4, 2)],
      ...stools(1.2, 0.5, 2.7),
      ...stools(2.8, 3.3, 5.5),
    ]),
  );
}

function drum(): Lot {
  return make(["tambour", "Tambour et bonbons", 4, 3], "arcade", [
    ...[back("tambour", 0.9), back("gacha", 2.8), back("affiche-fete", 0.9, 1)],
  ]);
}

/** Les flèches vont plus vite que les pieds */
function dancing(): Lot {
  return make(["danse", "Tapis et écran", 6, 5], "dance arcade", [
    ...[back("ecran-danse", 3), at("danse", 3, 2.9)],
    ...[back("enceinte", 0.8), back("enceinte", 5.2)],
  ]);
}

function decks(): Lot {
  return make(["platines", "Platines et son", 6, 3], "dance karaoke", [
    ...[at("platines", 3, 1.7), back("enceinte", 0.9), back("enceinte", 5.1)],
    back("neon-chant", 3, 0.2),
  ]);
}

/** Le bouillon mijote depuis l'ouverture, et personne n'a noté la date */
function ramen(): Lot {
  return make(["ramen", "Comptoir à ramen", 6, 4], "ramen", [
    ...[at("comptoir-ramen", 3, 2.4), back("cuisine", 3)],
    ...[back("carte-ramen", 3), ...stools(3.2, 1.2, 2.4, 3.6, 4.8)],
  ]);
}

function barrels(): Lot {
  const [left, right] = [
    at("table-ronde", 1.5, 1.5),
    at("table-ronde", 4.5, 1.5),
  ];
  return island(
    make(
      ["tonneaux", "Tables fûts", 6, 3],
      "ramen bar",
      [left, right, ...stools(1.5, 0.6, 2.4, 3.6, 5.4)],
      [
        ...glass("bouteille", left, [-0.3, 0.2]),
        ...glass("bouteille", right, [0.3, -0.2], [0.1, 0.3]),
      ],
    ),
  );
}

/** Le tapis tourne, et la même crevette repasse depuis lundi */
function sushi(): Lot {
  return make(["sushis", "Tapis roulant", 5, 4], "sushi", [
    ...[at("comptoir-sushi", 2.5, 1.7), back("carte-sushis", 2.5)],
    ...[...stools(2.7, 1.3, 2.1, 2.9, 3.7), at("plante", 0.75, 0.75)],
  ]);
}

/** Six places, et la septième est dans la rue */
function bar(): Lot {
  const counter = at("comptoir-bar", 3, 1.95);
  return make(
    ["bar", "Bar de six places", 6, 4],
    "bar",
    [
      ...[counter, back("etagere-bar", 3)],
      ...stools(2.75, 0.95, 1.77, 2.59, 3.41, 4.23, 5.05),
    ],
    glass("bouteille", counter, [-1.9, 0], [-1.2, 0.1], [0.6, 0], [1.7, 0.1]),
  );
}

function aisles(): Lot {
  return island(
    make(["rayons", "Deux gondoles", 5, 4], "konbini", [
      ...[at("rayon", 1.1, 2), at("rayon", 3.9, 2)],
    ]),
  );
}

/** Ouvert vingt-cinq heures sur vingt-quatre */
function fridges(): Lot {
  return make(["frigos", "Frigos et caisse", 8, 4], "konbini", [
    ...[back("frigos", 1.6), back("bento", 4.1), back("revues", 6.3)],
    ...[at("caisse", 4.1, 2.8, 180), back("neon-promo", 4.1, 0.2)],
  ]);
}

/** Le chat du voisin note les fausses notes */
function booth(): Lot {
  const table = at("table-karaoke", 2.5, 2.4);
  return make(
    ["karaoke", "Salon de karaoké", 5, 4],
    "karaoke",
    [
      ...[table, back("tele", 2.5), back("tarifs", 4.1)],
      ...[at("canape", 0.7, 2.4, 90), at("canape", 4.3, 2.4, 270)],
    ],
    glass("bouteille", table, [-0.45, 0.4]),
  );
}

function stage(): Lot {
  return make(["scene", "Scène et paroles", 7, 5], "karaoke dance", [
    ...[back("scene", 3.5), back("paroles", 3.5, 0.6)],
    ...[onStage("micro", 3.5, 2.4), onStage("enceinte", 1, 0.7)],
    ...[onStage("enceinte", 6, 0.7), at("tabouret", 5.4, 3.9)],
  ]);
}

/** Pas plus de deux ronflements par nuit */
function capsules(): Lot {
  return make(["capsules", "Rang de capsules", 7, 4], "capsule", [
    ...[1.3, 3.5, 5.7].map((x) => back("capsules", x)),
    at("banc", 3.5, 3.3),
  ]);
}

function desk(): Lot {
  return make(["accueil", "Accueil d’hôtel", 6, 5], "capsule baths", [
    ...[at("accueil", 2.6, 2), back("consignes", 1.1), back("horloge", 2.6)],
    ...[back("consignes", 4.1), back("affiche-capsules", 5.35)],
    at("fauteuils", 4.4, 3.8, 180),
  ]);
}

/** L'eau est à la bonne température, pour un œuf */
function baths(): Lot {
  return make(["bains", "Bain et douches", 7, 5], "baths", [
    ...[at("bassin", 2, 2), back("fuji", 2), back("douches", 5.4)],
    ...[at("banc", 5.4, 3.4), at("baquet", 3.9, 3.9)],
    at("baquet", 1.2, 3.8),
  ]);
}

function lockers(): Lot {
  return make(["vestiaire", "Coin des vasques", 5, 3], "baths capsule", [
    ...[back("lavabos", 1.4), back("consignes", 3.6), at("banc", 2.4, 2.2)],
  ]);
}

function tea(): Lot {
  return make(["tatamis", "Table chauffante", 5, 5], "tatami sushi", [
    ...[at("table-basse", 2.5, 2.7), at("coussins", 2.5, 4)],
    ...[at("coussins", 2.5, 1.3, 180), back("paravent", 1.5)],
    at("plante", 4.1, 0.75),
  ]);
}

function futons(): Lot {
  return make(["futons", "Deux futons", 5, 4], "tatami", [
    ...[back("futon", 1), back("futon", 2.4), at("paravent", 3.5, 1.5, 90)],
    ...[at("coussins", 1.7, 3), at("plante", 4.3, 0.75)],
  ]);
}

function stock(): Lot {
  return make(["reserve", "Réserve pleine", 6, 4], "backroom", [
    ...[back("etagere", 1.2), back("etagere", 3.2), at("cartons", 5.1, 0.95)],
    ...[at("casiers", 1.2, 2.8), at("cartons", 3.4, 2.9, 90)],
  ]);
}

function pots(): Lot {
  return make(["marmites", "Coin des marmites", 6, 3], "backroom ramen", [
    ...[back("cuisine", 2.2), back("poubelles", 5), at("casiers", 5, 2.1)],
  ]);
}

/** De l'eau froide, du café froid, et un bouton qui ne fait rien */
function machines(): Lot {
  return outside(
    make(["distributeurs", "Distributeurs", 5, 3], "street lane", [
      ...[back("distributeurs", 1.4), back("poubelles", 3.6)],
      ...[at("cones", 4.6, 1.5), at("flaque", 2.2, 1.9)],
    ]),
  );
}

function stall(): Lot {
  return outside(
    make(["echoppe", "Échoppe de nuit", 5, 4], "lane street", [
      ...[at("echoppe", 1.8, 1.3), at("chevalet", 3.6, 1.8, 20)],
      ...[...stools(2.7, 1.2, 2.4), at("pots", 4, 0.6), at("cones", 4.4, 3)],
    ]),
  );
}

/** Il est libre, mais il ne sait pas de quoi */
function taxi(): Lot {
  return outside(
    make(["taxi", "Taxi arrêté", 6, 3], "street", [
      ...[at("taxi", 2.8, 1.4), at("cones", 5.6, 0.7), at("cones", 5.6, 2.1)],
      at("plaque-egout", 4, 2.6),
    ]),
  );
}

function plants(): Lot {
  return outside(
    make(["plantes", "Plantes et chat", 5, 3], "lane", [
      ...[back("bambou", 1.3), at("bac", 3.7, 0.7), at("pots", 1.2, 1.4)],
      ...[at("chat", 2.6, 1.8, 20), at("flaque", 3.6, 2.2)],
    ]),
  );
}

function coolers(): Lot {
  return outside(
    make(["clims", "Climatiseurs", 6, 5], "roof", [
      ...[at("clim", 1.4, 1), at("clim", 1.4, 3), at("citerne", 4.5, 1.5)],
      ...[at("cheminee", 4.6, 3.9), at("antenne", 3, 4.3)],
    ]),
  );
}

function billboard(): Lot {
  return outside(
    make(["pub", "Pub sur le toit", 6, 4], "roof", [
      ...[at("panneau-toit", 2.6, 0.7), at("banc", 2.2, 2.1)],
      ...[at("clim", 4.6, 3.1), at("plante", 0.7, 3), at("antenne", 5.3, 0.6)],
    ]),
  );
}

export const KARAOKE_LOTS: readonly Lot[] = [
  ...[claws(), cabinets(), drum(), dancing(), decks(), ramen(), barrels()],
  ...[sushi(), bar(), aisles(), fridges(), booth(), stage(), capsules()],
  ...[desk(), baths(), lockers(), tea(), futons(), stock(), pots()],
  ...[machines(), stall(), taxi(), plants(), coolers(), billboard()],
];
