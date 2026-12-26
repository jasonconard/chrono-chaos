import type { Thing } from "./blueprint";
import * as kit from "./lot-parts";
import { type Lot, glass, island, outside } from "./lot-parts";

/** Tout ce qui suit est du kit de la villa, sauf ce qui se casse */
const at = (piece: string, x: number, z: number, turn = 0): Thing =>
  kit.at(`manor/${piece}`, x, z, turn);
const back = (piece: string, x: number, lift = 0): Thing =>
  kit.back(`manor/${piece}`, x, lift);
const make = (
  [id, name, w, d]: readonly [string, string, number, number],
  suits: string,
  things: readonly Thing[],
  fragile: readonly Thing[] = [],
): Lot =>
  kit.make(
    [`manor/${id}`, name, w, d],
    suits.split(" ").map((one) => `manor/${one}`),
    ...([things, fragile] as const),
  );

function fireside(): Lot {
  return make(["cheminee", "Coin du feu", 6, 5], "salon hall library", [
    ...[back("cheminee", 3), at("peau-bete", 3, 3.1)],
    ...[at("fauteuil", 1.2, 2.7, 135), at("fauteuil", 4.8, 2.7, 225)],
    ...[back("horloge-parquet", 5.4), at("buste", 0.6, 0.6)],
    at("pantoufles", 4.1, 2.1, 200),
  ]);
}

function gramophone(): Lot {
  const crate = at("caisses-vin", 4.2, 3.9, 90);
  return make(
    ["gramophone", "Coin gramophone", 5, 5],
    "salon",
    [
      ...[at("tapis-rond", 2.5, 2.6), back("canape", 1.8), crate],
      ...[back("portrait", 1.8), at("gramophone", 4.1, 0.75)],
      ...[at("rocking-chair", 1, 3.2, 130), at("journaux", 2.6, 3.2, 20)],
    ],
    glass("bouteille", crate, [-0.2, 0.2], [0.1, 0.35]),
  );
}

/** Un piano, une harpe, et six places pour écouter */
function music(): Lot {
  return island(
    make(["musique", "Salon de musique", 6, 6], "salon hall", [
      ...[at("piano", 2.2, 1.2), at("tabouret-piano", 2.2, 2.5)],
      ...[at("harpe", 4.8, 1.3, 340), at("chaises-concert", 1.8, 4.6, 180)],
      at("chaises-concert", 4.2, 4.6, 180),
    ]),
  );
}

function reading(): Lot {
  const table = at("table-lecture", 2.5, 2);
  return island(
    make(
      ["lecture", "Table de lecture", 5, 4],
      "library",
      [
        ...[table, at("fauteuil", 0.8, 2, 90), at("fauteuil", 4.2, 2, 270)],
        ...[at("globe", 0.8, 0.6), at("lutrin", 4.2, 0.6)],
        ...[at("livres-tas", 2.4, 3.3, 20), at("livres-tas", 0.9, 3.4, 200)],
      ],
      glass("vase", table, [-0.6, 0.4]),
    ),
  );
}

function bedroom(): Lot {
  return make(["baldaquin", "Lit à baldaquin", 6, 4], "bedroom", [
    ...[back("lit-baldaquin", 1.4), at("malle", 1.4, 3.1)],
    ...[back("coiffeuse", 4), back("papillons", 5.3), at("pantoufles", 3, 1.6)],
    at("paravent", 4.7, 2.9),
  ]);
}

/** Les enfants sont partis il y a longtemps ; leurs jouets, non */
function nursery(): Lot {
  return make(["enfants", "Chambre d’enfant", 5, 4], "bedroom attic", [
    ...[back("lit-enfant", 1), back("papillons", 2.6), at("mobile", 2.4, 2)],
    ...[at("maison-poupee", 4, 0.7), at("cheval-bascule", 3.6, 2.5, 150)],
    ...[at("trou-souris", 2, 0.18), at("livres-tas", 2.2, 2.8, 30)],
  ]);
}

function telly(): Lot {
  return make(["television", "Coin télé 1960", 5, 5], "sixties salon", [
    ...[at("tapis-rond", 2.5, 2.5), back("television", 2.5)],
    ...[back("pendule", 2.5), back("radiateur", 0.95), back("coucou", 4.2)],
    ...[at("canape", 2.5, 3.8, 180), at("fauteuil", 0.8, 2.6, 135)],
    at("plante-geante", 4.3, 0.85, 40),
  ]);
}

function kitchen(): Lot {
  return make(["cuisine", "Cuisine avocat", 6, 5], "kitchen", [
    ...[back("fourneau", 1.3), back("evier", 3.6), back("frigo", 5.4)],
    ...[at("ilot", 2.9, 3, 90), back("etagere-murale", 3.6, 0.1)],
    ...[at("panier-suspendu", 2.2, 3), at("seau", 5.5, 1.6)],
  ]);
}

