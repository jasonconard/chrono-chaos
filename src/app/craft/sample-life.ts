import type { Blueprint } from "./blueprint";

/**
 * Carte d'essai des figurants : la cour d'un relais un jour de marché, et sa salle à
 * toit-terrasse. Huit personnes, douze bêtes : au sol, sur une table, une clôture, un toit.
 */
export const RELAIS_ANIME: Blueprint = {
  ...{ version: 1, name: "Le Jour du marché" },
  ground: { x: 0, z: 0, w: 32, d: 26 },
  halls: [
    {
      ...{ x: 4, z: 3, w: 12, d: 8, dress: "saloon", front: "s" },
      top: "terrace",
      walls: {
        s: [
          { at: 1, kind: "window" },
          { at: 5, kind: "door" },
          { at: 9, kind: "window" },
        ],
        e: [{ at: 4, kind: "arch" }],
        w: [{ at: 3, kind: "door" }],
      },
    },
  ],
  flights: [{ x: 16, z: 4, to: "w" }],
  fences: [
    { x: 20, z: 16, along: "x", long: 8 },
    { x: 20, z: 16, along: "z", long: 5 },
  ],
  things: [
    { piece: "comptoir", x: 7.4, z: 4.8 },
    { piece: "table-jeu", x: 12.5, z: 8 },
    { piece: "lustre-roue", x: 10, z: 7, y: 2.35 },
    { piece: "tonneau", x: 4.7, z: 10.2 },
    { piece: "charrette-foin", x: 9, z: 18 },
    { piece: "abreuvoir", x: 13, z: 13.6 },
    { piece: "puits", x: 17.5, z: 19.5 },
    { piece: "tonneau", x: 26.4, z: 5 },
    { piece: "tonneau", x: 27.3, z: 5.4 },
    { piece: "cactus", x: 30, z: 23.4 },
    // Dans la salle
    { piece: "vie/anselme", x: 7.4, z: 3.7 },
    { piece: "vie/dahlia", x: 14.4, z: 7.6, turn: 270 },
    { piece: "vie/marlow", x: 10.6, z: 9.2, turn: 90 },
    { piece: "vie/chat", x: 6.1, z: 4.75, y: 1.16, turn: 30 },
    { piece: "vie/rat", x: 14.8, z: 3.8, turn: 250 },
    // Dans la cour
    { piece: "vie/lucienne", x: 13.6, z: 15.6, turn: 200 },
    { piece: "vie/cowboy", x: 11.6, z: 14.8, turn: 80 },
    { piece: "vie/hana", x: 22.8, z: 14.4, turn: 0 },
    { piece: "vie/rosa", x: 24.4, z: 14.2, turn: 340 },
    { piece: "vie/gontran", x: 25, z: 8, turn: 220 },
    { piece: "vie/chien", x: 15.2, z: 17.6, turn: 140 },
    { piece: "vie/chat", x: 26.4, z: 5, y: 0.96, turn: 200 },
    // L'enclos des poules
    { piece: "vie/poule", x: 22.2, z: 18.2, turn: 40 },
    { piece: "vie/poule", x: 24, z: 19.4, turn: 160 },
    { piece: "vie/poule", x: 25.8, z: 17.8, turn: 280 },
    { piece: "vie/poule", x: 23, z: 20.6, turn: 300 },
    // Les oiseaux : la clôture, le puits, le bord du toit
    { piece: "vie/corbeau", x: 23, z: 16, y: 1.05, turn: 180 },
    { piece: "vie/corbeau", x: 14, z: 10, level: 1 },
    { piece: "vie/pigeon", x: 6, z: 9.6, level: 1, turn: 20 },
    { piece: "vie/pigeon", x: 7.1, z: 9.8, level: 1, turn: 330 },
  ],
  spawns: [
    { x: 3, z: 22 },
    { x: 1.5, z: 1.5 },
    { x: 30, z: 2 },
    { x: 29.6, z: 18 },
    { x: 5.4, z: 6.8 },
    { x: 9, z: 6, level: 1 },
  ],
  arms: [
    { x: 9.4, z: 7, slot: 2 },
    { x: 12, z: 5.4, level: 1, slot: 3 },
    { x: 28.6, z: 11, slot: 4 },
    { x: 24, z: 23.4, slot: 5 },
  ],
  kits: [
    { x: 2, z: 13, gives: "health" },
    { x: 19, z: 23, gives: "armor" },
  ],
};
