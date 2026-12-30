import { CASTLE_PIECES } from "./pieces-castle";
import { ALLEY_PIECES } from "./pieces-alley";
import { KARAOKE_PIECES } from "./pieces-karaoke";
import { PLANET_PIECES } from "./pieces-planet";
import { VILLA_PIECES } from "./pieces-manor";
import { TOWER_PIECES } from "./pieces-tower";

/**
 * Les objets de décor que contient le kit western. La même liste que
 * design/kit/pieces.mjs, qui sert à le fabriquer : tools/craft-check.mjs les compare.
 */
export const TOWN_PIECES: readonly string[] = [
  // Solides
  ...["comptoir", "piano", "table-tonneau", "table-jeu", "tonneau", "commode"],
  ...["armoire", "lit", "canape", "roue-fortune", "coffre", "bureau-sherif"],
  ...["abreuvoir", "charrette-foin", "cactus", "puits", "fagot", "enclume"],
  ...["latrines", "poteau-directions", "diligence", "cheval", "grille-guichet"],
  ...["harmonium", "autel", "banc-eglise", "pupitre", "fauteuil-barbier"],
  ...[
    "toilette",
    "porte-coffre",
    "ane",
    "niche",
    "etal-primeurs",
    "chateau-eau",
  ],
  ...["croix-pierre", "tombe", "meuble-bar"],
  // Contre un mur, au plafond ou posés sur autre chose
  ...["lustre-roue", "lanterne", "bougie", "valises", "crachoir", "cible"],
  ...["porte-chapeaux", "echelle", "chat", "toile-araignee", "selle", "corde"],
  ...["seau", "balai", "outils", "ecriteau", "crane-boeuf", "touffe-seche"],
  ...["sac", "pot", "banjo", "ratelier", "crane", "pierre", "fourche"],
  ...["chalit", "soufflet", "charbon", "registre-hotel", "sonnette"],
  ...["cafetiere", "bocal-dents", "lingots", "pieces-or", "punaise"],
  ...["miroir-barbier", "enseigne-barbier", "enseigne-dent", "tronc"],
  ...["corde-murale", "fers-a-cheval", "collier", "poule", "oiseau-noir"],
  ...["fleurs-tombe", "linge-long", "panneau-gare", "crottin"],
  // À écrire soi-même (placards.ts)
  ...["pancarte", "plaque"],
  // Ce qui se casse (breakables.ts)
  ...["bouteille", "cruche", "vase", "lampe", "pasteque"],
];

/** Les objets de tous les univers dont le kit est prêt */
export const PIECES: readonly string[] = [
  ...TOWN_PIECES,
  ...TOWER_PIECES,
  ...CASTLE_PIECES,
  ...VILLA_PIECES,
  ...ALLEY_PIECES,
  ...KARAOKE_PIECES,
  ...PLANET_PIECES,
];
