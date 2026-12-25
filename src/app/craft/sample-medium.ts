import type { Blueprint, Hall, Sign, Thing } from "./blueprint";

/**
 * Carte d'essai moyenne : un relais de diligence à la tombée du jour. Un grand saloon et
 * sa galerie, des chambres et leur balcon, une cave dont la galerie de mine ressort au
 * milieu de l'écurie d'en face, et la rue avec ses bains et son bureau de concession.
 */
const RELAY: readonly Hall[] = [
  {
    ...{ x: 10, z: 13, w: 12, d: 9, tall: 2, dress: "saloon", front: "s" },
    walls: {
      s: [
        { at: 1, kind: "glass" },
        { at: 5, kind: "swing" },
        { at: 9, kind: "glass" },
      ],
      w: [
        { at: 2, kind: "window" },
        { at: 6, kind: "door" },
      ],
      e: [{ at: 1, kind: "arch" }],
    },
    upper: {
      s: [
        { at: 1, kind: "window" },
        { at: 5, kind: "window" },
        { at: 9, kind: "window" },
      ],
      w: [{ at: 4, kind: "window" }],
      e: [{ at: 6, kind: "window" }],
    },
  },
  {
    ...{ x: 10, z: 6, w: 12, d: 7, dress: "parlor" },
    walls: {
      s: [
        { at: 4, kind: "arch" },
        { at: 8, kind: "arch" },
      ],
      n: [
        { at: 2, kind: "window" },
        { at: 8, kind: "door" },
      ],
      w: [{ at: 2, kind: "window" }],
    },
  },
  {
    ...{ x: 10, z: 6, w: 12, d: 7, level: 1, dress: "saloon" },
    walls: {
      s: "rail",
      n: [
        { at: 2, kind: "window" },
        { at: 8, kind: "window" },
      ],
      w: [{ at: 2, kind: "window" }],
      e: [{ at: 4, kind: "arch" }],
    },
  },
  {
    ...{ x: 22, z: 6, w: 8, d: 8, dress: "kitchen" },
    walls: {
      w: [{ at: 2, kind: "door" }],
      s: [{ at: 1, kind: "door" }],
      e: [{ at: 6, kind: "door" }],
      n: [{ at: 1, kind: "window" }],
    },
  },
  {
    ...{ x: 22, z: 14, w: 8, d: 8, dress: "lobby", rim: "rail" },
    walls: {
      s: [
        { at: 1, kind: "glass" },
        { at: 4, kind: "door" },
      ],
      e: [{ at: 1, kind: "window" }],
    },
  },
  {
    ...{ x: 22, z: 10, w: 8, d: 3, level: 1, dress: "lobby" },
    walls: { e: "window" },
  },
  {
    ...{ x: 22, z: 6, w: 8, d: 4, level: 1, dress: "suite" },
    walls: {
      s: [{ at: 3, kind: "door" }],
      n: [
        { at: 1, kind: "window" },
        { at: 5, kind: "window" },
      ],
      e: "window",
    },
  },
  {
    ...{ x: 22, z: 13, w: 4, d: 5, level: 1, dress: "suite" },
    walls: { n: "door", s: "door", e: "wall" },
  },
  {
    ...{ x: 26, z: 13, w: 4, d: 5, level: 1, dress: "parlor" },
    walls: { n: "door", s: "door", e: "window" },
  },
  {
    ...{ x: 10, z: 22, w: 20, d: 3, dress: "porch" },
    ...{ rim: "rail", top: "terrace" },
    walls: {
      s: [
        { at: 0, kind: "rail", long: 4 },
        { at: 4, kind: "none", long: 4 },
        { at: 8, kind: "rail", long: 7 },
        { at: 15, kind: "none", long: 5 },
      ],
      ...{ w: "none", e: "none" },
    },
  },
  // La cave, son caveau, et la galerie qui passe sous la cour
  { x: 20, z: 3, w: 10, d: 11, level: -1, dress: "cellar" },
  {
    ...{ x: 14, z: 5, w: 6, d: 6, level: -1, dress: "cellar" },
    walls: { e: "arch" },
  },
  {
    ...{ x: 30, z: 12, w: 12, d: 2, level: -1, dress: "tunnel" },
    walls: { w: "arch" },
  },
];

