/** Les objets de design/decors/castle.glb repris dans le kit du château, sans leur préfixe */
export const DECORS = [
  // Grande salle, chapelle
  ...["trone", "table-banquet", "banc", "tabouret", "buffet"],
  ...["armure-calecon", "tonneau-lances", "autel-cuisse", "banc-chapelle"],
  ...["benitier", "cierges"],
  // Cuisine, tour du mage
  ...["table-cuisine", "baratte", "legumes", "meule", "cuisse", "table-mage"],
  ...["chaudron", "bibliotheque", "globe", "longue-vue", "parchemins"],
  ...["alambic", "livres", "crane"],
  // Cachots et cellier
  ...["table-chatouilles", "cage", "squelette", "boulet-prisonnier"],
  ...["plumeaux", "ecuelle", "foudre", "tonneau", "caisse", "sac", "seau"],
  ...["valises", "selle", "balai", "echelle"],
  // Aux murs, au plafond
  ...["ecu", "trophee-poule", "ratelier-lances", "fantome", "etagere-murale"],
  ...["casseroles", "corde-murale", "chaines-murales", "passage-mure"],
  ...["torche", "chaine-pendue", "jambon-pendu", "corde-cloche", "crocodile"],
  // La cour et les remparts
  ...["catapulte", "vache-blason", "boulets", "chaudron-siege", "epouvantail"],
  ...["charrue-echelle", "treuil", "etal", "fontaine", "pilori", "cheval"],
  ...["oie", "bonhomme", "fagot", "fumier", "corde", "pelle", "flaque"],
];
/** Faits par design/kit/castle.py, et pancartes.py */
export const OWN = [
  ...["tenture", "banniere", "portrait", "rosace", "lustre", "chandelle"],
  ...["pancarte", "plaque"],
];
/** Tout le kit du château, comme src/app/craft/pieces-castle.ts */
export const PIECES = [...DECORS, ...OWN];
