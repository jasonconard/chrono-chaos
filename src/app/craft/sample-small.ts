import type { Blueprint } from "./blueprint";

/** Petite carte d'essai : une gargote au bord de la piste, et sa grange */
export const GUSTAVE: Blueprint = {
  ...{ version: 1, name: "Chez Gustave" },
  ground: { x: 0, z: 0, w: 26, d: 20 },
  halls: [
    {
      ...{ x: 4, z: 3, w: 10, d: 8, dress: "parlor", front: "s" },
      walls: {
        s: [
          { at: 1, kind: "glass" },
          { at: 4, kind: "door" },
          { at: 7, kind: "glass" },
        ],
        w: [
          { at: 1, kind: "window" },
          { at: 5, kind: "door" },
        ],
        n: [{ at: 4, kind: "window" }],
      },
    },
    {
      ...{ x: 14, z: 3, w: 6, d: 6, dress: "kitchen" },
      walls: { e: "door", n: [{ at: 2, kind: "window" }] },
    },
    {
      ...{ x: 4, z: 11, w: 10, d: 2, dress: "porch", top: "flat" },
      walls: {
        s: [
          { at: 0, kind: "rail", long: 3 },
          { at: 3, kind: "none", long: 4 },
          { at: 7, kind: "rail", long: 3 },
        ],
        ...{ w: "none", e: "none" },
      },
    },
    {
      ...{ x: 18, z: 12, w: 6, d: 6, dress: "barn" },
      walls: {
        ...{ w: "arch", n: "door" },
        e: [{ at: 2, kind: "window" }],
      },
    },
  ],
  things: [
    { piece: "comptoir", x: 9, z: 4.8, turn: 0 },
    { piece: "table-jeu", x: 6.4, z: 8.6 },
    { piece: "table-tonneau", x: 11.6, z: 8.8 },
    { piece: "piano", x: 12.9, z: 6.2, turn: 180 },
    { piece: "lustre-roue", x: 9, z: 7.6, y: 2.35 },
    { piece: "crane-boeuf", x: 9, z: 3.3, y: 2 },
    { piece: "porte-chapeaux", x: 5.4, z: 3.2, y: 1.7 },
    { piece: "crachoir", x: 5, z: 4.6 },
    { piece: "chat", x: 11, z: 4.75, y: 1.24, turn: 30 },
    { piece: "commode", x: 14.6, z: 4.6 },
    { piece: "tonneau", x: 19.2, z: 3.8 },
    { piece: "sac", x: 18.4, z: 3.7, turn: 40 },
    { piece: "seau", x: 15, z: 8.3 },
    { piece: "outils", x: 17.6, z: 8.8, y: 0.4, turn: 180 },
    { piece: "lanterne", x: 17, z: 6, y: 2.6, circuit: 1 },
    { piece: "lanterne", x: 6.5, z: 12, y: 2.75, circuit: 2 },
    { piece: "lanterne", x: 11.5, z: 12, y: 2.75, circuit: 2 },
    { piece: "enclume", x: 21, z: 15.2 },
    { piece: "fagot", x: 21.6, z: 17.3, turn: 0 },
    { piece: "echelle", x: 23.3, z: 13, turn: 270 },
    { piece: "selle", x: 19.2, z: 17.2, y: 0.3, turn: 20 },
    { piece: "lanterne", x: 21, z: 15, y: 2.6, circuit: 1 },
    { piece: "abreuvoir", x: 15.8, z: 10.4 },
    { piece: "cactus", x: 2, z: 16.4 },
    { piece: "cactus", x: 24.2, z: 4, turn: 90 },
    { piece: "charrette-foin", x: 9.6, z: 16.8 },
    { piece: "tonneau", x: 3.4, z: 11.9 },
    { piece: "ecriteau", x: 14.6, z: 15.4, turn: 20 },
    { piece: "touffe-seche", x: 5, z: 17.6 },
    { piece: "touffe-seche", x: 16.4, z: 18.4, turn: 60 },
    { piece: "touffe-seche", x: 1.4, z: 6, turn: 120 },
    { piece: "crane", x: 1.3, z: 15.6, turn: 60 },
    { piece: "latrines", x: 22.6, z: 1.6, turn: 180 },
  ],
  signs: [
    {
      image: "gustave",
      x: 9,
      z: 11.22,
      y: 4.95,
      to: "s",
      wide: 5.4,
      high: 0.92,
    },
    {
      image: "menu",
      x: 7.6,
      z: 11.19,
      y: 1.7,
      to: "s",
      wide: 0.55,
      high: 0.45,
    },
  ],
  spawns: [
    { x: 9, z: 18.8 },
    { x: 1.5, z: 1.5 },
    { x: 24, z: 9.6 },
    { x: 17, z: 7.5 },
    { x: 1.5, z: 18.5 },
    { x: 20.4, z: 13.4 },
  ],
  arms: [
    { x: 9, z: 6.4, slot: 2 },
    { x: 16.5, z: 4.5, slot: 3 },
    { x: 22.6, z: 14.5, slot: 4 },
    { x: 14.8, z: 17.4, slot: 5 },
  ],
  kits: [
    { x: 2, z: 9, gives: "health" },
    { x: 22, z: 10.4, gives: "armor" },
  ],
};