const AROUND: readonly Hall[] = [
  {
    ...{ x: 34, z: 8, w: 10, d: 10, dress: "barn" },
    walls: {
      w: [{ at: 2, kind: "arch" }],
      s: "arch",
      n: [
        { at: 2, kind: "window" },
        { at: 6, kind: "door" },
      ],
      e: [
        { at: 1, kind: "window" },
        { at: 7, kind: "window" },
      ],
    },
  },
  {
    ...{ x: 2, z: 9, w: 6, d: 7, dress: "office", front: "s" },
    walls: { s: "door", n: "door", e: "window", w: "window" },
  },
  {
    ...{ x: 33, z: 28, w: 9, d: 6, dress: "house", front: "n" },
    walls: {
      n: [
        { at: 1, kind: "glass" },
        { at: 4, kind: "door" },
        { at: 7, kind: "window" },
      ],
      s: [{ at: 6, kind: "door" }],
      ...{ w: "window", e: "window" },
    },
  },
  {
    ...{ x: 3, z: 27, w: 6, d: 6, dress: "cabin" },
    walls: { e: "door", n: "window", s: "door", w: "window" },
  },
  {
    ...{ x: 34, z: 1, w: 10, d: 5, dress: "yard", top: "open" },
    walls: {
      s: [
        { at: 0, kind: "rail", long: 4 },
        { at: 4, kind: "none", long: 3 },
        { at: 7, kind: "rail", long: 3 },
      ],
      ...{ n: "rail", w: "rail", e: "rail" },
    },
  },
];

