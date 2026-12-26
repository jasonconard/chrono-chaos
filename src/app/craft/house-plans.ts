import type { Cut, Flight, Hall, Sign, Thing } from "./blueprint";
import type { HouseId } from "./house-list";

/**
 * Un bâtiment de la ville refait avec les pièces de l'éditeur, en cases depuis le coin de
 * son emprise, dans le sens où house-list.ts le décrit. Chaque côté est écrit : une salle
 * qu'on ne règle pas s'ouvre d'elle-même sur sa voisine.
 */
export interface HousePlan {
  readonly halls: readonly Hall[];
  readonly flights?: readonly Flight[];
  readonly signs?: readonly Sign[];
  /** Ce que le bâtiment avait dans ses murs, et qui portait des objets : un comptoir… */
  readonly things?: readonly Thing[];
  /** Ce qui n'a pas de pièce équivalente ; trois phrases au plus, pour le joueur */
  readonly changes: readonly string[];
}

const door = (at: number): Cut => ({ at, kind: "door" });
const swing = (at: number): Cut => ({ at, kind: "swing" });
const pane = (at: number): Cut => ({ at, kind: "window" });

/** Un porche, un palier ou un trottoir : ouvert de partout où rien ne le touche */
const OPEN = { n: "none", s: "none", w: "none", e: "none" } as const;
const BALCONY = { dress: "porch", top: "terrace", rim: "rail" } as const;
const ROOF = { top: "terrace", rim: "parapet" } as const;

const SALOON = { dress: "saloon", finish: { walls: "plaster" } } as const;
const saloon: HousePlan = {
  halls: [
    {
      ...{ x: 0, z: 2, w: 12, d: 8, dress: "saloon" },
      walls: {
        n: [swing(8)],
        s: [pane(2), swing(5), pane(8)],
        ...{ w: [swing(4)], e: [swing(3)] },
      },
    },
    // Là-haut, l'escalier arrive au nord ; une chambre au sud-est
    {
      ...{ x: 0, z: 2, w: 12, d: 4, level: 1, ...SALOON, ...ROOF },
      walls: {
        n: [pane(1), pane(5), door(8)],
        ...{ s: "none", w: [pane(1)], e: [pane(1)] },
      },
    },
    {
      ...{ x: 0, z: 6, w: 8, d: 4, level: 1, ...SALOON, ...ROOF },
      walls: { n: "none", s: [pane(2), door(5)], w: [pane(2)], e: "wall" },
    },
    {
      ...{ x: 8, z: 6, w: 4, d: 4, level: 1, ...SALOON, ...ROOF },
      walls: { n: "none", s: [pane(1)], w: "wall", e: [pane(1)] },
    },
    {
      ...{ x: 0, z: 10, w: 12, d: 2 },
      ...BALCONY,
      walls: { ...OPEN, n: "wall" },
    },
    {
      ...{ x: 8, z: 0, w: 2, d: 2 },
      ...BALCONY,
      walls: { ...OPEN, s: "wall" },
    },
  ],
  flights: [
    { x: 2, z: 2, to: "w" },
    { x: 2, z: 0, to: "e" },
  ],
  signs: [
    {
      ...{ image: "saloon", x: 6, z: 10.21, y: 4.24, level: 1, to: "s" },
      ...{ wide: 4.8, high: 0.75 },
    },
  ],
  changes: [
    "Le fronton devient un muret autour du toit",
    "L’escalier du fond longe le mur de la ruelle",
  ],
};

