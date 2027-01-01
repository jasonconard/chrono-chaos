import { KARAOKE_WATCH } from "./karaoke-watch";
import type { Shut, StealthPlan } from "./stealth";
import type { Stop } from "./guard";
import type { LensSpot } from "./watchers";

/** Les étages de l'hôtel (m) */
const [R, S] = [3.4, 6.8];

const lists = (text: string) =>
  text.split(" ").map((one) => one.split(",").map(Number));
/** Des arrêts : « x,z x,z » (m) */
const round = (text: string, y = 0): Stop[] =>
  lists(text).map(([x, z]) => ({ x: x!, y, z: z! }));
/** Des fermetures : « x,z,x,z », d'un bord à l'autre (m) */
const shut = (kind: Shut["kind"], text: string, y = 0): Shut[] =>
  lists(text).map(([ax, az, bx, bz]) => ({
    ...{ kind, y },
    ...{ from: [ax!, az!], to: [bx!, bz!] },
  }));

/** Une caméra : x, y, z et son mur dans le dos (rad), ses deux caps, son étage */
const lens = (
  [x, y, z, yaw]: readonly [number, number, number, number],
  turns: LensSpot["turns"],
  floor = 0,
): LensSpot => ({ x, y, z, yaw, turns, floor });

/**
 * De la ruelle nord au coffre du patron, à Karaoké-chō. Le plan se dessine avec
 * tools/plan-infiltration.mjs.
 */
export const KARAOKE_STEALTH: StealthPlan = {
  kind: "stealth",
  // (à l'abri dans la ruelle de côté : on a le temps de regarder)
  start: { x: -21.8, y: 0, z: -12.5, yaw: 0 },
  goal: { x: 19.5, y: S, z: 11.9 },
  shuts: [
    // (les ruelles et la cour, puis l'accueil et les cabines : on voit au travers)
    ...shut("grille", "-22.9,-10,-20.6,-10 -7.1,-20.1,-7.1,-18.6"),
    ...shut("grille", "-1.7,-20.1,-1.7,-18.6 12.1,-9,14.4,-9"),
    ...shut("grille", "-14.4,13.6,-12.1,13.6 -22,13.6,-19.5,13.6"),
    ...shut("grille", "20.6,13.6,22.9,13.6 -1,15.1,0.6,15.1 1,18.2,4,18.2"),
    ...shut("grille", "11.4,5.4,11.4,11.8"),
    ...shut("grille", "10.1,14.9,10.1,18 18.3,14.9,18.3,18", R),
    ...shut("grille", "6.4,15.1,8,15.1 4.2,16,4.2,17.6", R),
    // (tombé dans la ruelle sud, on remonte par le même escalier, jamais aux toits)
    ...shut("grille", "1.2,18.5,1.2,20.1"),
    ...shut(
      "grille",
      "6.4,10.3,8,10.3 4.5,10.4,6.1,10.4 20.5,18.2,22.1,18.2",
      S,
    ),
    // (les façades de l'avenue)
    ...shut("curtain", "-19.8,-5.2,-18,-5.2 -17.4,-5.2,-15.6,-5.2"),
    ...shut("curtain", "-15,-5.2,-12.6,-5.2 -10.6,-5.2,-8.6,-5.2"),
    ...shut("curtain", "0.4,-5.2,2.2,-5.2 3,-5.2,6.4,-5.2 7.4,-5.2,9.4,-5.2"),
    ...shut("curtain", "8.6,5.2,10.6,5.2"),
    // (les entrées de service)
    ...shut("door", "-20.4,-9.4,-20.4,-7.8 -16.6,-18.4,-15,-18.4"),
    ...shut("door", "-4.2,-9.8,-4.2,-8.2 -0.8,-17.6,-0.8,-16"),
    ...shut("door", "6.6,-18.4,8.2,-18.4 11.8,-11.6,11.8,-10"),
    ...shut("door", "-8.2,18.4,-6.6,18.4 4.2,8.2,4.2,9.8 15,18.4,16.6,18.4"),
  ],
  cans: [
    ...round("-17.6,-19.6 -2.6,-15 -7.6,-4.6 9.8,3.8 21,-10 16.6,6.4 11,16.8"),
    ...round("9.2,9 16.8,11.4", R),
    ...round("17.4,16.4", S),
  ],
  // (au bout du détour, sous la caméra de la cour)
  gun: { x: 19, y: 0, z: -15.5 },
  // (la cour, sur le détour ; le bas de l'escalier de l'hôtel ; au-dessus du coffre)
  lenses: [
    lens([21.95, 2.9, -12, Math.PI / 2], [0.35, 2.75]),
    // (elle regarde longtemps l'accueil : on a le temps de sortir des bains)
    lens([4.42, 2.7, 6.4, -Math.PI / 2], [-0.9, -2.5]),
    lens([20.08, S + 2.4, 13.2, Math.PI / 2], [0.7, 2.45], S),
  ],
  stages: [
    {
      ...{ name: "Ruelle nord", min: [-24, -1, -23], max: [24, 3, -5.4] },
      next: { x: -2.4, y: 0, z: -5 },
    },
    {
      ...{ name: "L’avenue", min: [-29, -1, -5.4], max: [29, 3, 5.2] },
      next: { x: 16.5, y: 0, z: 5.2 },
    },
    {
      ...{ name: "L’hôtel", min: [4.2, -1, 5.2], max: [20.6, 2.4, 18.6] },
      next: { x: 5.2, y: 0, z: 11 },
    },
    {
      ...{ name: "Les cabines", min: [4, 2.4, 5], max: [23, 5.8, 21] },
      next: { x: 12.6, y: R, z: 18.6 },
    },
    {
      ...{ name: "Le coffre", min: [4, 5.8, 5], max: [23, 9.5, 21] },
      next: { x: 19.5, y: S, z: 11.9 },
    },
  ],
  watch: {
    ...KARAOKE_WATCH,
    // (celui des bains, et le chef, au bureau)
    helmets: [4, 6],
    rounds: [
      // (il tourne longtemps le dos à la ruelle : on apprend à venir derrière lui)
      [
        { x: -8, y: 0, z: -20.9, yaw: -Math.PI / 2, wait: 16 },
        { x: -12, y: 0, z: -20.9, wait: 1.5 },
      ],
      ...KARAOKE_WATCH.rounds,
      // (derrière le comptoir : un œil sur l'entrée, puis le nez dans ses clés)
      [
        { x: 13.5, y: 0, z: 10.2, yaw: 0, wait: 4 },
        { x: 12.7, y: 0, z: 10.4, yaw: Math.PI, wait: 12, rapt: true },
      ],
      // (les deux suivants s'attardent dos au passage, absorbés : c'est le moment)
      [
        ...round("17.6,13.2 11.6,13.2 11.6,16.6"),
        { x: 17.6, y: 0, z: 16.6, yaw: -Math.PI / 2, wait: 12, rapt: true },
      ],
      [
        ...round("18.8,11.3", R),
        { x: 18.8, y: R, z: 6.6, yaw: -Math.PI / 2, wait: 8, rapt: true },
        ...round("9.4,6.6 9.4,11.3", R),
      ],
      round("16.4,14.2 10,14.2 10,7 18.6,7 18.6,10.2", S),
    ],
  },
};
