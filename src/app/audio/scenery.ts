import { ALLEY, VENTS } from "../sim/alley";
import { FLAMES } from "../sim/castle";
import { VENTS as KETTLES } from "../sim/karaoke-lights";
import { SALOON } from "../sim/town-houses";
import { BOARDS } from "../sim/karaoke";
import type { Place, Scenery, Sound } from "./ambience";

const at = (x: number, y: number, z: number): Place => ({ x, y, z });
const TOWN: readonly Sound[] = [
  { name: "gust", loud: 0.8, every: [18, 36], when: "out" },
  { name: "crow", loud: 0.45, every: [40, 80], when: "out" },
  { name: "wood", loud: 0.55, every: [8, 20], when: "in" },
  {
    ...{ name: "bell", place: at(16.3, 7, -6.5), reach: 28 },
    ...{ loud: 0.8, every: [55, 100] },
  },
  {
    ...{ name: "train", place: at(-22, 2, 55), reach: 90 },
    ...{ loud: 0.65, every: [65, 120] },
  },
  // L'enseigne de l'épicerie : à peine, et seulement à côté
  {
    ...{ name: "sign", place: at(-17, 3.8, -6.5), reach: 9 },
    ...{ loud: 0.38, every: [40, 80], when: "out" },
  },
  // La ferme, au-delà du portique
  {
    ...{ name: "horse", place: at(46, 1.5, 2), reach: 45 },
    ...{ loud: 0.75, every: [50, 95] },
  },
];

