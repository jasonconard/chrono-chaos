/** Les objets de design/decors/manor.glb repris dans le kit de la villa, sans leur préfixe */
export const DECORS = [
  ...["cheminee", "fauteuil", "canape", "meridienne", "rocking-chair"],
  ...["console", "buste", "statue", "armure", "porte-manteau", "radiateur"],
  ...["piano", "tabouret-piano", "harpe", "chaises-concert", "gramophone"],
  ...["television", "bete-empaillee", "bureau", "secretaire", "table-lecture"],
  ...["planetaire", "telescope", "lutrin", "globe", "coffre-fort"],
  ...["horloge-parquet", "grande-horloge", "sablier-geant", "lit-baldaquin"],
  ...["lit", "lit-cercueil", "lit-rond", "lit-enfant", "armoire", "coiffeuse"],
  ...["paravent", "malle", "fauteuil-roulant", "cheval-bascule", "maison-poupee"],
  ...["vaisselier", "evier", "ilot", "fourneau", "frigo", "chauffe-eau"],
  ...["baignoire", "douche", "toilettes", "canard", "caisses-vin"],
  ...["alambic", "cuves", "machine", "ordinateur", "paillasse", "classeur"],
  ...["table-operation", "cage-hamster", "sarcophage", "wagonnet"],
  ...["table-botanique", "grand-pot", "plante-geante", "plante-carnivore"],
  ...["tapis", "tapis-rond", "peau-bete", "livres-tas", "journaux"],
  ...["pantoufles", "seau", "portrait", "cadre", "papillons", "miroir"],
  ...["pendule", "coucou", "trophee", "etagere-murale", "ratelier"],
  ...["rideaux", "niche-crypte", "trou-souris", "mobile", "panier-suspendu"],
  ...["ventilateur", "applique", "chandelle-murale", "lustre", ],
  ...["suspension", "neon", "lampe-cave", "scialytique", "lampadaire"],
  ...["fontaine", "haie", "tombe", "terre-tombe", "arbre-mort", "gargouille"],
  ...["puits", "niche", "voiture", "grille-portail", "champignons"],
  ...["touffe-herbe", "feuilles-mortes"],
];
/** Faits par design/kit/pancartes.py */
export const OWN = ["pancarte", "plaque"];
/** Tout le kit de la villa, comme src/app/craft/pieces-manor.ts */
export const PIECES = [...DECORS, ...OWN];