const HOTEL = { dress: "house", finish: { walls: "stripes" } } as const;
const GAP: Cut = { at: 8, kind: "none", long: 2 };
const hotel: HousePlan = {
  halls: [
    {
      ...{ x: 0, z: 2, w: 8, d: 7, dress: "house" },
      walls: {
        ...{ n: [pane(1), door(4), pane(6)], s: "wall" },
        ...{ w: [pane(1), door(4)], e: [pane(1), door(3)] },
      },
    },
    // Deux chambres sur la rue, et le couloir où monte l'escalier
    {
      ...{ x: 0, z: 2, w: 5, d: 3, level: 1, ...HOTEL, ...ROOF },
      walls: { n: [pane(1), door(3)], s: "none", w: [pane(1)], e: "wall" },
    },
    {
      ...{ x: 5, z: 2, w: 5, d: 3, level: 1, ...HOTEL, ...ROOF },
      walls: { n: [pane(1)], s: "none", w: "wall", e: [pane(1)] },
    },
    {
      ...{ x: 0, z: 5, w: 10, d: 4, level: 1, ...HOTEL, ...ROOF },
      walls: {
        ...{ n: "none", s: [door(0), pane(4), pane(7)] },
        ...{ w: [pane(2)], e: [pane(2)] },
      },
    },
    {
      ...{ x: 0, z: 0, w: 10, d: 2 },
      ...BALCONY,
      walls: { ...OPEN, s: [{ at: 0, kind: "wall", long: 8 }, GAP] },
    },
    // Le palier de l'escalier dépasse des murs du bas : une galerie le porte
    {
      ...{ x: 8, z: 2, w: 2, d: 7, dress: "porch" },
      walls: { ...OPEN, w: "wall" },
    },
    {
      ...{ x: 0, z: 9, w: 2, d: 2 },
      ...BALCONY,
      walls: { ...OPEN, n: "wall" },
    },
  ],
  flights: [
    { x: 2, z: 7, to: "e" },
    { x: 2, z: 9, to: "w" },
  ],
  signs: [
    {
      ...{ image: "hotel", x: 5, z: 1.79, y: 4.24, level: 1, to: "n" },
      ...{ wide: 4.2, high: 0.75 },
    },
  ],
  things: [{ piece: "comptoir", x: 3.3, z: 5.4, turn: 180 }],
  changes: [
    "La tourelle disparaît",
    "Les combles deviennent une terrasse",
    "L’étage avance sur une galerie, côté ruelle",
  ],
};

const bank: HousePlan = {
  halls: [
    {
      ...{ x: 1, z: 1, w: 5, d: 3, dress: "parlor", ...ROOF },
      walls: { n: [door(1)], s: "none", w: [pane(1)], e: "wall" },
    },
    // La chambre forte
    {
      ...{ x: 6, z: 1, w: 3, d: 3, dress: "parlor", ...ROOF },
      walls: { n: [pane(0)], s: "none", w: "wall", e: "wall" },
    },
    {
      ...{ x: 1, z: 4, w: 8, d: 4, dress: "parlor", ...ROOF },
      walls: {
        ...{ n: "none", s: [pane(0), door(3), pane(6)] },
        ...{ w: [pane(0), pane(2)], e: [door(1)] },
      },
    },
    {
      ...{ x: 1, z: 8, w: 8, d: 2, dress: "porch", top: "open" },
      walls: { ...OPEN, n: "wall" },
    },
  ],
  signs: [
    {
      ...{ image: "bank", x: 5, z: 8.21, y: 4.24, to: "s" },
      ...{ wide: 3, high: 0.75 },
    },
  ],
  // (un robot doit pouvoir en faire le tour, le long de la chambre forte)
  things: [{ piece: "comptoir", x: 3.5, z: 5.6 }],
  changes: [
    "Le dôme et le fronton disparaissent",
    "Les murs de brique deviennent des planches",
  ],
};

const church: HousePlan = {
  halls: [
    {
      ...{ x: 1, z: 0, w: 6, d: 9, dress: "store", top: "gable" },
      finish: { walls: "plaster", facade: "cream" },
      walls: {
        ...{ n: "wall", s: [door(2)] },
        ...{ w: [door(1), pane(5)], e: [door(1), pane(5)] },
      },
    },
  ],
  changes: [
    "Le clocher et son horloge disparaissent",
    "Les vitraux deviennent de simples fenêtres",
    "Les murs blancs passent au crème",
  ],
};

