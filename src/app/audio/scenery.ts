import { FLAMES } from "../sim/castle";
import { SALOON } from "../sim/town";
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
    ...{ name: "sign", place: at(-17, 3, -6.5), reach: 9 },
    ...{ loud: 0.38, every: [40, 80], when: "out" },
  },
  // La ferme, au-delà du portique
  {
    ...{ name: "horse", place: at(46, 1.5, 2), reach: 45 },
    ...{ loud: 0.75, every: [50, 95] },
  },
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
  tower: { hums: [], sounds: [] },
  alley: { hums: [], sounds: [] },
} as const satisfies Record<string, Scenery>;
