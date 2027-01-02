import type { Blueprint, Hall } from "./blueprint";
import { moved } from "./contents";
import { leant, room, thing } from "./karaoke-parts";
import { KARAOKE_MODULES } from "./modules-karaoke";
import { cuts } from "./sample-parts";
import { type Stamp, turned } from "./stamp";

const on = (level: number) => ({ level }) as const;

/** Une salle toute faite, son coin nord-ouest là ; `flip` : elle regarde le nord */
function put(id: string, x: number, z: number, flip = false, level = 0): Stamp {
  const { stamp } = KARAOKE_MODULES.find((one) => one.id === `karaoke/${id}`)!;
  const one = flip ? turned(turned(stamp)) : stamp;
  const by = <T extends { x: number; z: number; level?: number }>(it: T): T => {
    const up = (it.level ?? 0) + level;
    const there = { ...it, x: it.x + x, z: it.z + z };
    return up ? { ...there, level: up } : there;
  };
  return {
    ...{ ...one, halls: one.halls.map(by), flights: one.flights?.map(by) },
    ...moved(one, (i, j) => [i + x, j + z], level),
  };
}

/** L'hôtel est au premier : pas de porte sur le vide, une sortie de secours derrière */
const upstairs = (hall: Hall): Hall =>
  hall.w === 4
    ? {
        ...hall,
        walls: { ...hall.walls, s: cuts("window", 1), n: cuts("swing", 1) },
      }
    : hall;

const HOTEL = put("capsules", 33, 11, false, 1);
const PARTS: readonly Stamp[] = [
  // Au nord : les jeux, la ruelle, le bar, et la supérette sous l'hôtel
  ...[put("jeux", 2, 8), put("ruelle", 16, 5), put("bar", 22, 9)],
  ...[put("superette", 32, 11), put("cour", 45, 11)],
  { ...HOTEL, halls: HOTEL.halls.map(upstairs) },
  // Au sud : la grande salle, les sushis, les bains, et le ramen
  ...[put("scene", 2, 27, true), put("sushis", 18, 27, true)],
  ...[put("bains", 29, 27, true), put("ramen", 43, 27, true)],
];
const all = <T>(read: (one: Stamp) => readonly T[] | undefined): T[] =>
  PARTS.flatMap((one) => read(one) ?? []);

/**
 * Le quartier de la Fausse-Note : une avenue entre deux rangées de commerces, l'hôtel
 * capsule au-dessus de la supérette, et une passerelle qui y mène depuis le bar.
 */
