import type { Blueprint, Cut, Joint, Thing } from "./blueprint";
import { laid } from "./era-parts";
import { LOTS } from "./lot-list";
import { cuts, many } from "./sample-parts";

/** Un ensemble de n'importe quel univers, son coin nord-ouest là, après des quarts de tour */
const lot = (
  id: string,
  x: number,
  z: number,
  quarters = 0,
  level = 0,
): readonly Thing[] => laid(LOTS, id, [x, z], quarters, level);
/** Ce mur-là, sur tant de cases */
const run = (kind: Joint, at: number, long: number): Cut => ({
  ...{ at, kind, long },
});
const under = { level: -1 } as const;
const upstairs = { level: 1 } as const;

/**
 * Sept mondes autour d'un rond-point, et personne n'a la priorité : au nord des bureaux sur
 * un saloon, un bunker sur une salle de banquet, un bar clandestin sur une bibliothèque ;
 * au sud un vaisseau et un garage ; à l'est un ramen qui n'a pas trouvé Tokyo ; dessous, une grotte de la cave au cachot.
 */
export const ROND_POINT: Blueprint = {
  ...{ version: 1, name: "Rond-point des Siècles" },
  halls: [
    // Au nord, trois maisons mitoyennes, et ce qui leur est tombé dessus
    {
      ...{ x: 5, z: 5, w: 10, d: 10, dress: "saloon" },
      walls: {
        s: [...cuts("glass", 2), ...cuts("swing", 5), ...cuts("glass", 8)],
        ...{ w: cuts("window", 3), e: cuts("arch", 6) },
      },
    },
    {
      ...{ x: 5, z: 5, w: 10, d: 10, ...upstairs, dress: "tower/office" },
      walls: {
        ...{ s: cuts("curtain", 3, 6), w: cuts("window", 4) },
        e: cuts("door", 3),
      },
    },
    {
      ...{ x: 15, z: 5, w: 10, d: 10, dress: "castle/hall" },
      finish: { facade: "castle/mossy" },
      walls: { s: cuts("arch", 4), n: cuts("door", 4), e: cuts("arch", 8) },
    },
    {
      ...{ x: 15, z: 5, w: 10, d: 10, ...upstairs, dress: "planet/command" },
      walls: { s: cuts("window", 1, 7), n: "wall", e: cuts("door", 5) },
    },
    {
      ...{ x: 25, z: 5, w: 10, d: 10, dress: "manor/library" },
      walls: {
        ...{ s: [...cuts("window", 1), ...cuts("door", 5)] },
        ...{ n: "wall", e: cuts("window", 8) },
      },
    },
    {
      ...{ x: 25, z: 5, w: 10, d: 10, ...upstairs, dress: "alley/speakeasy" },
      finish: { facade: "alley/brick2" },
      walls: { s: cuts("window", 2, 6), n: "wall", e: cuts("window", 8) },
    },
    // Au sud, le vaisseau et son trou, puis le garage sous son toit à parapet
    {
      ...{ x: 5, z: 26, w: 11, d: 9, dress: "planet/hull" },
      walls: {
        n: [run("wall", 0, 4), run("none", 4, 3), run("wall", 7, 4)],
        ...{ s: cuts("curtain", 4), w: "wall", e: cuts("door", 6) },
      },
    },
    {
      ...{ x: 26, z: 26, w: 9, d: 10, dress: "alley/garage" },
      ...{ top: "terrace", rim: "parapet" },
      walls: {
        ...{ n: cuts("arch", 3), w: cuts("door", 8), s: cuts("door", 3) },
        e: cuts("window", 3),
      },
    },
    // À l'est, le ramen
    {
      ...{ x: 39, z: 13, w: 7, d: 9, dress: "karaoke/ramen" },
      walls: {
        ...{ w: [...cuts("swing", 6), ...cuts("window", 2)], n: "wall" },
        ...{ s: cuts("swing", 3), e: cuts("window", 5) },
      },
    },
    // Dessous : la cave du banquet, la grotte, et le cachot sous le garage
    {
      ...{ x: 15, z: 5, w: 10, d: 10, ...under, dress: "alley/cellar" },
      walls: { e: cuts("arch", 0, 8) },
    },
    {
      ...{ x: 25, z: 5, w: 10, d: 10, ...under, dress: "planet/cave" },
      walls: { s: [run("none", 3, 4)] },
    },
    { ...{ x: 28, z: 15, w: 4, d: 11, ...under, dress: "planet/cave" } },
    {
      ...{ x: 26, z: 26, w: 9, d: 10, ...under, dress: "castle/jail" },
      walls: { n: cuts("arch", 3) },
    },
  ],
  flights: [
    { x: 5, z: 7, to: "n" },
    { x: 33, z: 7, to: "n" },
    { x: 33, z: 28, to: "n" },
    { x: 23, z: 7, level: -1, to: "s" },
    { x: 26, z: 28, level: -1, to: "s" },
  ],
  things: [
    // Le saloon, et les bureaux au-dessus
    ...[...lot("coin-bar", 8, 5), ...lot("table-jeu", 9, 10)],
    ...many("lustre-roue", [10.6, 10, 2.52]),
    ...[
      ...lot("tower/cloisons", 8, 9, 0, 1),
      ...lot("tower/pause", 8.4, 5, 0, 1),
    ],
    ...many("tower/plafonnier", [9, 8, 3.4, 0, 1], [12.6, 11.4, 3.4, 0, 1]),
    // Le banquet, et le plan de bataille au-dessus
    ...lot("castle/banquet", 16.4, 8),
    ...many("castle/lustre", [19, 10, 3.4]),
    ...many("castle/armure-calecon", [15.8, 5.8]),
    ...lot("planet/bataille", 17, 5, 0, 1),
    ...many(
      "planet/lampe-cage",
      [17.4, 8, 3.4, 0, 1],
      [22.6, 8, 3.4, 0, 1],
      [17.4, 12.4, 3.4, 0, 1],
      [22.6, 12.4, 3.4, 0, 1],
    ),
    // La bibliothèque, et le bar clandestin au-dessus
    ...lot("manor/cheminee", 26, 5),
    ...many("manor/lustre", [29.4, 10.6, 3.4]),
    ...[
      ...lot("alley/jazz", 25.4, 5, 0, 1),
      ...lot("alley/souper", 28, 10.4, 0, 1),
    ],
    ...many(
      "alley/suspension",
      [28, 9.4, 3.4, 0, 1],
      [31.4, 9.4, 3.4, 0, 1],
      [30, 13, 3.4, 0, 1],
    ),
    // Le vaisseau, le garage
    ...lot("planet/reacteur", 7.6, 28.4),
    ...many(
      "planet/lampe-alien",
      [7.4, 28.6, 3.4],
      [13.6, 28.6, 3.4],
      [7.4, 32.6, 3.4],
      [13.6, 32.6, 3.4],
    ),
    ...many("alley/berline", [30.6, 31.4, 0, 90]),
    ...many("alley/suspension", [29, 28, 3.4], [31.6, 34, 3.4]),
    ...many("alley/caisses", [29.4, 33.6, 0, 0, 1]),
    ...many("castle/longue-vue", [27, 27.2, 0, 0, 1]),
    ...many("alley/reverbere", [27, 35, 0, 0, 1]),
    // Le ramen, son enseigne vers le rond-point, et son taxi
    ...lot("karaoke/ramen", 39.5, 13),
    ...many(
      "karaoke/lanterne",
      [41, 17.4, 3.4],
      [44, 17.4, 3.4],
      [42.5, 20, 3.4],
    ),
    ...many("karaoke/enseigne-ramen", [38.825, 18, 2.75, 270]),
    ...many("karaoke/taxi", [41.6, 26.4, 0, 12]),
    ...many("karaoke/lampadaire", [38, 23.4, 0, 90]),
    // Dessous
    ...lot("alley/alambic", 15.4, 5, 0, -1),
    ...many("alley/suspension", [18, 10.4, 3.4, 0, -1], [21.4, 13, 3.4, 0, -1]),
    ...many(
      "planet/cristaux",
      [26.2, 13.8, 0, 0, -1],
      [33.8, 6.2, 0, 90, -1],
      [29.4, 8.6, 0, 0, -1],
      [31, 20.4, 0, 0, -1],
    ),
    ...many("planet/tuyaux", [33.6, 11.4, 0, 0, -1]),
    ...many("castle/torche", [31.4, 26.249, 2.1, 0, -1]),
    ...many("castle/torche", [31.4, 35.751, 2.1, 180, -1]),
    ...many("castle/torche", [34.751, 31, 2.1, 270, -1]),
    ...lot("castle/cachot", 31.6, 26.4, 0, -1),
    // Le rond-point : la fontaine au milieu, et ceux qui n'ont pas cédé le passage
    ...many("castle/fontaine", [20.5, 20.5]),
    ...many("diligence", [11.6, 20.4, 0, 20]),
    ...many("alley/kiosque", [29.4, 20.4, 0, 90]),
    ...many(
      "tower/cone",
      [17.6, 18.4],
      [23.4, 18.4],
      [17.6, 22.8],
      [23.4, 22.8],
    ),
    ...many("planet/oeil-mort", [20.6, 29.6, 0, 30]),
    ...lot("planet/plage", 17.6, 32),
    ...lot("manor/tombes", 33, 17, 1),
    ...many("alley/reverbere", [16.4, 16.6], [25.4, 24.6], [2, 23]),
    ...many("planet/projecteur", [17, 26.6], [38, 27]),
    ...many("castle/pilori", [5, 18]),
    ...many("tower/toilettes-chantier", [2, 12]),
    ...many("tower/photocopieuse", [24.6, 28.4, 0, 40]),
    ...many("castle/fagot", [12, 2.4]),
    ...many("planet/herisson", [21, 2.2], [37.6, 12.4]),
    ...many("planet/crane", [2.6, 31.4, 0, 90]),
    ...many("cactus", [31, 2], [2, 3], [38, 36]),
  ],
  ground: { x: 0, z: 0, w: 48, d: 38 },
  mood: {
    ...{ hour: "day", horizon: "town" },
    ...{ tune: "planet", air: "town", arms: "planet" },
  },
  spawns: [
    { x: 8, z: 2 },
    { x: 34, z: 2.4 },
    { x: 2, z: 27.4 },
    { x: 38, z: 33 },
    { x: 14.4, z: 24.4 },
    { x: 36.8, z: 8 },
    { x: 11, z: 36.6 },
    { x: 30, z: 23.6, level: -1 },
  ],
  arms: [
    { x: 19.4, z: 12.6, level: 1, slot: 5 },
    { x: 12.4, z: 13.6, level: 1, slot: 3 },
    { x: 27, z: 13.4, level: 1, slot: 4 },
    { x: 30, z: 30, level: 1, slot: 2 },
    { x: 30, z: 13, level: -1, slot: 5 },
    { x: 30.4, z: 32, level: -1, slot: 3 },
    { x: 8.4, z: 12.6, slot: 2 },
    { x: 21, z: 13, slot: 3 },
    { x: 14.4, z: 31, slot: 4 },
    { x: 30, z: 35, slot: 5 },
    { x: 20.4, z: 24.6, slot: 4 },
  ],
  kits: [
    { x: 21.6, z: 6.6, level: 1, gives: "armor" },
    { x: 19.6, z: 13.4, level: -1, gives: "health" },
    { x: 27.4, z: 11.6, gives: "health" },
    { x: 6.6, z: 31, gives: "armor" },
    { x: 32, z: 28, level: 1, gives: "health" },
    { x: 24.6, z: 16.8, gives: "health" },
  ],
  areas: [
    { x: 20.4, z: 17.4, rank: 0 },
    { x: 20.4, z: 27, rank: 1 },
    { x: 29.4, z: 24, rank: 2 },
  ],
  bases: [
    { x: 3, z: 7, camp: 0 },
    { x: 37.4, z: 30, camp: 1 },
  ],
};
