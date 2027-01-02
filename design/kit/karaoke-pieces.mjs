/** Les objets de design/decors/karaoke.glb repris dans le kit de Karaoké-chō, sans leur préfixe (« chat » est fait de plusieurs) */
export const DECORS = [
  ...["pinces", "bornes", "danse", "ecran-danse", "tambour", "lots"],
  ...["comptoir-ramen", "cuisine", "table-ronde", "tabouret"],
  ...["comptoir-bar", "etagere-bar", "frigos", "rayon", "caisse"],
  ...["accueil", "mangas", "consignes", "table-karaoke", "fauteuils"],
  ...["coussin", "scene", "baquet", "bac", "cartons", "casiers"],
  ...["buvette", "echoppe", "kiosque", "distributeurs", "taxi"],
  ...["mini", "sportive", "camionnette"],
  ...["benne", "cones", "panneau-toit", "antenne", "cheminee"],
  ...["citerne", "clim", "clim-mur", "auvent", "pilier", "chat"],
  ...["fourneau", "pieuvre", "plafonnier", "lanterne"],
];
/** Les enseignes, faites dans design/kit/tokyo.py : à plat sur une façade, ou en drapeau */
export const FLATS = [
  ...["enseigne-jeux", "enseigne-encore", "enseigne-ramen"],
  ...["enseigne-hotel", "enseigne-superette", "enseigne-tako"],
  ...["enseigne-cafe", "enseigne-fleurs", "enseigne-karaoke"],
  ...["enseigne-portique", "enseigne-ville", "enseigne-soir"],
  ...["ecran-eau", "ecran-chanson", "ecran-soldes", "ecran-metro"],
];
export const FLAGS = [
  ...["drapeau-jeux", "drapeau-chant", "drapeau-hotel"],
  ...["drapeau-peluches", "drapeau-sushi", "drapeau-pharmacie"],
  ...["drapeau-parapluies", "drapeau-bar", "drapeau-dentiste"],
  ...["drapeau-voyante", "drapeau-voyages", "drapeau-go"],
  ...["drapeau-bains", "drapeau-bouchons", "drapeau-lunettes"],
  ...["drapeau-clefs", "drapeau-brochettes", "drapeau-disques"],
  ...["drapeau-louer", "drapeau-dos", "drapeau-salle", "drapeau-nuit"],
];
/** Contre un mur, dedans : des néons, des affiches, des rideaux de tissu */
export const BOARDS = [
  ...["neon-bar", "neon-jeu", "neon-chant", "neon-pince"],
  ...["neon-promo", "neon-ouvert", "neon-complet", "neon-sortie"],
  ...["tarifs", "paroles", "paroles-rouges", "horloge", "fuji"],
  ...["affiche-rue", "affiche-chat", "affiche-fete", "affiche-silence"],
  ...["affiche-metro", "affiche-menu", "affiche-concours"],
  ...["affiche-non", "affiche-capsules", "carte-sushis"],
  ...["carte-ramen", "etages-jeux", "etages-bains", "etages-bars"],
  ...["etages-scene", "toilettes", "tag-sommeil", "tag-faim"],
  ...["rideau-ramen", "rideau-bains", "rideau-sushis", "volet"],
];
/** Les meubles qui n'étaient pas sur la carte officielle, ou trop grands pour l'éditeur */
export const OWN = [
  ...["comptoir-sushi", "capsules", "bassin", "douches", "banc"],
  ...["futon", "table-basse", "paravent", "coussins", "bonsai"],
  ...["gacha", "platines", "enceinte", "etagere", "lavabos"],
  ...["revues", "bento", "micro", "canape", "tele"],
  ...["parapluies", "plante", "poubelles", "poteau-rue", "pots"],
  ...["flaque", "plaque-egout", "bambou", "chevalet"],
  ...["neon-rose", "neon-bleu", "neon-vert", "boule", "lampe-papier"],
  ...["lampadaire", "lampion", "pancarte", "plaque"],
];

/** Tous ses objets, tels que le jeu les nomme après « karaoke/ » */
export const PIECES = [...DECORS, ...FLATS, ...FLAGS, ...BOARDS, ...OWN];
