import type { Thing } from "./blueprint";
import * as kit from "./lot-parts";
import { type Lot, glass, island, outside } from "./lot-parts";

/** Tout ce qui suit est du kit de la Planète K, sauf ce qui se casse */
const at = (piece: string, x: number, z: number, turn = 0): Thing =>
  kit.at(`planet/${piece}`, x, z, turn);
const back = (piece: string, x: number, lift = 0): Thing =>
  kit.back(`planet/${piece}`, x, lift);
const on = (
  support: Thing,
  piece: string,
  spot: readonly [number, number] = [0, 0],
  turn = 0,
): Thing => kit.on(support, `planet/${piece}`, spot, turn);
const make = (
  [id, name, w, d]: readonly [string, string, number, number],
  suits: string,
  things: readonly Thing[],
  fragile: readonly Thing[] = [],
): Lot =>
  kit.make(
    [`planet/${id}`, name, w, d],
    suits.split(" ").map((one) => `planet/${one}`),
    ...([things, fragile] as const),
  );

/** Lundi : sable. Mardi : sablé. Le distributeur rend la monnaie en grains. */
function canteen(): Lot {
  const [left, right] = [at("table", 2.3, 3.4), at("table", 5.6, 3.4)];
  return make(
    ["cantine", "Cantine au sable", 8, 5],
    "mess",
    [
      ...[back("distributeur", 0.95), back("etagere", 3.6)],
      ...[at("citerne", 6.7, 1.15), left, right],
      ...[1.1, 3.5, 4.4, 6.8].map((x) => at("tabouret", x, 3.4)),
    ],
    [
      ...glass("bouteille", left, [-0.6, 0.45], [0.55, -0.5]),
      ...glass("cruche", right, [-0.6, -0.45]),
    ],
  );
}

function bunks(): Lot {
  const crate = at("caisse-munitions", 5.7, 2.8);
  return make(
    ["dortoir", "Dortoir à étages", 7, 4],
    "dorm bunker",
    [
      ...[back("lits", 1.2), back("lits", 3.3), back("armoires", 5.6)],
      ...[at("tapis", 2.3, 2.3), at("tabouret", 4.3, 2.6), crate],
    ],
    glass("bouteille", crate, [-0.4, 0.1], [0.45, -0.2]),
  );
}

/** « Ce trou n'est pas une évasion » */
function escape(): Lot {
  return make(["evasion", "Évasion en cours", 5, 3], "dorm store", [
    ...[back("trou", 1), back("lits", 3.4), at("tapis", 1.6, 1.9)],
    ...[at("bidon", 1.9, 0.6, 20), at("caillou", 4.3, 2.3)],
    at("tabouret", 3.4, 1.9),
  ]);
}

/** Interdiction d'éternuer : le front est en sable */
function battle(): Lot {
  return make(["bataille", "Plan de bataille", 6, 5], "command bunker", [
    ...[at("carte-sable", 3, 3), back("armoires", 1.6), back("radio", 4.4)],
    ...[at("tabouret", 1.6, 3), at("tabouret", 4.4, 3)],
    ...[at("tabouret", 3, 4.2), at("ventilo", 3, 3)],
  ]);
}

function radio(): Lot {
  return make(["ecoute", "Poste d’écoute", 6, 3], "command bunker", [
    ...[back("radio", 1.4), at("tabouret", 1.4, 1.6)],
    ...[back("generateur", 4.3), at("cables", 2.8, 0.6)],
    ...[at("bidon", 2.7, 0.45, 80), at("bidon", 2.7, 1, 100)],
  ]);
}

function rations(): Lot {
  return make(["rations", "Réserve de rations", 6, 4], "store mess", [
    ...[back("etagere", 1.95), at("citerne", 4.78, 1.15)],
    ...[at("caisse-munitions", 1.3, 2.7), at("fut", 2.8, 2.5)],
    ...[at("fut", 3.6, 2.7), at("bidon", 2.4, 3.3, 30)],
  ]);
}

function crates(): Lot {
  const crate = at("caisse-munitions", 4.6, 0.9);
  return make(["caisses", "Caisses et fûts", 6, 4], "store bunker", [
    ...[back("ratelier", 1.9), crate, on(crate, "caisse-munitions")],
    ...[at("fut", 0.8, 2.4), at("fut", 1.65, 2.7)],
    ...[at("caisse-munitions", 4.2, 2.7, 90), at("bidon", 2.5, 2.5, 40)],
  ]);
}

/** Pédalez, ou restez dans le noir */
function dynamo(): Lot {
  return make(["dynamo", "Vélo et dynamo", 5, 4], "store bunker dorm", [
    ...[at("velo-dynamo", 2.4, 2.4), back("generateur", 1.8)],
    ...[at("fut", 4.2, 0.65), at("bidon", 4.4, 1.5, 20)],
    ...[at("bidon", 3.7, 1.3, 70), at("cables", 3.4, 0.6)],
  ]);
}