const INSIDE: readonly Thing[] = [
  // Le saloon
  { piece: "comptoir", x: 20.1, z: 19.3, turn: 90 },
  { piece: "meuble-bar", x: 21.65, z: 19.4, turn: 270 },
  ...[17.8, 18.1, 18.5, 19, 19.3, 19.9, 20.2, 20.6, 21].map((z, k) => ({
    ...{ piece: k % 4 === 2 ? "cruche" : "bouteille" },
    ...{ x: 21.65, z, y: 1.5 },
  })),
  { piece: "piano", x: 17, z: 13.75, turn: 90 },
  { piece: "table-jeu", x: 14, z: 16.3 },
  { piece: "table-jeu", x: 17.4, z: 17 },
  { piece: "table-tonneau", x: 13.2, z: 20.9 },
  { piece: "roue-fortune", x: 18.2, z: 21.8, y: 1.75, turn: 180 },
  { piece: "crane-boeuf", x: 16, z: 21.75, y: 5.1, turn: 180 },
  { piece: "crachoir", x: 18.9, z: 21.3 },
  { piece: "chat", x: 20.05, z: 17.6, y: 1.16, turn: 200 },
  { piece: "lustre-roue", x: 14.4, z: 17.4, y: 4.2, scale: 1.5 },
  { piece: "lustre-roue", x: 18.4, z: 18.6, y: 4.2, scale: 1.5 },
  // La salle de jeu, sous la galerie
  { piece: "table-jeu", x: 13.2, z: 9.6 },
  { piece: "table-jeu", x: 17.6, z: 9.4, turn: 90 },
  { piece: "canape", x: 15.6, z: 6.7 },
  { piece: "commode", x: 10.55, z: 11.4 },
  { piece: "ratelier", x: 10.2, z: 7.3, turn: 90 },
  { piece: "porte-chapeaux", x: 21.8, z: 11.8, y: 1.7, turn: 270 },
  { piece: "lustre-roue", x: 15.4, z: 9.5, y: 2.3 },
  { piece: "bougie", x: 10.6, z: 11.1, y: 1.15 },
  // La cuisine
  { piece: "comptoir", x: 25, z: 6.75 },
  { piece: "tonneau", x: 22.65, z: 12.9 },
  { piece: "tonneau", x: 22.65, z: 12.1, turn: 40 },
  { piece: "sac", x: 22.7, z: 7.7, turn: 30 },
  { piece: "seau", x: 27.3, z: 13.6 },
  { piece: "outils", x: 26.8, z: 13.8, y: 0.5, turn: 180 },
  { piece: "lanterne", x: 25, z: 10, y: 2.6 },
  // La réception
  { piece: "comptoir", x: 28.3, z: 18.9, turn: 90 },
  { piece: "grille-guichet", x: 28.3, z: 18.9, y: 1.04, turn: 90 },
  { piece: "canape", x: 22.7, z: 18.6, turn: 90 },
  { piece: "valises", x: 23, z: 20.7, turn: 80 },
  { piece: "porte-chapeaux", x: 27.4, z: 14.2, y: 1.7 },
  { piece: "lustre-roue", x: 25.4, z: 18, y: 2.3 },
  // La galerie et les chambres
  { piece: "table-jeu", x: 18.4, z: 8.7, level: 1 },
  { piece: "canape", x: 15, z: 6.7, level: 1 },
  { piece: "commode", x: 10.55, z: 10.6, level: 1 },
  { piece: "lanterne", x: 13, z: 9.5, y: 2.6, level: 1 },
  { piece: "lanterne", x: 19, z: 9.5, y: 2.6, level: 1 },
  { piece: "lanterne", x: 26, z: 11.5, y: 2.6, level: 1 },
  { piece: "lit", x: 23.4, z: 7.4, level: 1, turn: 180 },
  { piece: "commode", x: 26, z: 6.6, level: 1, turn: 270 },
  { piece: "armoire", x: 29.4, z: 9.2, level: 1, turn: 180 },
  { piece: "pot", x: 24.4, z: 6.6, level: 1 },
  { piece: "lanterne", x: 26, z: 8.2, y: 2.6, level: 1 },
  { piece: "lit", x: 22.85, z: 15.4, level: 1 },
  { piece: "armoire", x: 25.45, z: 15.5, level: 1, turn: 180 },
  { piece: "lanterne", x: 24, z: 15.5, y: 2.6, level: 1 },
  { piece: "lit", x: 29.15, z: 15.6, level: 1 },
  { piece: "valises", x: 26.6, z: 15.4, level: 1, turn: 90 },
  { piece: "banjo", x: 26.4, z: 16.7, level: 1, turn: 75 },
  { piece: "lanterne", x: 28, z: 15.5, y: 2.6, level: 1 },
  { piece: "table-tonneau", x: 23.2, z: 20, level: 1 },
  { piece: "tonneau", x: 10.8, z: 22.8, level: 1 },
  // La cave et la galerie de mine
  { piece: "tonneau", x: 20.7, z: 12.2, level: -1 },
  { piece: "tonneau", x: 20.7, z: 13.2, level: -1, turn: 40 },
  { piece: "tonneau", x: 21.6, z: 13.3, level: -1, turn: 80 },
  { piece: "tonneau", x: 21.1, z: 12.8, y: 0.96, level: -1 },
  { piece: "fagot", x: 25.4, z: 3.6, level: -1 },
  { piece: "tonneau", x: 22.3, z: 3.7, level: -1, turn: 25 },
  { piece: "tonneau", x: 23.2, z: 3.65, level: -1, turn: 70 },
  { piece: "tonneau", x: 22.7, z: 3.7, y: 0.96, level: -1 },
  { piece: "table-tonneau", x: 23.4, z: 8.6, level: -1 },
  { piece: "sac", x: 26.9, z: 3.8, level: -1, turn: 60 },
  { piece: "seau", x: 24.3, z: 13.3, level: -1 },
  { piece: "corde", x: 27.2, z: 13.4, level: -1, turn: 30 },
  { piece: "coffre", x: 25, z: 13.4, level: -1, turn: 180 },
  { piece: "crane", x: 23.6, z: 13.5, level: -1, turn: 150 },
  { piece: "echelle", x: 20.25, z: 4.4, level: -1, turn: 90 },
  { piece: "toile-araignee", x: 20.2, z: 3.2, y: 3.35, level: -1 },
  { piece: "lanterne", x: 24.2, z: 6, y: 2.5, level: -1, circuit: 2 },
  { piece: "lanterne", x: 24.2, z: 11, y: 2.5, level: -1, circuit: 2 },
  { piece: "table-tonneau", x: 16, z: 8.6, level: -1 },
  { piece: "tonneau", x: 14.7, z: 5.7, level: -1 },
  { piece: "tonneau", x: 15.6, z: 5.6, level: -1, turn: 60 },
  { piece: "tonneau", x: 14.7, z: 6.6, level: -1, turn: 20 },
  { piece: "bougie", x: 15.8, z: 8.7, y: 0.96, level: -1, circuit: 2 },
  { piece: "lanterne", x: 17.5, z: 7.6, y: 2.5, level: -1, circuit: 2 },
  { piece: "lanterne", x: 33.4, z: 13, y: 2.4, level: -1, circuit: 2 },
];

