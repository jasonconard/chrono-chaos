/** Les objets de design/decors/town.glb repris dans le kit western */
export const PIECES = [
  // Solides
  ...["comptoir", "piano", "table-tonneau", "table-jeu", "tonneau", "commode"],
  ...["armoire", "lit", "canape", "roue-fortune", "coffre", "bureau-sherif"],
  ...["abreuvoir", "charrette-foin", "cactus", "puits", "fagot", "enclume"],
  ...["latrines", "poteau-directions", "diligence", "cheval", "grille-guichet"],
  ...["harmonium", "autel", "banc-eglise", "pupitre", "fauteuil-barbier"],
  ...["toilette", "porte-coffre", "ane", "niche", "etal-primeurs", "chateau-eau"],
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
  // À écrire soi-même (design/kit/pancartes.py)
  ...["pancarte", "plaque"],
  // Ce qui se casse (src/app/craft/breakables.ts)
  ...["bouteille", "cruche", "vase", "lampe", "pasteque"],
];