export const FAUSSE_NOTE: Blueprint = {
  ...{ version: 1, name: "Rue de la Fausse-Note" },
  halls: [
    ...all(({ halls }) => halls),
    // Du premier du bar à l'hôtel, puis l'escalier de secours, derrière
    room([30, 14, 3, 2], "roof", {
      ...{ ...on(1), top: "open", walls: { n: "rail", s: "rail" } },
    }),
    room([41, 9, 4, 2], "roof", {
      ...{ ...on(1), top: "open", walls: { n: "rail", e: "rail" } },
    }),
  ],
  flights: [...all(({ flights }) => flights), { x: 35, z: 9, to: "e" }],
  signs: all(({ signs }) => signs),
  things: [
    ...all(({ things }) => things),
    // L'avenue : de quoi s'abriter, et de quoi lire l'heure qu'il est
    ...[thing("taxi", 12, 21.4), thing("sportive", 38.6, 23.8, { turn: 180 })],
    ...[thing("kiosque", 45.4, 25.8, { turn: 180 }), thing("bac", 20, 25.8)],
    ...[thing("bac", 32, 20.2), leant("distributeurs", "s", 27, 39.4)],
    ...[thing("echoppe", 5.4, 24.6), thing("flaque", 16, 23.6)],
    ...[thing("flaque", 33.4, 23), thing("plaque-egout", 22, 21.6)],
    ...[4, 18.8, 31, 43.4].map((x) => thing("lampadaire", x, 19.8)),
    ...[10, 23.4, 35.4, 50].map((x) =>
      thing("lampadaire", x, 26.2, { turn: 180 }),
    ),
    ...[thing("cones", 15, 22.2), thing("chat", 24.4, 24.2, { turn: 40 })],
    // Les arrière-cours
    ...[thing("benne", 8, 3), thing("casiers", 13, 6.6)],
    ...[thing("citerne", 27.4, 4.6), thing("casiers", 33.6, 6.4)],
    ...[thing("benne", 49.6, 6), thing("clim", 40, 4)],
    ...[thing("lampadaire", 5, 6), thing("lampadaire", 20, 2.4)],
    ...[thing("lampadaire", 31, 7.4), thing("lampadaire", 46.4, 8.4)],
    ...[thing("casiers", 22.4, 39.6), thing("clim", 33, 39)],
    ...[thing("bambou", 12.6, 40.6), thing("benne", 47.6, 38.4)],
    ...[thing("lampadaire", 17.2, 38), thing("lampadaire", 28, 37.6)],
    ...[thing("lampadaire", 41.4, 37), thing("pots", 19, 37)],
    // Les murs aussi ont des choses à dire
    ...[leant("affiche-metro", "s", 11, 38), leant("tag-faim", "s", 8, 13)],
    ...[leant("volet", "s", 9, 26), leant("neon-vert", "s", 9, 24)],
  ],
  ground: { x: 0, z: 0, w: 55, d: 43 },
  edges: { n: "wall", s: "wall", w: "wall", e: "wall" },
  mood: {
    ...{ hour: "night", weather: "rain", horizon: "avenue" },
    ...{ tune: "karaoke", air: "karaoke", arms: "karaoke" },
  },
  spawns: [
    { x: 22.4, z: 24.4 },
    { x: 1.4, z: 21.4 },
    { x: 52.4, z: 23 },
    { x: 1.4, z: 1.6 },
    { x: 52.4, z: 1.6 },
    { x: 1.4, z: 41.4 },
    { x: 52.4, z: 41.4 },
    { x: 25, z: 1.6 },
    { x: 26, z: 41.4 },
  ],
  arms: [
    // (la meilleure est au fond de l'hôtel, et deux chemins y mènent)
    { x: 42.6, z: 15, level: 1, slot: 5 },
    { x: 9, z: 14.4, level: 1, slot: 4 },
    { x: 26.6, z: 14.6, level: 1, slot: 3 },
    { x: 9, z: 28.4, level: 1, slot: 5 },
    { x: 18.6, z: 6.6, level: 1, slot: 4 },
    { x: 28.4, z: 22, slot: 2 },
    { x: 9, z: 16.4, slot: 3 },
    { x: 37, z: 16.6, slot: 2 },
    { x: 9, z: 30.4, slot: 4 },
    { x: 22.4, z: 32.4, slot: 5 },
    { x: 34.6, z: 29.6, slot: 3 },
    { x: 50, z: 29.4, slot: 2 },
  ],
  kits: [
    { x: 31, z: 12.4, gives: "health" },
    { x: 7, z: 9.6, level: 1, gives: "health" },
    { x: 37, z: 15, level: 1, gives: "armor" },
    { x: 17, z: 33, gives: "health" },
    { x: 42, z: 32, gives: "health" },
    { x: 19.4, z: 15.6, gives: "armor" },
    { x: 50.4, z: 15.4, gives: "health" },
  ],
  areas: [
    { x: 23, z: 22.6, rank: 0 },
    { x: 12.4, z: 14, level: 1, rank: 1 },
    { x: 35.4, z: 32, rank: 2 },
  ],
  bases: [
    { x: 3.4, z: 4.4, camp: 0 },
    { x: 50.4, z: 38, camp: 1 },
  ],
};