/** Le trône blanc, et un canard qui monte la garde */
function bath(): Lot {
  return make(["bains", "Salle de bains", 6, 3], "bath", [
    ...[at("baignoire", 1.2, 0.7), back("douche", 3), back("toilettes", 4.2)],
    ...[back("radiateur", 5.2), at("canard", 1.2, 2.2, 30)],
    ...[at("journaux", 4.3, 1.5, 15), back("miroir", 1.2)],
  ]);
}

function bench(): Lot {
  return make(["paillasse", "Paillasse de labo", 6, 4], "lab", [
    ...[at("paillasse", 2.9, 2.6), back("ordinateur", 1.7)],
    ...[back("classeur", 4.4), at("seau", 5.6, 2.2)],
  ]);
}

/** « Opération en cours, depuis 1953 » */
function surgery(): Lot {
  return make(["operation", "Bloc opératoire", 5, 4], "lab", [
    ...[at("table-operation", 2.5, 2.2), at("scialytique", 2.5, 2.2)],
    ...[back("chauffe-eau", 0.6), back("classeur", 2.5), at("seau", 3.9, 2.8)],
    at("fauteuil-roulant", 4.3, 0.9, 200),
  ]);
}

function crypt(): Lot {
  return make(["sarcophage", "Sarcophage", 5, 5], "crypt", [
    ...[at("sarcophage", 2.5, 2.7), back("niche-crypte", 1.65)],
    ...[back("niche-crypte", 3.35), back("chandelle-murale", 2.5)],
    // (dans les coins : on fait le tour du défunt)
    ...[at("statue", 0.5, 0.6), at("statue", 4.5, 0.6)],
    at("lutrin", 2.5, 4.71, 180),
  ]);
}

/** Le vin de tante Zélie, et de quoi l'emporter */
function mine(): Lot {
  const crate = at("caisses-vin", 0.9, 0.9);
  return make(
    ["distillerie", "Distillerie", 5, 3],
    "mine crypt attic",
    [
      ...[at("alambic", 3, 0.7), crate, at("wagonnet", 3.7, 2.2)],
      ...[at("champignons", 1.9, 0.5), at("champignons", 4.6, 1.3, 90)],
      at("seau", 1.9, 1.6),
    ],
    glass("bouteille", crate, [-0.4, -0.3], [-0.35, 0.1], [-0.15, -0.1]),
  );
}

function greenhouse(): Lot {
  return island(
    make(["botanique", "Table du botaniste", 5, 4], "glasshouse", [
      ...[at("table-botanique", 2.5, 2), at("plante-carnivore", 4.4, 0.7, 330)],
      ...[at("plante-geante", 0.8, 0.8), at("grand-pot", 0.6, 3.4)],
      ...[at("grand-pot", 4.4, 3.4, 50), at("champignons", 1.4, 3.3)],
      at("seau", 2.6, 0.6),
    ]),
  );
}

/** Edgar avait bien dit qu'il était malade */
function graves(): Lot {
  return outside(
    make(["tombes", "Tombes", 6, 5], "garden", [
      ...[at("tombe", 1, 0.8), at("tombe", 2.7, 0.8), at("tombe", 1, 3.2)],
      ...[at("terre-tombe", 2.7, 2.1), at("arbre-mort", 4.5, 3.2, 25)],
      ...[at("champignons", 1.5, 1.3), at("champignons", 5.3, 2.4, 80)],
      ...[at("touffe-herbe", 0.4, 1.6), at("touffe-herbe", 3.4, 4.5, 60)],
      at("gargouille", 4.7, 0.6),
    ]),
  );
}

/** Elle est en panne depuis que le chauffeur est en vacances */
function car(): Lot {
  return outside(
    make(["berline", "Berline en panne", 6, 6], "yard", [
      ...[at("voiture", 1.6, 2.9), at("haie", 4.6, 0.6)],
      ...[at("niche", 4.3, 2.8), at("caisses-vin", 4.9, 5.2)],
      ...[at("feuilles-mortes", 3.4, 4.6), at("feuilles-mortes", 5.4, 3.6, 70)],
      at("seau", 3.6, 5.2),
    ]),
  );
}

export const VILLA_LOTS: readonly Lot[] = [
  ...[fireside(), gramophone(), music(), reading(), bedroom(), nursery()],
  ...[telly(), kitchen(), bath()],
  ...[bench(), surgery(), crypt(), mine()],
  ...[greenhouse(), graves(), car()],
];