const barn: HousePlan = {
  halls: [
    {
      ...{ x: 1, z: 0, w: 10, d: 8, dress: "barn", top: "gable" },
      walls: {
        n: [{ at: 3, kind: "none", long: 4 }],
        ...{ s: [door(1)], w: [pane(3)], e: [door(2)] },
      },
    },
  ],
  things: [
    { piece: "charrette-foin", x: 9.7, z: 7 },
    { piece: "tonneau", x: 8.6, z: 5.6 },
    { piece: "tonneau", x: 7.8, z: 5.6 },
    { piece: "tonneau", x: 2.1, z: 1.8 },
    { piece: "tonneau", x: 5.4, z: 4.9 },
  ],
  changes: [
    "Le toit brisé et sa girouette deviennent un toit simple",
    "Le foin tient sur une charrette",
    "La cloison de l’âne devient un tonneau",
  ],
};

const forge: HousePlan = {
  halls: [
    {
      ...{ x: 0, z: 1, w: 8, d: 5, dress: "cabin", top: "gable" },
      finish: { floor: "earth", facade: "log" },
      walls: { n: "none", s: [door(5)], w: [pane(3)], e: "wall" },
    },
  ],
  things: [
    { piece: "fagot", x: 2.2, z: 5.5 },
    { piece: "charbon", x: 1.8, z: 4.8 },
  ],
  signs: [
    {
      ...{ image: "forge", x: 4, z: 0.79, y: 3.1, to: "n" },
      ...{ wide: 2.2, high: 0.62 },
    },
  ],
  changes: ["Le foyer et sa cheminée disparaissent"],
};

const JAIL = {
  ...{ dress: "office", ...ROOF },
  finish: { walls: "plaster", facade: "adobe" },
} as const;
const sheriff: HousePlan = {
  halls: [
    {
      ...{ x: 1, z: 2, w: 8, d: 5, ...JAIL },
      walls: {
        ...{ n: [pane(0), door(3), pane(6)], s: "none" },
        ...{ w: [door(3)], e: [pane(2)] },
      },
    },
    // La cellule
    {
      ...{ x: 1, z: 7, w: 3, d: 2, ...JAIL },
      walls: { n: "none", s: "wall", w: "wall", e: "wall" },
    },
    {
      ...{ x: 4, z: 7, w: 5, d: 2, ...JAIL },
      walls: { n: "none", s: [door(2)], w: "wall", e: "wall" },
    },
    {
      ...{ x: 1, z: 0, w: 8, d: 2, dress: "porch", top: "flat" },
      walls: {
        ...{ s: "wall", w: "none", e: "none" },
        n: [
          { at: 0, kind: "rail", long: 3 },
          { at: 3, kind: "none", long: 2 },
          { at: 5, kind: "rail", long: 3 },
        ],
      },
    },
  ],
  signs: [
    {
      ...{ image: "sheriff", x: 5, z: 1.79, y: 4.24, to: "n" },
      ...{ wide: 3.5, high: 0.75 },
    },
  ],
  changes: [
    "Les murs de pierre passent à l’adobe",
    "Les créneaux deviennent un muret",
    "La fenêtre grillagée perd ses barreaux",
  ],
};

const barber: HousePlan = {
  halls: [
    {
      ...{ x: 1, z: 0, w: 7, d: 7, dress: "kitchen", front: "s", top: "gable" },
      finish: { floor: "wood", facade: "teal" },
      walls: {
        ...{ n: [door(3)], s: [pane(0), door(3)] },
        ...{ w: [door(3)], e: "wall" },
      },
    },
    {
      ...{ x: 1, z: 7, w: 7, d: 2, dress: "porch", top: "flat" },
      walls: { ...OPEN, n: "wall" },
    },
  ],
  signs: [
    {
      ...{ image: "barber", x: 4.5, z: 7.21, y: 5, to: "s" },
      ...{ wide: 3.6, high: 0.58 },
    },
  ],
  changes: [
    "L’auvent rayé devient un toit de porche",
    "Le fronton arrondi devient une fausse façade",
  ],
};

export const HOUSE_PLANS: Readonly<Record<HouseId, HousePlan>> = {
  ...{ saloon, hotel, bank, church },
  ...{ barn, forge, sheriff, barber },
};
