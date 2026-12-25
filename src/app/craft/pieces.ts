/**
 * Les objets de décor que contient le kit western. La même liste que
 * design/kit/pieces.mjs, qui sert à le fabriquer : tools/craft-check.mjs les compare.
 */
export const PIECES: readonly string[] = [
  // Solides
  ...["comptoir", "piano", "table-tonneau", "table-jeu", "tonneau", "commode"],
  ...["armoire", "lit", "canape", "roue-fortune", "coffre", "bureau-sherif"],
  ...["abreuvoir", "charrette-foin", "cactus", "puits", "fagot", "enclume"],
  ...["latrines", "poteau-directions", "diligence", "cheval", "grille-guichet"],
  // Contre un mur, au plafond ou posés sur autre chose
  ...["lustre-roue", "lanterne", "bougie", "valises", "crachoir", "cible"],
  ...["porte-chapeaux", "echelle", "chat", "toile-araignee", "selle", "corde"],
  ...["seau", "balai", "outils", "ecriteau", "crane-boeuf", "touffe-seche"],
  ...["sac", "pot", "banjo", "ratelier", "crane", "pierre", "fourche"],
];