const OUTSIDE: readonly Thing[] = [
  // Sous le porche et le long du balcon
  { piece: "lanterne", x: 12, z: 23.6, y: 2.75, circuit: 1 },
  { piece: "lanterne", x: 16, z: 23.6, y: 2.75, circuit: 1 },
  { piece: "lanterne", x: 21, z: 23.6, y: 2.75, circuit: 1 },
  { piece: "lanterne", x: 27, z: 23.6, y: 2.75, circuit: 1 },
  { piece: "tonneau", x: 10.8, z: 22.7 },
  { piece: "tonneau", x: 11.6, z: 22.6, turn: 50 },
  { piece: "canape", x: 20.4, z: 22.7 },
  { piece: "valises", x: 25.2, z: 22.7, turn: 10 },
  { piece: "selle", x: 13.4, z: 24.4, y: 0.3, turn: 90 },
  // La rue
  { piece: "diligence", x: 21, z: 29.4 },
  { piece: "cheval", x: 24.4, z: 28.9, turn: 90 },
  { piece: "cheval", x: 24.4, z: 29.9, turn: 90 },
  { piece: "abreuvoir", x: 13, z: 26.3 },
  { piece: "cheval", x: 14.8, z: 27.2, turn: 200 },
  { piece: "poteau-directions", x: 30.6, z: 27.4 },
  { piece: "charrette-foin", x: 14.6, z: 33 },
  { piece: "ecriteau", x: 11.2, z: 29.8, turn: 40 },
  { piece: "cactus", x: 28, z: 34.4 },
  { piece: "cactus", x: 1.4, z: 24, turn: 90 },
  { piece: "touffe-seche", x: 18, z: 34.6 },
  { piece: "touffe-seche", x: 9.9, z: 34.2, turn: 50 },
  { piece: "touffe-seche", x: 44.4, z: 25.5, turn: 100 },
  { piece: "pierre", x: 26.6, z: 33.8, scale: 2.4 },
  { piece: "crane", x: 27.3, z: 34.9, turn: 30 },
  // La cour, le puits et l'enclos
  { piece: "puits", x: 32, z: 4.2, turn: 90 },
  { piece: "latrines", x: 26.4, z: 1.4 },
  { piece: "fagot", x: 30.6, z: 16.6, turn: 90 },
  { piece: "tonneau", x: 33.3, z: 17.3 },
  { piece: "fagot", x: 14.6, z: 5.3 },
  { piece: "echelle", x: 9.8, z: 8, turn: 270 },
  { piece: "cactus", x: 2, z: 3.4, turn: 180 },
  { piece: "cactus", x: 45, z: 20.6 },
  { piece: "touffe-seche", x: 7, z: 4 },
  { piece: "touffe-seche", x: 18.6, z: 1.6, turn: 70 },
  { piece: "pierre", x: 8.6, z: 1.6, scale: 3 },
  { piece: "cheval", x: 36.4, z: 3.6, turn: 120 },
  { piece: "cheval", x: 41.8, z: 3, turn: 330 },
  { piece: "abreuvoir", x: 42.4, z: 4.9 },
  // L'écurie
  { piece: "charrette-foin", x: 38, z: 9.15 },
  { piece: "enclume", x: 43.2, z: 16.9, turn: 90 },
  { piece: "fagot", x: 35.6, z: 17.4 },
  { piece: "selle", x: 34.9, z: 15.2, y: 0.3, turn: 90 },
  { piece: "outils", x: 43.8, z: 13.2, y: 0.5, turn: 270 },
  { piece: "echelle", x: 40.6, z: 17.75, turn: 180 },
  { piece: "corde", x: 43.3, z: 9, turn: 30 },
  { piece: "sac", x: 43.4, z: 8.6, turn: 10 },
  { piece: "fourche", x: 37, z: 17.7, turn: 180 },
  { piece: "lanterne", x: 35.6, z: 13, y: 2.6, circuit: 2 },
  { piece: "lanterne", x: 42.5, z: 13, y: 2.6, circuit: 2 },
  // Le télégraphe
  { piece: "bureau-sherif", x: 3.3, z: 12.4 },
  { piece: "coffre", x: 7.4, z: 15.4, turn: 270 },
  { piece: "commode", x: 2.55, z: 10 },
  { piece: "ratelier", x: 7.8, z: 10.2, turn: 270 },
  { piece: "lanterne", x: 5.2, z: 12.6, y: 2.6 },
  // Les bains
  { piece: "abreuvoir", x: 35.4, z: 31.4, turn: 90 },
  { piece: "abreuvoir", x: 37.4, z: 31.4, turn: 90 },
  { piece: "seau", x: 36.4, z: 30.6 },
  { piece: "armoire", x: 41.5, z: 33.1, turn: 180 },
  { piece: "porte-chapeaux", x: 34.6, z: 33.8, y: 1.7, turn: 180 },
  { piece: "lanterne", x: 36.4, z: 31.4, y: 2.6 },
  { piece: "lanterne", x: 40, z: 30.6, y: 2.6 },
  // Le bureau de la concession
  { piece: "lit", x: 3.85, z: 31.5 },
  { piece: "coffre", x: 5.6, z: 27.7 },
  { piece: "cible", x: 8.8, z: 32, y: 1.6, turn: 270 },
  { piece: "table-tonneau", x: 7.6, z: 31.9 },
  { piece: "balai", x: 3.4, z: 28, turn: 40 },
  { piece: "lanterne", x: 6, z: 30, y: 2.6 },
];

