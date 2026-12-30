import type { Dice } from "./dice";

/** De quoi nommer une carte : un début d'après sa forme, et une fin au hasard */
const TOWN = {
  starts: {
    duel: ["Face-à-face à", "Règlement à", "Midi à", "Duel à", "Querelle à"],
    arena: ["La place de", "Le rond de", "Bagarre à", "Foire à", "L’arène de"],
    street: ["La rue de", "Grand-rue de", "Samedi à", "Tumulte à", "Halte à"],
    building: ["L’hôtel de", "La bâtisse de", "Le relais de", "Le gîte de"],
    valley: ["Le val de", "La combe de", "Les hauts de", "Détour par"],
  },
  /** Des lieux sans article : « de » et « à » leur vont à tous */
  places: [
    ...["Vieille-Mule", "Dent-Creuse", "Bout-du-Rail", "Clou-Rouillé"],
    ...["Trois-Cactus", "Sec-Ruisseau", "Pic-Vautour", "Deux-Bosses"],
    ...["Bas-de-Laine", "Mille-Mouches", "Fond-Perdu", "Belle-Poussière"],
    ...["Botte-Percée", "Grand-Soif", "Six-Coups", "Triste-Mine"],
    ...["Casse-Selle", "Poêle-à-Frire", "Crotale", "Basse-Cour"],
    ...["Quatre-Vents", "Sabot-Fendu", "Gros-Sel", "Mauvaise-Pioche"],
  ],
};
const OFFICES: typeof TOWN = {
  starts: {
    duel: ["Face-à-face à", "Réunion à", "Lundi à", "Duel à", "Arbitrage à"],
    arena: ["Le parvis de", "La dalle de", "Pause à", "Bagarre à"],
    street: ["L’avenue de", "La rue de", "Bouchon à", "Tumulte à"],
    building: ["La tour de", "Le siège de", "Les bureaux de", "La banque de"],
    valley: ["Le chantier de", "Le parc de", "Les hauts de", "Détour par"],
  },
  places: [
    ...["Pause-Café", "Lundi-Matin", "Faux-Plafond", "Néon-Triste"],
    ...["Badge-Perdu", "Gobelet-Plein", "Heure-Sup", "Note-de-Frais"],
    ...["Moquette-Grise", "Cravate-Bleue", "Dernier-Étage", "Grand-Patron"],
    ...["Bout-de-Couloir", "Fax-en-Panne", "Mur-Provisoire", "Bas-de-Page"],
    ...["Dossier-Urgent", "Petit-Budget", "Double-Vitrage", "Mille-Agrafes"],
  ],
};

