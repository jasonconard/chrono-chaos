import { type Rows, against, hung, top } from "./object-rows";

/** Au ras du plafond ; plus bas, il pend à une chaîne (lamps.ts) */
const HIGH = 3.4;

/**
 * Les objets de la tour de bureaux, sans leur « tower/ ». Presque tous regardent le sud :
 * leur dos est au nord.
 */
export const TOWER_ROWS: Rows = {
  furniture: [
    // Bureaux
    ["bureau-poste", "Bureau équipé", "floor", against("n", { table: 0.75 })],
    ["bureau-patron", "Grand bureau", "floor", top(0.85)],
    ["cloison", "Cloison"],
    ["chaise-reunion", "Chaise", "floor", against("n")],
    ["chaise-course", "Chaise course"],
    ["table-reunion", "Table réunion", "floor", top(0.8)],
    ["accueil", "Accueil", "floor", top(1.1)],
    ["canape-hall", "Canapé cuir", "floor", against("n")],
    ["table-basse", "Table basse", "floor", top(0.42)],
    ["classeurs", "Classeurs", "floor", against("n", { table: 1.1 })],
    ["bibliotheque", "Bibliothèque", "floor", against("n")],
    ["photocopieuse", "Photocopieuse", "floor", against("n", { table: 1.1 })],
    ["serveurs", "Serveurs", "floor", against("n")],
    ["pupitre", "Console", "floor", against("n", { table: 1.1 })],
    ["ramettes", "Ramettes", "floor", top(0.59)],
    ["cartons", "Cartons", "floor", against("n")],
    ["poubelle-bureau", "Poubelle"],
    ["parapluies", "Parapluies", "floor", against("n")],
    ["aquarium", "Aquarium", "floor", against("n")],
    ["globe-bar", "Globe-bar"],
    ["buste-dore", "Buste doré"],
    ["maquette-tour", "Maquette"],
    ["telescope", "Télescope"],
    ["tapis", "Tapis rouge"],
    ["putting", "Mini-golf"],
    // Cafétéria, sanitaires, vestiaire
    ["fontaine-eau", "Fontaine à eau", "floor", against("n")],
    ["distributeur", "Distributeur", "floor", against("n")],
    ["frigo", "Frigo", "floor", against("n")],
    ["plan-cuisine", "Plan cuisine", "floor", against("n", { table: 0.95 })],
    ["table-cafeteria", "Table ronde", "floor", top(0.75)],
    ["bar-cocktails", "Bar cocktails", "floor", top(1.1)],
    ["casiers", "Casiers", "floor", against("n")],
    ["banc-vestiaire", "Banc vestiaire", "floor", against("n", { table: 0.5 })],
    ["wc", "Cuvette", "floor", against("n")],
    ["velo-appartement", "Vélo d’appart"],
    ["cireuse", "Cireuse"],
    ["seau-serpillere", "Serpillière", "floor", { up: 0.03 }],
    ["panneau-mouille", "Sol mouillé"],
    // La fête
    ["buffet-noel", "Buffet", "floor", against("n", { table: 0.9 })],
    ["enceinte", "Enceinte", "floor", against("n", { table: 1.1 })],
    ["cadeaux", "Cadeaux"],
    ["trone-noel", "Trône", "floor", against("n")],
    ["renne-carton", "Renne"],
    // (son origine est au milieu du ballon)
    ["ballon", "Ballon", "floor", { up: 1.2 }],
    // À poser sur un meuble
    ["machine-a-ecrire", "Dactylo", "top"],
    ["retroprojecteur", "Rétro-projo", "top"],
    ["micro-ondes", "Micro-ondes", "top"],
    ["cactus", "Petit cactus", "top"],
    ["gobelets", "Gobelets", "top"],
    ["pizza", "Pizzas", "top"],
    ["agrafeuse-gelee", "Agrafeuse", "top"],
    ["canard-bain", "Canard", "top"],
    ["peluche", "Pieuvre", "top"],
    ["radio-chantier", "Radio", "top"],
    ["fontaine-chocolat", "Fontaine choco", "top"],
    ["sapin-mini", "Mini-sapin", "top"],
  ],
  // (rien à casser pour l'instant : le jeu n'a que les objets du western)
  fragile: [],
  walls: [
    ["affiche", "Fresque", "wall", hung(1.9)],
    ["pointeuse", "Pointeuse", "wall", hung(1.3)],
    ["extincteur", "Extincteur", "wall", hung(0.9)],
    ["trophee-truite", "Truite", "wall", hung(1.8)],
    ["couronne", "Couronne", "wall", hung(2)],
    ["ecran-karaoke", "Karaoké", "wall", hung(0.9)],
    ["porte-coffre", "Porte blindée", "wall", hung(0)],
    ["lavabos", "Lavabos", "wall", hung(0)],
    ["urinoirs", "Urinoirs", "wall", hung(0)],
    ["bache", "Bâche", "wall", hung(0)],
    ["enseigne-service", "Panneau ventes", "ceiling", { up: HIGH }],
  ],
  lights: [
    ["neon", "Néon", "ceiling", { up: HIGH }],
    ["plafonnier", "Plafonnier", "ceiling", { up: HIGH - 0.08 }],
    ["projecteur-chantier", "Projecteur", "ceiling", { up: HIGH }],
    ["guirlande", "Guirlande", "ceiling", { up: HIGH - 0.06 }],
    ["boule-facettes", "Boule facettes", "ceiling", { up: HIGH - 0.44 }],
  ],
  outside: [
    // Chantier
    ["echafaudage", "Échafaudage", "floor", top(1.4)],
    ["betonniere", "Bétonnière"],
    ["etabli", "Établi", "floor", top(0.85)],
    ["brouette", "Brouette"],
    ["gravats", "Gravats"],
    ["plaques-platre", "Plaques plâtre", "floor", top(0.84)],
    ["sacs-ciment", "Sacs de ciment", "floor", top(0.84)],
    ["poutrelles", "Poutrelles"],
    ["touret", "Touret"],
    ["pots-peinture", "Peinture"],
    ["bidons", "Bidons", "floor", top(1)],
    ["caisse-bois", "Caisse", "floor", top(1.1)],
    ["cone", "Cône"],
    ["crochet", "Crochet", "ceiling", { up: HIGH }],
    ["toilettes-chantier", "Toilettes"],
    // Hall, rue et terrasse
    ["fontaine", "Fontaine"],
    ["jardiniere", "Jardinière", "floor", against("w")],
    ["pigeon", "Pigeon"],
  ],
};