const SIGNS: readonly Sign[] = [
  { image: "soif", x: 16, z: 22.21, y: 8.8, to: "s", wide: 5.5, high: 0.86 },
  { image: "relais", x: 26, z: 25.2, y: 4.35, to: "s", wide: 5.6, high: 0.82 },
  {
    image: "crachat",
    x: 21.82,
    z: 17.4,
    y: 5.4,
    to: "w",
    wide: 0.9,
    high: 1.1,
  },
  { image: "borgne", x: 10.18, z: 20.9, y: 5.4, to: "e", wide: 1.1, high: 1.4 },
  { image: "keys", x: 29.82, z: 19, y: 1.95, to: "w", wide: 1.5, high: 1 },
  { image: "retard", x: 26, z: 14.18, y: 1.9, to: "s", wide: 1.1, high: 0.7 },
  { image: "cuisine", x: 30.2, z: 13, y: 2.95, to: "e", wide: 1.6, high: 0.45 },
  { image: "cave", x: 27.8, z: 6.2, y: 2.3, to: "s", wide: 1.1, high: 0.34 },
  { image: "chambres", x: 21.8, z: 8, y: 6.3, to: "w", wide: 1.7, high: 0.45 },
  { image: "menu", x: 14.4, z: 22.2, y: 1.7, to: "s", wide: 0.75, high: 0.62 },
  { image: "minou", x: 18.4, z: 22.2, y: 1.8, to: "s", wide: 0.62, high: 0.8 },
  { image: "ecurie", x: 39, z: 18.2, y: 3.4, to: "s", wide: 2.6, high: 0.68 },
  { image: "greve", x: 36.6, z: 18.2, y: 1.8, to: "s", wide: 1.1, high: 0.56 },
  { image: "telegraphe", x: 5, z: 16.21, y: 5, to: "s", wide: 2.9, high: 0.7 },
  { image: "horaires", x: 4.8, z: 9.2, y: 1.8, to: "s", wide: 0.9, high: 1 },
  { image: "bains", x: 37.5, z: 27.79, y: 5, to: "n", wide: 3.2, high: 0.82 },
  {
    image: "concession",
    x: 9.2,
    z: 30,
    y: 2.95,
    to: "e",
    wide: 3.4,
    high: 0.5,
  },
  { image: "puits", x: 33.93, z: 4.2, y: 0.7, to: "w", wide: 1.4, high: 0.42 },
];

export const RELAIS: Blueprint = {
  ...{ version: 1, name: "À la Dernière Soif" },
  ground: { x: 0, z: 0, w: 46, d: 36 },
  halls: [...RELAY, ...AROUND],
  flights: [
    { x: 10, z: 13, to: "n" },
    { x: 30, z: 19, to: "w" },
    { x: 28, z: 6, to: "s", level: -1 },
    { x: 36, z: 12, to: "e", level: -1 },
  ],
  things: [...INSIDE, ...OUTSIDE],
  signs: SIGNS,
  spawns: [
    { x: 17, z: 31.6 },
    { x: 4.5, z: 2.5 },
    { x: 32, z: 9.5 },
    { x: 44.2, z: 22.6 },
    { x: 5.6, z: 14.4 },
    { x: 6, z: 28.8 },
    { x: 39.6, z: 32.6 },
    { x: 28, z: 8.4, level: 1 },
    { x: 35, z: 11.4 },
    { x: 19.6, z: 3 },
  ],
  arms: [
    { x: 15.8, z: 19.2, slot: 2 },
    { x: 16.4, z: 11.6, level: 1, slot: 3 },
    { x: 43, z: 11, slot: 4 },
    { x: 17.4, z: 9.6, level: -1, slot: 5 },
    { x: 5, z: 10.8, slot: 2 },
    { x: 38.6, z: 29.6, slot: 3 },
    { x: 27.4, z: 20, level: 1, slot: 4 },
    { x: 39.2, z: 3.4, slot: 5 },
  ],
  kits: [
    { x: 25.6, z: 12, gives: "health" },
    { x: 5, z: 30.4, gives: "health" },
    { x: 31.4, z: 13, level: -1, gives: "armor" },
    { x: 13, z: 23.4, level: 1, gives: "health" },
    { x: 19.4, z: 11.8, gives: "armor" },
  ],
};
