/** Les objets de design/decors/alley.glb repris dans le kit de Bourbon Alley, sans leur préfixe (« chat » et « pigeon » sont faits de plusieurs) */
export const DECORS = [
  ...["comptoir-bar", "mur-bouteilles", "tabouret-bar"],
  ...["table-nappe", "scene", "batterie", "contrebasse", "piano"],
  ...["micro", "coin-trompette", "machine-sous", "futs-couches"],
  ...["alambic", "bureau-directeur", "bureau-employe"],
  ...["bureau-enquete", "casiers", "classeurs", "etagere-lingots"],
  ...["chariot-lingots", "banc-marbre", "file-attente"],
  ...["buste-fondateur", "globe", "lit", "armoire", "commode"],
  ...["table-toilette", "canape", "fauteuil", "buffet-tsf"],
  ...["horloge-parquet", "bagages", "baignoire", "table-bois"],
  ...["cuisiniere", "garde-manger", "cercueil", "cuve-lessive"],
  ...["lessive", "panier-linge", "etabli", "bureau-garage"],
  ...["banquette-auto", "pneus", "fut-petrole", "gramophone"],
  ...["livres", "plan-casse", "dynamite", "tapis", "billets-perdus"],
  ...["porte-coffre", "porte-manteau", "flechettes"],
  ...["batterie-cuisine", "fil-chaussettes", "enseigne-pneu"],
  ...["boites-lettres", "compteurs", "tuyaux", "velo", "soupirail"],
  ...["jardiniere", "store", "enseigne-hotel", "tringle-chemises"],
  ...["ventilateur", "applique", "suspension", "lustre", "reverbere"],
  ...["berline", "camion", "taxi", "coupe", "livraison", "cabine", "kiosque", "horloge"],
  ...["pompe-essence", "bouche-incendie", "benne", "poubelles"],
  ...["bidons", "caisses", "tonneaux", "caisse-poisson"],
  ...["flaque", "plaque-egout", "grille-aeration"],
  ...["gamelles", "herbes", "chat", "pigeon", "rat", "chateau-eau"],
  ...["panneau-toit", "pigeonnier", "verriere", "lanterneau"],
  ...["mitrons", "tourelle", "aeration", "antenne", "girouette-chat"],
  ...["potager", "bal-chats", "table-echecs", "transat", "parasol"],
  ...["lit-camp", "caisse-assise"],
];
/** Faits par design/kit/pancartes.py */
export const OWN = ["pancarte", "plaque"];
/** Tout le kit de Bourbon Alley, comme src/app/craft/pieces-alley.ts */
export const PIECES = [...DECORS, ...OWN];
