/** Les objets de design/decors/planet.glb repris dans le kit de la Planète K, sans leur préfixe (« sacs » n'en garde que deux mètres) */
export const DECORS = [
  ...["lits", "table", "tabouret", "armoires", "etagere"],
  ...["ratelier", "radio", "generateur", "velo-dynamo", "distributeur"],
  ...["citerne", "carte-sable", "chateaux", "caisse-munitions", "fut"],
  ...["bidon", "trou", "tapis", "console-alien", "console-brulee"],
  ...["siege-alien", "reacteur", "cocon", "caisse-alien", "oeuf"],
  ...["moteur", "ecran-alien", "glyphes", "hublot", "porte-blindee"],
  ...["cables", "filet", "ventilo", "hamac-alien", "linge"],
  ...["lampe-cage", "lampe-alien", "projecteur", "cristaux", "parasol"],
  ...["petit-parasol", "langues", "tuyaux", "touffe", "cairn"],
  ...["caillou", "crane", "cote", "vertebre", "eclats"],
  ...["dard", "debris-coque", "oeil-mort", "sacs", "herisson"],
  ...["barbeles", "ventilation", "mat", "panneau"],
];
/** Faits par design/kit/pancartes.py */
export const OWN = ["pancarte", "plaque"];
/** Tout le kit de la Planète K, comme src/app/craft/pieces-planet.ts */
export const PIECES = [...DECORS, ...OWN];
