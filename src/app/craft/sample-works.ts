import type { Blueprint } from "./blueprint";

/**
 * Carte d'essai des mécanismes : un saloon à toit-terrasse, dont chaque entrée se ferme, et
 * une grange. On monte sur le toit par la plateforme, le tremplin ou le téléporteur.
 */
export const RESSORTS: Blueprint = {
  ...{ version: 1, name: "Les Ressorts" },
  ground: { x: 0, z: 0, w: 34, d: 26 },
  halls: [
    {
      ...{ x: 3, z: 3, w: 10, d: 8, dress: "saloon", top: "terrace" },
      walls: {
        s: [
          { at: 1, kind: "window" },
          { at: 4, kind: "door" },
          { at: 7, kind: "window" },
        ],
        e: [{ at: 3, kind: "arch" }],
        w: [{ at: 3, kind: "door" }],
      },
    },
    {
      ...{ x: 22, z: 3, w: 8, d: 7, dress: "barn" },
      walls: { s: [{ at: 3, kind: "arch" }], e: [{ at: 2, kind: "window" }] },
    },
  ],
  things: [
    { piece: "lustre-roue", x: 8, z: 7, y: 2.35, circuit: 1 },
    { piece: "lanterne", x: 26, z: 6.5, y: 2.6 },
    { piece: "table-jeu", x: 10.5, z: 5.5 },
    { piece: "comptoir", x: 5.4, z: 4.9 },
    { piece: "tonneau", x: 28.8, z: 4.2 },
    { piece: "charrette-foin", x: 25, z: 17.4 },
    { piece: "abreuvoir", x: 10.4, z: 15 },
    { piece: "cactus", x: 32, z: 23 },
  ],
  gadgets: [
    // L'entrée du sud : un bouton dehors, un dedans, en va-et-vient
    { id: 1, kind: "door", x: 8, z: 11, to: "s" },
    { id: 2, kind: "button", x: 5.5, z: 11.175, to: "s" },
    { id: 3, kind: "button", x: 11.5, z: 10.825, to: "n" },
    // À l'est, une herse : on tire sur la cible de la grange, ou on marche sur la dalle
    { id: 4, kind: "gate", x: 13, z: 7, to: "e" },
    { id: 5, kind: "target", x: 21.825, z: 6.5, to: "w" },
    { id: 6, kind: "plate", x: 16.5, z: 7.5 },
    // À l'ouest, un passage secret, sans fil
    { id: 7, kind: "secret", x: 3, z: 7, to: "w" },
    // Le lustre
    { id: 8, kind: "button", x: 3.175, z: 9.5, to: "e" },
    // Vers le toit : la plateforme va et vient, le reste est toujours allumé
    {
      ...{ id: 9, kind: "platform", x: 14, z: 4 },
      end: { x: 14, z: 4, level: 1 },
    },
    {
      ...{ id: 10, kind: "spring", x: 16, z: 18 },
      end: { x: 10, z: 8, level: 1 },
    },
    {
      ...{ id: 11, kind: "portal", x: 3, z: 21, to: "n" },
      end: { x: 5, z: 9, level: 1, to: "s" },
    },
    // Dehors, une plateforme qu'une dalle envoie au loin
    {
      ...{ id: 12, kind: "platform", x: 20, z: 22 },
      end: { x: 28, z: 22 },
    },
    { id: 13, kind: "plate", x: 17.5, z: 22.5 },
  ],
  wires: [
    { from: 2, to: 1 },
    { from: 3, to: 1 },
    { from: 5, to: 4 },
    { from: 6, to: 4 },
    { from: 8, lamps: 1 },
    { from: 13, to: 12 },
  ],
  spawns: [
    { x: 13, z: 22 },
    { x: 1.5, z: 1.5 },
    { x: 31, z: 12 },
    { x: 26, z: 8 },
    { x: 8, z: 9 },
    { x: 10, z: 4.5, level: 1 },
  ],
  arms: [
    { x: 8, z: 7, slot: 2 },
    { x: 6, z: 6, level: 1, slot: 3 },
    { x: 26, z: 5, slot: 4 },
    { x: 31, z: 24, slot: 5 },
  ],
  kits: [
    { x: 18, z: 12, gives: "health" },
    { x: 11, z: 9.5, level: 1, gives: "armor" },
  ],
};