/** Les enseignes du bas, celles qu'on frôle */
const NEONS = BOARDS.filter(({ min }) => min[1] < 3.2).map(({ min, max }) =>
  at((min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2),
);
const AVENUE: readonly Sound[] = [
  // (les trains sont aux deux bouts de l'avenue)
  {
    ...{ name: "rail", place: at(-62, 7, 0), reach: 45 },
    ...{ loud: 0.75, every: [38, 70] },
  },
  {
    ...{ name: "rail", place: at(62, 7, 0), reach: 45 },
    ...{ loud: 0.75, every: [38, 70] },
  },
  {
    ...{ name: "crossing", place: at(0, 2.4, 0), reach: 13 },
    ...{ loud: 0.3, every: [24, 45], when: "out" },
  },
  { name: "gust", loud: 0.35, every: [35, 70], when: "out" },
  { name: "drip", loud: 0.3, every: [14, 32], when: "out" },
];

/** La Horde y joue : ce qui n'a personne au bout */
const HAUNTS: readonly Sound[] = [
  {
    ...{ name: "flute", place: at(20, 9, -30), reach: 34 },
    ...{ loud: 0.7, every: [26, 48] },
  },
  {
    ...{ name: "flute", place: at(-24, 9, 28), reach: 34 },
    ...{ loud: 0.6, every: [34, 60] },
  },
  {
    ...{ name: "clappers", place: at(-26, 3, -20), reach: 26 },
    ...{ loud: 0.5, every: [30, 58] },
  },
  { name: "suzu", loud: 0.3, every: [18, 40] },
];

const CASTLE: readonly Sound[] = [
  { name: "gust", loud: 0.7, every: [20, 40], when: "out" },
  { name: "owl", loud: 0.4, every: [30, 65], when: "out" },
  { name: "wood", loud: 0.4, every: [14, 32], when: "in" },
  {
    ...{ name: "wolf", place: at(-52, 6, 40), reach: 80 },
    ...{ loud: 0.55, every: [60, 110], when: "out" },
  },
  {
    ...{ name: "bell", place: at(15.9, 9, -8.7), reach: 26 },
    ...{ loud: 0.6, every: [80, 140] },
  },
  // Les cachots
  {
    ...{ name: "drip", place: at(-3, -2, 0), reach: 4.5 },
    ...{ loud: 0.8, every: [5, 13], when: "in" },
  },
  // La vache coincée dans la catapulte, et l'oie de garde
  {
    ...{ name: "cow", place: at(-7.4, 2.2, 5.2), reach: 11 },
    ...{ loud: 0.6, every: [35, 75] },
  },
  {
    ...{ name: "goose", place: at(4.4, 1.8, 8.9), reach: 7 },
    ...{ loud: 0.45, every: [25, 60] },
  },
];

const STREETS: readonly Sound[] = [
  { name: "gust", loud: 0.6, every: [20, 42], when: "out" },
  { name: "wood", loud: 0.45, every: [12, 28], when: "in" },
  // Les gouttières s'égouttent encore, une dans chaque ruelle
  ...[at(-15.2, 0.5, -7.4), at(-17.8, 0.5, 5.4), at(26.8, 0.5, -20)].map(
    (place): Sound => ({
      ...{ name: "drip", place, reach: 6 },
      ...{ loud: 0.6, every: [4, 11], when: "out" },
    }),
  ),
  // Le métro aérien, au bout de la rue
  {
    ...{ name: "train", place: at(44, 6, 0), reach: 70 },
    ...{ loud: 0.55, every: [50, 95] },
  },
  // L'horloge du carrefour
  {
    ...{ name: "bell", place: at(4, 3.5, 0), reach: 26 },
    ...{ loud: 0.55, every: [70, 120] },
  },
  // L'enseigne de l'hôtel grince
  {
    ...{ name: "sign", place: at(-1.6, 6, 4.3), reach: 10 },
    ...{ loud: 0.4, every: [30, 60], when: "out" },
  },
];

/** La tour : le vent de l'altitude, l'immeuble qui craque, une fuite au plafond */
const FLOORS: readonly Sound[] = [
  { name: "gust", loud: 0.65, every: [14, 30] },
  { name: "sign", loud: 0.3, every: [30, 65], when: "in" },
  { name: "wood", loud: 0.3, every: [18, 40], when: "in" },
  ...[at(-16.5, 0.3, -10.5), at(-15.2, 3.8, -8.2)].map((place): Sound => ({
    ...{ name: "drip", place, reach: 5 },
    ...{ loud: 0.7, every: [4, 10] },
  })),
];

/** La Planète K : le vent du canyon, la tôle du vaisseau, le sous-sol qui fuit */
const CANYON: readonly Sound[] = [
  { name: "gust", loud: 0.8, every: [10, 24], when: "out" },
  { name: "sign", loud: 0.32, every: [22, 48], when: "in" },
  {
    ...{ name: "drip", place: at(33, -2, 4), reach: 6 },
    ...{ loud: 0.7, every: [4, 11] },
  },
  // Des bêtes hurlent derrière le plateau
  {
    ...{ name: "wolf", place: at(20, 4, -80), reach: 80 },
    ...{ loud: 0.4, every: [70, 130], when: "out" },
  },
];

/** La Villa Sépulcre : le bois qui craque, la cave qui goutte, des loups au loin */
const MANSION: readonly Sound[] = [
  { name: "gust", loud: 0.8, every: [10, 22], when: "out" },
  { name: "wood", loud: 0.6, every: [6, 16], when: "in" },
  { name: "owl", loud: 0.35, every: [40, 80], when: "out" },
  ...[at(-20, -2.6, -9), at(8, -2.6, -14), at(20.5, -2.6, 6)].map(
    (place): Sound => ({
      ...{ name: "drip", place, reach: 6 },
      ...{ loud: 0.75, every: [4, 11] },
    }),
  ),
  {
    ...{ name: "wolf", place: at(0, 4, -80), reach: 80 },
    ...{ loud: 0.55, every: [45, 90] },
  },
  // La salle aux horloges
  {
    ...{ name: "bell", place: at(0, 5, -17), reach: 20 },
    ...{ loud: 0.6, every: [60, 110] },
  },
  // Le portillon du cimetière
  {
    ...{ name: "sign", place: at(14, 1, 16), reach: 10 },
    ...{ loud: 0.4, every: [25, 50], when: "out" },
  },
];

/** Ce qu'on entend, arène par arène */
export const SCENERY = {
  town: {
    hums: [
      {
        ...{ name: "piano", from: [at(-2.4, 1.2, -12.5)] },
        ...{ reach: 9, room: SALOON },
      },
      {
        ...{ name: "crowd", from: [at(-7.5, 1.2, -8.5)] },
        ...{ reach: 6, room: SALOON },
      },
    ],
    sounds: TOWN,
  },
  castle: {
    hums: [
      {
        name: "fire",
        from: FLAMES.map(([x, y, z]) => at(x, y, z)),
        reach: 1.6,
      },
      { name: "brew", from: [at(15.7, 4.6, 7.8)], reach: 2.6 },
    ],
    sounds: CASTLE,
  },
  tower: {
    hums: [
      // Le karaoké joue tout seul, et des invités sont restés au buffet
      { name: "piano", from: [at(-17.4, 1.5, 11.4)], reach: 7 },
      { name: "crowd", from: [at(13, 1.2, 10.5)], reach: 4 },
      // La fontaine, et la salle des serveurs qui ronronne
      { name: "brew", from: [at(-1, 5, -10)], reach: 2.4 },
      { name: "fans", from: [at(2.7, 0.8, 0)], reach: 3 },
    ],
    sounds: FLOORS,
  },
  alley: {
    hums: [
      // Le bar clandestin ne s'entend bien que derrière le cercueil
      {
        ...{ name: "piano", from: [at(9.2, 1.4, 16)] },
        ...{ reach: 8, room: ALLEY.bar },
      },
      {
        ...{ name: "crowd", from: [at(18.5, 1.2, 14)] },
        ...{ reach: 6, room: ALLEY.bar },
      },
      // Les plaques d'égout fument, les chaudières de la lessive ronronnent
      {
        name: "brew",
        from: [...VENTS.map(([x, y, z]) => at(x, y, z)), at(-31, 1, 8.5)],
        reach: 1.4,
      },
    ],
    sounds: STREETS,
  },
  planet: {
    // Le moteur et une console brûlent encore, un générateur ronronne
    hums: [
      { name: "fire", from: [at(-38, 1, 10), at(-30, 1, 2)], reach: 3 },
      { name: "brew", from: [at(43, 1, -9), at(39, -2, 6)], reach: 2.6 },
    ],
    sounds: CANYON,
  },
  manor: {
    // Le piano joue tout seul, la salle à manger et la bibliothèque ont leur feu, les cuves bouillent
    hums: [
      { name: "piano", from: [at(-12.2, 1.2, -14.7)], reach: 5 },
      {
        name: "fire",
        from: [at(-25, 0.6, -2), at(7.8, 0.6, -2.9)],
        reach: 2.4,
      },
      {
        name: "brew",
        from: [
          at(11.3, -2.2, -16.3),
          at(8.5, -2.2, -5.5),
          at(6.2, -2.6, -15.6),
        ],
        reach: 2.6,
      },
    ],
    sounds: MANSION,
  },
  // (ses propres bruits viennent avec les intérieurs)
  karaoke: {
    hums: [
      // La salle de jeux s'entend jusque sur le trottoir, étouffée par ses murs
      {
        ...{ name: "arcade", from: [at(-14, 1.4, -11), at(-14, 4.8, -11)] },
        ...{ reach: 6, room: { min: [-20, -0.2, -18], max: [-8.5, 9, -5] } },
      },
      // Au karaoké, la chambre du milieu ne lâche pas le micro
      {
        ...{ name: "karaoke", from: [at(-8.3, 4.8, 12.4)] },
        ...{ reach: 6, room: { min: [-11.6, 3.4, 5], max: [0.6, 9, 18] } },
      },
      { name: "crowd", from: [at(8, 1.2, -9), at(8, 8, -11)], reach: 2.6 },
      { name: "neon", from: NEONS, reach: 1.6 },
      {
        name: "brew",
        from: KETTLES.map(([x, y, z]) => at(x, y, z)),
        reach: 1.4,
      },
    ],
    sounds: AVENUE,
    haunts: HAUNTS,
  },
} as const satisfies Record<string, Scenery>;
