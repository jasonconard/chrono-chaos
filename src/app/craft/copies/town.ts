import type { Blueprint, House } from "../blueprint";
import { housed } from "../house-list";
import { cuts, many } from "../sample-parts";

/** Les huit bâtiments, à leur vraie place */
const HOUSES: readonly House[] = [
  { id: "saloon", x: 10, z: 2 },
  { id: "bank", x: 25, z: 3 },
  { id: "church", x: 37, z: 3 },
  { id: "barber", x: 48, z: 4 },
  { id: "barn", x: 3, z: 25 },
  { id: "sheriff", x: 16, z: 22 },
  { id: "forge", x: 28, z: 25 },
  { id: "hotel", x: 38, z: 22 },
];

/** Trou-les-Mouches : la grande rue, ses huit bâtiments, l'épicerie, la voie et le château d'eau */
export const TROU_LES_MOUCHES: Blueprint = {
  ...{ version: 1, name: "Trou-les-Mouches" },
  ground: { x: 0, z: 0, w: 56, d: 36 },
  mounds: [
    // La plateforme du château d'eau, et le quai du wagon
    { x: 50, z: 27, w: 6, d: 6, high: 2 },
    { x: 0, z: 15, w: 3, d: 7, high: 1 },
  ],
  ramps: [
    { x: 52, z: 22, w: 2, d: 5, to: "s" },
    { x: 0, z: 22, w: 3, d: 3, to: "n" },
  ],
  halls: [
    // L'épicerie : une porte face au saloon, une sur la ruelle du nord, et son toit-terrasse
    {
      ...{ x: 1, z: 3, w: 7, d: 8, dress: "kitchen" },
      ...{ top: "terrace", rim: "parapet" },
      walls: {
        n: [...cuts("door", 1), ...cuts("window", 4)],
        w: "wall",
        s: "wall",
        e: [...cuts("door", 2), ...cuts("window", 5)],
      },
    },
    {
      ...{ x: 1, z: 11, w: 2, d: 2, dress: "porch" },
      ...{ top: "terrace", rim: "rail" },
      walls: { s: "none", w: "none", e: "none" },
    },
  ],
  flights: [{ x: 3, z: 11, to: "w" }],
  houses: HOUSES,
  things: [
    ...HOUSES.flatMap((house) => housed(house).things),
    // La rue : la diligence, le puits, l'abreuvoir et son cheval, la charrette
    ...many("diligence", [24.5, 17.8]),
    ...many("puits", [14.4, 18.8]),
    ...many("abreuvoir", [9.4, 15.6]),
    ...many("cheval", [11.6, 15.6, 0, 90]),
    ...many("charrette-foin", [41.7, 20.1]),
    ...many("poteau-directions", [37.2, 15.4]),
    ...many("panneau-gare", [0.6, 30, 0, 90]),
    ...many("chateau-eau", [54, 31, 2]),
    ...many("etal-primeurs", [8.8, 4, 0, 90]),
    ...many("latrines", [32.6, 0.9]),
    ...many("niche", [43.9, 35.2, 0, 180]),
    ...many("linge-long", [35.4, 27, 0, 90]),
    ...many(
      "tonneau",
      ...([
        [17.4, 20.6],
        [18.2, 21],
        [17.8, 21.6],
      ] as const),
      ...([
        [48.3, 25],
        [49, 25.4],
        [12, 34.4],
        [12.7, 34.8],
      ] as const),
      ...([
        [33, 17.6],
        [33.8, 18],
        [44.8, 16],
        [45.6, 16.2],
      ] as const),
      ...([
        [20, 1],
        [20.8, 1.2],
        [30, 1],
        [30.8, 1.4],
      ] as const),
      ...([
        [26, 33],
        [26.8, 33.4],
        [36.4, 34.8],
        [47.2, 34.8],
      ] as const),
      ...([
        [1, 27.6],
        [1.6, 28.2],
      ] as const),
    ),
    ...many(
      "cactus",
      ...([
        [6.4, 23.2],
        [29.2, 22.6],
        [46.4, 17],
        [36.6, 32.8],
      ] as const),
      ...([
        [5.2, 34.4],
        [53.8, 20.4],
      ] as const),
    ),
    ...many("fagot", [15.2, 35.4, 0, 180], [47, 1]),
    ...many("touffe-seche", [20, 14.6], [40, 18.4], [7, 19.4], [27.4, 21]),
    // L'épicerie
    ...many("meuble-bar", [1.4, 7.6, 0, 90]),
    ...many("comptoir", [4.1, 7.8, 0, 90]),
    ...many("tonneau", [7.3, 3.7], [6.5, 3.7], [7.3, 4.4]),
    ...many("sac", [1.6, 9.6], [1.6, 10.3, 0, 40], [2.4, 10.4, 0, 20]),
    ...many("lanterne", [4.4, 7.6, 2.9]),
    ...many("cafetiere", [4.1, 7, 1.16]),
    ...many("bouteille", [1.4, 7, 1.5], [1.4, 7.4, 1.5], [1.4, 8.4, 1.5]),
    ...many("cruche", [4.1, 8.8, 1.16], [17.4, 20.6, 0.96], [33, 17.6, 0.96]),
    ...many("pasteque", [8.6, 3.7, 0.6], [8.6, 4.1, 0.6], [9, 4, 0.6]),
    ...many("pasteque", [44.8, 16, 0.96], [20, 1, 0.96]),
    ...many("bouteille", [48.3, 25, 0.96], [26, 33, 0.96]),
    ...many("oiseau-noir", [36.9, 15.4, 2.06]),
  ],
  spawns: [
    { x: 5.25, z: 18.25 },
    { x: 54.25, z: 34.25 },
    { x: 46.25, z: 3.25 },
    { x: 9.25, z: 33.75 },
    { x: 26.25, z: 26.75 },
    { x: 9.25, z: 1.25 },
    { x: 49.25, z: 20.75 },
    { x: 23.75, z: 34.25 },
    { x: 35.75, z: 1.75 },
    { x: 1.75, z: 34.25 },
  ],
  arms: [
    // Le saloon, la plateforme, le barbier, le toit de l'épicerie, la banque, le shérif, l'hôtel
    { x: 12.75, z: 10.25, slot: 2 },
    { x: 51.25, z: 29.25, slot: 2 },
    { x: 54.25, z: 9.75, slot: 3 },
    { x: 5.25, z: 7.25, level: 1, slot: 4 },
    { x: 32.25, z: 5.75, slot: 5 },
    { x: 18.25, z: 30.25, slot: 5 },
    { x: 44.25, z: 26.25, level: 1, slot: 4 },
  ],
  kits: [
    { x: 24.25, z: 21.25, gives: "health" },
    { x: 9.75, z: 29.25, gives: "health" },
    { x: 40.25, z: 6.25, gives: "health" },
    { x: 41.25, z: 26.25, gives: "health" },
    { x: 53.25, z: 2.25, gives: "health" },
    { x: 5.25, z: 5.25, gives: "health" },
    { x: 33.25, z: 27.25, gives: "armor" },
    { x: 23.75, z: 8.75, gives: "armor" },
    { x: 54.25, z: 18.25, gives: "armor" },
  ],
  areas: [
    { x: 27.75, z: 20.75, rank: 0 },
    { x: 51.75, z: 15.75, rank: 1 },
    { x: 4.75, z: 14.25, rank: 2 },
  ],
  bases: [
    { x: 34.25, z: 2.25, camp: 0 },
    { x: 34.25, z: 33.25, camp: 1 },
  ],
};
