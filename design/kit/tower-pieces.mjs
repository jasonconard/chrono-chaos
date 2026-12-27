/** Les objets de design/decors/tower.glb repris dans le kit de la tour, sans leur préfixe */
export const DECORS = [
  // Bureaux
  ...["accueil", "bureau-poste", "bureau-patron", "cloison", "classeurs"],
  ...["bibliotheque", "chaise-reunion", "chaise-course", "table-reunion"],
  ...["table-basse", "canape-hall", "photocopieuse", "retroprojecteur"],
  ...["machine-a-ecrire", "ramettes", "cartons", "poubelle-bureau"],
  ...["serveurs", "pupitre", "globe-bar", "aquarium", "maquette-tour"],
  ...["telescope", "buste-dore", "tapis", "putting", "parapluies"],
  // Cafétéria, sanitaires, vestiaire
  ...["fontaine-eau", "distributeur", "frigo", "plan-cuisine", "micro-ondes"],
  ...["table-cafeteria", "bar-cocktails", "casiers", "banc-vestiaire"],
  ...["lavabos", "urinoirs", "wc", "velo-appartement", "cireuse"],
  ...["seau-serpillere", "panneau-mouille"],
  // À poser sur un meuble
  ...["gobelets", "pizza", "agrafeuse-gelee", "cactus", "canard-bain"],
  ...["peluche", "radio-chantier", "fontaine-chocolat", "sapin-mini"],
  // La fête
  ...["enceinte", "cadeaux", "buffet-noel", "trone-noel", "renne-carton"],
  ...["ballon"],
  // Aux murs, au plafond
  ...["affiche", "pointeuse", "extincteur", "trophee-truite", "couronne"],
  ...["ecran-karaoke", "porte-coffre", "bache", "enseigne-service"],
  ...["plafonnier", "projecteur-chantier", "guirlande", "boule-facettes"],
  // Chantier, rue et terrasse
  ...["betonniere", "echafaudage", "etabli", "gravats", "plaques-platre"],
  ...["pots-peinture", "poutrelles", "sacs-ciment", "toilettes-chantier"],
  ...["touret", "brouette", "bidons", "caisse-bois", "cone", "crochet"],
  ...["fontaine", "jardiniere", "pigeon"],
];
/** Faits par design/kit/tower.py, fragiles.py et pancartes.py */
export const OWN = [
  ...["neon", "ordinateur", "ordinateur-panne", "telephone"],
  ...["pancarte", "plaque"],
  // Ce qui se casse (src/app/craft/breakables.ts)
  ...["ecran", "mug", "plante", "lampe-bureau", "carafe", "cadre"],
];
/** Tout le kit de la tour, comme src/app/craft/pieces-tower.ts */
export const PIECES = [...DECORS, ...OWN];