function eggs(): Lot {
  return make(["nid", "Nid d’œufs", 5, 4], "nest cave", [
    ...[at("cocon", 1, 0.95), at("cocon", 3.9, 1, 90)],
    ...[at("oeuf", 2.1, 1.1), at("oeuf", 2.7, 1.6, 90), at("oeuf", 1.8, 1.9)],
    ...[at("oeuf", 2.5, 2.4, 90), at("oeuf", 1.2, 2.5)],
    ...[at("petit-parasol", 3.7, 2.4), at("eclats", 0.6, 1.9, 40)],
  ]);
}

/** Il ronronne encore ; personne n'ose le débrancher */
function reactor(): Lot {
  return island(
    make(["reacteur", "Réacteur et cocons", 6, 6], "nest hull", [
      ...[at("reacteur", 3, 3), at("cocon", 0.9, 0.9)],
      ...[at("cocon", 5.1, 5.1, 180), at("caisse-alien", 5, 1.2)],
      ...[at("oeuf", 0.9, 4.2), at("oeuf", 1.4, 4.8, 90)],
      ...[at("oeuf", 0.8, 5.2), at("eclats", 4.6, 4, 100)],
    ]),
  );
}

/** Trois fesses par siège, et un écran qui n'a jamais donné l'heure */
function pilot(): Lot {
  return make(["pilote", "Poste du pilote", 8, 5], "bridge hull", [
    ...[back("console-alien", 3.6), back("ecran-alien", 3.6, 0.35)],
    ...[at("siege-alien", 2.3, 2.2), at("siege-alien", 4.9, 2.2)],
    ...[at("console-brulee", 7.2, 2.2), at("caisse-alien", 0.95, 3.8)],
    ...[back("glyphes", 0.95), back("hublot", 6.9)],
  ]);
}

/** Un hamac tient par ses deux cocons */
function hammocks(): Lot {
  return make(["hamac", "Hamac et cocons", 6, 4], "hull nest", [
    ...[at("cocon", 0.95, 1, 90), at("cocon", 3.55, 1, 90)],
    ...[at("hamac-alien", 2.25, 1), at("caisse-alien", 5.1, 1.25)],
    ...[at("oeuf", 1.6, 2.6), at("eclats", 4, 2.5, 30), back("glyphes", 5)],
  ]);
}

function crystals(): Lot {
  return make(["cristaux", "Coin des cristaux", 5, 4], "cave deck", [
    ...[at("cristaux", 1.1, 1.1), at("cristaux", 3.8, 1.05, 90)],
    ...[at("tuyaux", 2.4, 0.8), at("cairn", 4.4, 2.6)],
    ...[at("eclats", 1.9, 2.3), at("eclats", 3, 2, 130)],
    ...[at("petit-parasol", 0.7, 2.7), at("langues", 3.3, 2.9)],
  ]);
}

/** La mer arrive (retard : 1 000 ans) */
function beach(): Lot {
  return outside(
    make(["plage", "Plage et parasol", 7, 5], "desert", [
      // (plus petit que les vrais : il tient sous un plafond)
      ...[{ ...at("parasol", 2, 2.4), scale: 0.8 }, back("chateaux", 5.2)],
      ...[at("tapis", 1.9, 3.8), at("tapis", 4, 2.9, 90)],
      ...[at("bidon", 3, 1.6, 30), at("tabouret", 5.4, 2.1)],
      ...[at("panneau", 5.8, 4.2, 180), at("touffe", 0.5, 0.6)],
    ]),
  );
}

function wreck(): Lot {
  return outside(
    make(["epave", "Épave du vaisseau", 8, 6], "desert deck", [
      ...[at("debris-coque", 3, 2.1), at("moteur", 6.7, 3.9, 90)],
      ...[at("dard", 6.6, 1), at("eclats", 5.4, 4.8), at("eclats", 2, 4.2, 70)],
      ...[at("oeuf", 3.6, 4.4), at("caisse-alien", 1.3, 4.9, 90)],
      at("langues", 7.3, 1.8),
    ]),
  );
}

/** De quoi tenir jusqu'au retour de Roger */
function roadblock(): Lot {
  return outside(
    make(["barrage", "Barrage de sacs", 8, 4], "slab desert", [
      ...[at("sacs", 1.3, 1.1), at("sacs", 3.35, 1.1), at("herisson", 5.2, 1)],
      ...[at("herisson", 7, 1.2, 90), at("caisse-munitions", 1.4, 2.4)],
      ...[at("projecteur", 3.4, 1.9), at("fut", 4.3, 2.6)],
      at("bidon", 2.7, 2.6, 25),
    ]),
  );
}

export const PLANET_LOTS: readonly Lot[] = [
  ...[canteen(), bunks(), escape(), battle(), radio(), rations()],
  ...[crates(), dynamo(), eggs(), reactor(), pilot(), hammocks()],
  ...[crystals(), beach(), wreck(), roadblock()],
];