const CASTLE: typeof TOWN = {
  starts: {
    duel: ["Duel à", "Tournoi à", "Siège à", "Querelle à", "Joute à"],
    arena: ["La cour de", "Le marché de", "Assaut à", "Banquet à"],
    street: ["Le bourg de", "La ruelle de", "Foire à", "Tumulte à"],
    building: ["Le donjon de", "Le palais de", "L’abbaye de", "Le fort de"],
    valley: ["Le val de", "Les tours de", "Les hauts de", "Détour par"],
  },
  places: [
    ...["Froidecuisse", "Oie-Fâchée", "Basse-Fosse", "Pont-Gelé"],
    ...["Vieille-Soupe", "Cuisse-d’Or", "Haut-Créneau", "Heaume-Fendu"],
    ...["Triste-Sire", "Vache-Volante", "Pied-Gelé", "Trois-Tours"],
    ...["Sang-Tiède", "Herse-Coincée", "Preux-Fatigué", "Mauvais-Mage"],
    ...["Écu-Percé", "Cotte-Rouillée", "Six-Reines", "Dragon-Perdu"],
    ...["Barbe-Givrée", "Mille-Marches", "Bas-Donjon", "Gros-Boulet"],
  ],
};
const VILLA: typeof TOWN = {
  starts: {
    duel: ["Minuit à", "Duel à", "Querelle à", "Héritage à", "Face-à-face à"],
    arena: ["Le bassin de", "La cour de", "Minuit à", "Panique à"],
    street: ["L’allée de", "Halte à", "Le hameau de", "Tumulte à"],
    building: ["La villa de", "Le manoir de", "La pension de", "Une nuit à"],
    valley: ["Le parc de", "Le val de", "Les bois de", "Détour par"],
  },
  places: [
    ...["Tante-Zélie", "Plafond-Bas", "Treize-Heures", "Canapé-Vert"],
    ...["Belle-Agonie", "Lune-Rousse", "Porte-qui-Grince", "Yéti-Perdu"],
    ...["Vieux-Rideau", "Canard-Hardi", "Cave-Humide", "Drap-Volant"],
    ...["Mauvais-Rêve", "Noir-Potage", "Médor", "Clair-Obscur"],
    ...["Fuite-d’Eau", "Trois-Orages", "Lustre-Penché", "Dent-de-Lait"],
    ...["Feu-Grand-Père", "Six-Cercueils", "Tapis-Mité", "Froid-Fauteuil"],
  ],
};
const RUELLE: typeof TOWN = {
  starts: {
    duel: ["Règlement à", "Minuit à", "Duel à", "Querelle à", "Rendez-vous à"],
    arena: ["La place de", "Le square de", "Bagarre à", "Rafle à"],
    street: ["La rue de", "La ruelle de", "Halte à", "Tumulte à"],
    building: ["L’hôtel de", "La banque de", "Le garage de", "Une nuit à"],
    valley: ["Les toits de", "Le faubourg de", "Le quai de", "Détour par"],
  },
  places: [
    ...["Bourbon-Tiède", "Faux-Billets", "Vinaigre-Fort", "Chat-Trempé"],
    ...["Trois-Sourds", "Petites-Coupures", "Coffre-Ouvert", "Lait-Caillé"],
    ...["Chapeau-Mou", "Témoin-Muet", "Belle-Averse", "Double-Fond"],
    ...["Brique-Froide", "Néon-Rose", "Pneu-Crevé", "Faux-Alibi"],
    ...["Cave-à-Jazz", "Bouche-Cousue", "Dernier-Tram", "Six-Gouttières"],
    ...["Main-Leste", "Pigeon-Dodu", "Taupe-Bavarde", "Mauvais-Compte"],
  ],
};
/** On y enterre des châteaux de sable, et Roger manque à l'appel */
const PLANETE = {
  starts: {
    duel: ["Duel à", "Assaut à", "Querelle à", "Fausse alerte à", "Voisins à"],
    arena: ["Le cratère de", "La plage de", "Panique à", "Mêlée à"],
    street: ["La tranchée de", "Le front de", "La piste de", "Halte à"],
    building: ["Le bunker de", "Le fortin de", "La base de", "Une nuit à"],
    valley: ["Les dunes de", "Le canyon de", "Le désert de", "Détour par"],
    /** Quand on y pèse six fois moins lourd : cela se dit */
    low: ["Apesanteur à", "Gravité faible à", "Poids plume à"],
  },
  places: [
    ...["Dune-Douze", "Bunker-Perdu", "Sable-Tiède", "Botte-Pleine"],
    ...["Mer-en-Retard", "Cap-Sec", "Dune-K", "Trois-Lunes"],
    ...["Voisin-Tombé", "Casque-Percé", "Ration-Froide", "Parasol-Géant"],
    ...["Cocon-Vide", "Radio-Muette", "Gourde-Vide", "Boussole-Folle"],
    ...["Crâne-Creux", "Plein-Soleil", "Faux-Signal", "Roger-Perdu"],
    ...["Marée-Basse", "Sieste-Martiale", "Château-de-Sable", "Six-Soleils"],
    ...["Pelle-Tordue", "Quatre-Grains", "Moteur-Froid", "Grand-Coup-de-Vent"],
  ],
};
/** Des enseignes, des fausses notes, et le dernier métro toujours raté */
const TOKYO: typeof TOWN = {
  starts: {
    duel: ["Duel à", "Minuit à", "Querelle à", "Rappel à", "Face-à-face à"],
    arena: ["Le carrefour de", "La place de", "Panique à", "Mêlée à"],
    street: ["L’avenue de", "La ruelle de", "Halte à", "Tumulte à"],
    building: ["L’hôtel de", "La galerie de", "Une nuit à", "Les étages de"],
    valley: ["Les toits de", "Le faubourg de", "Le parc de", "Détour par"],
  },
  places: [
    ...["Fausse-Note", "Néon-Mouillé", "Dernier-Métro", "Bol-Percé"],
    ...["Micro-Coupé", "Peluche-Coincée", "Vingt-Cinq-Heures", "Taxi-Vide"],
    ...["Pieuvre-Tiède", "Thon-Muet", "Parapluie-Perdu", "Six-Tabourets"],
    ...["Bouillon-Fort", "Cent-Lanternes", "Chat-Vexé", "Refrain-Faux"],
    ...["Capsule-Quinze", "Tapis-Roulant", "Bain-Brûlant", "Rideau-Baissé"],
    ...["Trois-Baguettes", "Canette-Tiède", "Petit-Matin", "Grand-Soupir"],
  ],
};
const NAMES = {
  ...{ town: TOWN, tower: OFFICES, castle: CASTLE, manor: VILLA },
  ...{ alley: RUELLE, planet: PLANETE, karaoke: TOKYO },
} as const;

export function nameOf(
  dice: Dice,
  shape: keyof typeof TOWN.starts | "low",
  longest: number,
  world: keyof typeof NAMES = "town",
): string {
  const { starts, places } = NAMES[world];
  const names = (shape === "low" ? PLANETE.starts.low : starts[shape])
    .flatMap((start) => places.map((place) => `${start} ${place}`))
    .filter((name) => name.length <= longest);
  return dice.pick(names);
}
