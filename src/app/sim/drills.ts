import type { DrillPlan, Place } from "./drill";
import { KARAOKE_STEALTH } from "./karaoke-stealth";
import type { PropKind } from "./props";
import type { Spot } from "./room";

const from = (x: number, y: number, z: number, yaw = 0): Spot => ({
  ...{ x, y, z, yaw },
});
/** Des points à la suite : x, y et z, trois par trois */
const places = (all: readonly number[]): Place[] =>
  Array.from({ length: all.length / 3 }, (_, i) => ({
    ...{ x: all[i * 3]!, y: all[i * 3 + 1]!, z: all[i * 3 + 2]! },
  }));
const extras = (all: Readonly<Partial<Record<PropKind, readonly number[]>>>) =>
  (Object.entries(all) as [PropKind, readonly number[]][]).flatMap(
    ([kind, points]) => places(points).map((spot) => ({ kind, ...spot })),
  );

/**
 * Les défis, posés sur les cartes. Les points se posent d'eux-mêmes sur le sol ou la
 * table d'en dessous ; drills.spec.ts vérifie qu'on les voit et qu'on y arrive.
 */
export const DRILLS = {
  /** Au milieu de la grand-rue, dos au saloon */
  "stand-ville": {
    ...{ kind: "range", start: from(3.25, 0.2, -4.75, 3.93), stay: [3, 1.7] },
    spots: places([
      3.75, 0, 1.25, 2.75, 0, 8.25, 24.25, 0, -5.75, 8.75, 0.35, -0.75, 11.25,
      0, 14.75, 20.75, 3.8, 5.75, 9.25, 0.2, -4.25, 7.25, 0.35, 1.75, 22.75, 0,
      2.25, 3.25, 0, 16.75, 13.75, 0, 8.25, 13.25, 0, -0.75, 17.25, 0, 4.25,
      17.75, 0, -2.75, 7.25, 0, 7.25,
    ]),
  },
  /** Dans la cour, face à la terrasse et aux remparts */
  "stand-chateau": {
    ...{ kind: "range", start: from(5.25, 0, 6.75, 1.18), stay: [4.2, 2.6] },
    spots: places([
      -0.25, 0, 9.25, -16.25, 3.8, -0.75, -2.75, 0, -0.25, -14.75, 3.8, 14.75,
      -3.75, 0, 5.75, -16.75, 0, 9.75, 2.25, 0, -0.75, -12.25, 3.6, 7.25,
      -10.75, 0, 0.25, -9.25, 0, 12.25, -4.75, 0, 8.25, 1.25, 0, 1.25, -11.25,
      0, 6.25, -1.25, 0, -6.75,
    ]),
  },
  /** Sur la chaussée, face au carrefour */
  "stand-alley": {
    ...{ kind: "range", start: from(3.25, -0.15, 3.75, 5.5), stay: [2.6, 1.4] },
    spots: places([
      7.25, -0.15, -0.75, 24.75, 0, 4.25, 2.75, -0.15, -11.25, 9.25, -0.15,
      2.25, 15.75, 0, -15.25, 7.25, 0, -7.25, 21.25, -0.15, -2.75, 13.25, 0,
      4.25, 10.75, -0.15, -0.75, 11.25, -0.19, -9.25, 12.25, 0, -4.25, 15.75,
      -0.15, 1.25, 4.75, -0.15, -16.25, 8.25, 0, -5.75,
    ]),
  },
  /** Du haut du plateau, face à l'arche */
  "stand-planete": {
    ...{
      kind: "range",
      start: from(-13.75, 2.6, -18.25, 3.93),
      stay: [3, 1.8],
    },
    spots: places([
      -7.75, 2.6, -17.25, -14.25, 0, -1.25, -1.75, 5.2, -3.25, 4.25, 0, -7.75,
      -9.25, 0.12, -10.75, -0.75, 5.2, -11.75, -0.25, 0, -0.25, 2.75, 3.51,
      -19.25, -12.75, 0, -11.75, -5.25, 0, -10.25, -0.25, 5.2, -15.75, -9.75, 0,
      -5.25, 2.25, 5.2, -6.25, 3.25, 0, -12.75, -9.25, 0, 3.75,
    ]),
  },
  /** Au milieu de l'avenue, face à la passerelle des enseignes */
  "stand-karaoke": {
    ...{ kind: "range", start: from(11.25, -0.12, 0.25, 2), stay: [2.6, 1.4] },
    spots: places([
      6.25, -0.12, -0.75, 9.25, 0, 14.25, -8.25, 10.2, 4.25, 5.75, 0, 4.25,
      -13.25, -0.12, 1.25, -10.75, 6.8, -4.75, 6.25, -0.12, 1.25, -4.75, 0,
      6.75, 8.25, 0, 6.25, -3.25, 0, -5.75, -8.25, 10.2, -2.75, 6.25, -0.12,
      -2.75, -2.25, -0.12, 0.25, -9.25, 0, -3.75, 10.25, 0, 6.25,
    ]),
  },
  saloon: {
    ...{ kind: "smash", start: from(-6.2, 0.2, -7.6, 0.4) },
    ...{ min: [-13, 0, -15], max: [-1, 3.2, -7] },
    extras: extras({
      bottle: [
        -11.25, 1.7, -10.25, -9.25, 1.7, -10.1, -7.5, 1.7, -9.9, -10.4, 1.5,
        -7.8, -5, 1.5, -9.4, -3.75, 1.5, -7.9,
      ],
      jug: [
        -7, 1.7, -10.25, -8, 1.7, -10.25, -5.1, 1.5, -10.25, -3.5, 1.5, -7.6,
      ],
    }),
  },
  cuisines: {
    ...{ kind: "smash", start: from(-12.2, 0, -4.2, 1.57) },
    ...{ min: [-19, -0.1, -7.4], max: [-10, 3, -1.8] },
    extras: extras({
      melon: [-15.5, 1.4, -5.6, -13.6, 1.4, -2.25],
      jug: [
        -16.3, 1.4, -5.5, -14.9, 1.4, -6.2, -18, 1.4, -2.25, -14.2, 1.4, -2.25,
      ],
      bottle: [
        -16.4, 1.4, -6.2, -14.8, 1.4, -5.5, -15.7, 1.4, -2.25, -15.2, 1.4,
        -2.25, -14.7, 1.4, -2.25, -11.75, 1.5, -6.3,
      ],
      vase: [-11.75, 1.5, -6.9, -12, 0.5, -3],
    }),
  },
  bureaux: {
    ...{ kind: "smash", start: from(-7.75, 3.6, 13.25, -1.57) },
    ...{ min: [-8, 3.6, 9.4], max: [11.5, 7, 15.1] },
    extras: extras({
      lamp: [
        -5, 5.2, 12, 2.25, 5.2, 12.25, 9, 5.2, 12, -3.25, 5.2, 10.5, 3.5, 5.2,
        10.75,
      ],
      vase: [-7, 5.2, 10.5, 0, 5.2, 10.5, 7, 5.2, 10.5],
      plant: [-3, 4.4, 13, 5, 4.4, 13, 10.4, 4.4, 13],
    }),
  },
  "salle-a-manger": {
    ...{ kind: "smash", start: from(-16, 0, 0.6, 0) },
    ...{ min: [-23, 0, -9], max: [-9, 3, 1.5] },
    extras: extras({
      bottle: [
        -21, 1.4, -1.4, -18.6, 1.4, -2.5, -15.5, 1.4, -1.4, -13.8, 1.4, -2.7,
        -12, 1.4, -1.5,
      ],
      vase: [-20.4, 1.4, -2.4, -11.8, 1.4, -2.4, -15.5, 1.5, -7.25],
      melon: [-18.2, 1.4, -1.4, -14.2, 1.4, -1.3],
      lamp: [-17.2, 1.4, -2.7, -17, 1.5, -7.25],
      jug: [-15.4, 1.4, -2.7, -21.4, 1.4, -2.6],
    }),
  },
  /** Le bar de six places, au-dessus des sushis */
  comptoir: {
    ...{ kind: "smash", start: from(8.2, 6.8, -11.6, 0.5) },
    ...{ min: [1, 6.8, -18.2], max: [11.6, 10, -6] },
    extras: extras({
      bottle: [6, 8, -14.6, 7.2, 8, -14.6, 9.8, 8, -8.8],
      vase: [8.4, 8, -14.6, 5.7, 8, -8.7],
      jug: [5.3, 8, -14.6],
    }),
  },
  toits: {
    ...{ kind: "race", start: from(-18, 0, -2, 0.5) },
    rings: places([
      -21, 1.2, -6.5, -20, 2.4, -11.5, -13, 0, -5, -6, 3.8, -13, -4, 3.8, -5.5,
      3.5, 4.5, -12.5, 8, 0, -4, 15, 0, 2, 19.5, 3.8, 9, 22, 0, 13, 28, 2, 11,
    ]),
  },
  remparts: {
    ...{ kind: "race", start: from(-4, 0, 3, 1.57) },
    rings: places([
      -13, 1.5, 0.5, -17, 3.8, -5, -20.3, 3.8, -11, -14, 3.8, -15.5, 1, 3.8,
      -15.5, 14, 3.8, -15.5, 20, 3.8, -6, 19.6, 3.8, 7, 12, 3.8, 14.7, 0, 3.8,
      14.7, -9, 1.8, 13.5, 0, 0, 6,
    ]),
  },
  ravin: {
    ...{ kind: "race", start: from(-41, 0, 13, 4.7) },
    rings: places([
      -34, -1, 17, -26, -3, 16.5, -14, -3, 17.5, -9, -3, 21, -1, -3, 17.5, 10,
      -3, 16, 18, -3, 17.5, 29, -3, 15, 32, 0, 11, 25, 0, 6, 37, 3.8, 0,
    ]),
  },
  "cave-au-grenier": {
    ...{ kind: "race", start: from(-22, -3.4, -11.5, 4.7) },
    rings: places([
      -10, -3.4, -10.5, 6, -3.4, -10.5, 15, -3.4, -15, 24, -3.4, -8, 24, -1,
      0.5, 16, 0, -1, 0, 0, -2, -7, 1.8, -4.5, -7, 3.8, -11.5, -20, 3.8, -11.5,
      -20, 3.8, -4, 5, 3.8, -11.5, 20, 3.8, -11.5, 15, 3.8, 1,
    ]),
  },
  /** De l'avenue aux toits, par-dessus le monstre, et retour avant le dernier métro */
  "dernier-metro": {
    ...{ kind: "race", start: from(-24, 0, -2, 4.7) },
    rings: places([
      -16.5, 0, -8.5, -6, 0, -15, -6, 3.4, -10, -12.5, 6.8, -10, -8.4, 10.2,
      -12, -8.4, 10.2, 0, -8, 10.2, 12, -2.5, 10.2, 16.8, 3, 10.2, 12, 2.5, 6.8,
      8, 2.5, 3.4, 8, 8.4, 0, 7, 20.75, 0, 9,
    ]),
  },
  /** De la ruelle au coffre du patron, sans se faire voir (stealth.ts) */
  "coffre-du-patron": KARAOKE_STEALTH,
} as const satisfies Readonly<Record<string, DrillPlan>>;

export type DrillId = keyof typeof DRILLS;
