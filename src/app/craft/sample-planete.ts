import type { Blueprint, Cut, Joint, Thing } from "./blueprint";
import { board, leant, lot, pendant, room, thing } from "./planet-parts";
import { cuts } from "./sample-parts";

type Spots = readonly (readonly [x: number, z: number])[];

const on = (level: number) => ({ level }) as const;
/** Ce mur-là, sur tant de cases */
const run = (kind: Joint, at: number, long: number): Cut => ({
  ...{ at, kind, long },
});
/** Une ampoule grillagée à chacun de ces endroits ; dans le vaisseau, une glande */
const lamps = (level: number, ...spots: Spots): Thing[] =>
  spots.map(([x, z]) => pendant("lampe-cage", x, z, level));
const glands = (level: number, ...spots: Spots): Thing[] =>
  spots.map(([x, z]) => pendant("lampe-alien", x, z, level));
/** Le même objet, couché dans tous les sens */
const strewn = (
  piece: string,
  level: number,
  ...spots: readonly (readonly [x: number, z: number, turn?: number])[]
): Thing[] =>
  spots.map(([x, z, turn = 0]) =>
    thing(piece, x, z, { ...(turn ? { turn } : {}), ...on(level) }),
  );

/** Un toit plat où l'on se bat, derrière ses sacs */
const manned = { top: "terrace", rim: "parapet" } as const;
/** Rien autour : du sable, c'est tout */
const OPEN = { n: "none", s: "none", w: "none", e: "none" } as const;
/** Des roches de quatre mètres, et de quoi passer entre elles */
const ROCKS = {
  finish: { walls: "planet/strata", facade: "planet/strata" },
} as const;

/**
 * Le bunker 12 bis, qui attend la mer ; en face, un vaisseau qui ne l'a pas trouvée non
 * plus. Une tranchée va de l'un à l'autre, et passe par le trou de la coque ; dessous, une
 * grotte fait pareil, et remonte aussi sur la plage.
 */
export const DOUZE_BIS: Blueprint = {
  ...{ version: 1, name: "Bunker 12 bis" },
  halls: [
    // Le bunker : la cantine, le commandement, le poste central, le dortoir, le sas
    room([4, 8, 10, 8], "mess", {
      walls: {
        ...{ n: cuts("window", 8), w: cuts("door", 5) },
        ...{ e: cuts("arch", 5), s: cuts("arch", 4) },
      },
    }),
    room([14, 8, 7, 8], "command", {
      ...manned,
      walls: { n: "wall", e: cuts("window", 1, 5), s: cuts("door", 4) },
    }),
    room([4, 16, 10, 10], "bunker", {
      ...manned,
      walls: { w: cuts("window", 1, 7), e: cuts("arch", 8) },
    }),
    room([4, 26, 8, 7], "dorm", {
      walls: {
        ...{ n: cuts("door", 4), w: cuts("door", 1), e: cuts("door", 0) },
        s: "wall",
      },
    }),
    room([14, 21, 3, 5], "bunker", {
      walls: { n: "wall", e: cuts("door", 1), s: cuts("door", 1) },
    }),
    // L'escalier du dehors, et son palier
    room([12, 26, 2, 10], "slab", { walls: { s: "none", e: "none" } }),
    room([12, 26, 2, 2], "slab", {
      ...{ ...on(1), top: "open" },
      walls: { n: "none", w: "none", e: "rail", s: "none" },
    }),
    // La tranchée, en deux morceaux : on n'y voit pas d'un bout à l'autre
    room([17, 21, 8, 4], "desert", {
      walls: {
        n: [run("parapet", 0, 3), run("none", 3, 2), run("parapet", 5, 3)],
        ...{ s: "parapet", e: [run("none", 0, 2), run("parapet", 2, 2)] },
      },
    }),
    room([25, 19, 8, 4], "desert", {
      walls: {
        s: [run("parapet", 0, 3), run("none", 3, 2), run("parapet", 5, 3)],
        ...{ n: "parapet", w: [run("parapet", 0, 2), run("none", 2, 2)] },
      },
    }),
    // Le vaisseau : la soute et son trou, la passerelle, la couveuse
    room([33, 15, 11, 10], "hull", {
      walls: {
        w: [run("wall", 0, 4), run("none", 4, 3), run("wall", 7, 3)],
        ...{ n: cuts("door", 6), e: cuts("door", 8), s: cuts("door", 0) },
      },
    }),
    room([36, 9, 6, 6], "bridge", {
      top: "flat",
      walls: {
        ...{ n: "curtain", e: cuts("curtain", 3), w: cuts("door", 4) },
      },
    }),
    room([33, 25, 9, 10], "nest", {
      ...{ top: "terrace", rim: "rail" },
      walls: { w: cuts("window", 4), s: cuts("door", 3), e: cuts("door", 8) },
    }),
    // Au-dessus de la soute, les couchettes ; et la couveuse pour balcon
    room([33, 15, 11, 10], "hull", {
      ...{ ...on(1), top: "gable" },
      walls: {
        ...{ w: cuts("curtain", 2, 6), n: cuts("door", 5) },
        ...{ e: cuts("curtain", 4), s: cuts("door", 3) },
      },
    }),
    // Le cratère : de l'ombre, une épave, des cristaux
    room([22, 2, 12, 11], "desert", {
      ...ROCKS,
      walls: {
        n: [run("wall", 0, 7), run("none", 7, 3), run("wall", 10, 2)],
        w: [run("wall", 0, 2), run("none", 2, 3), run("wall", 5, 6)],
        e: [run("wall", 0, 6), run("none", 6, 3), run("wall", 9, 2)],
        s: "none",
      },
    }),
    // (la grotte remonte ici, au bord de la plage)
    room([19, 26, 4, 9], "desert", { walls: OPEN }),
    // Dessous : la réserve, un boyau, la grotte, et ses deux autres bouts
    room([4, 16, 10, 10], "store", {
      ...{ ...on(-1), walls: { e: cuts("arch", 0) } },
    }),
    room([14, 14, 5, 4], "cave", { ...on(-1), walls: { e: "none" } }),

    room([19, 14, 14, 11], "cave", {
      ...{ ...on(-1), walls: { s: [run("none", 0, 5)] } },
    }),
    room([33, 19, 9, 6], "cave", { ...on(-1), walls: { w: "none" } }),
    room([19, 25, 5, 8], "cave", on(-1)),
  ],
  flights: [
    // Le toit du bunker, par dedans et par dehors ; puis les deux du vaisseau
    { x: 4, z: 18, to: "n" },
    { x: 12, z: 28, to: "n" },
    { x: 42, z: 17, to: "n" },
    { x: 40, z: 27, to: "n" },
    // Sous le bunker, sous la soute, et sous la plage
    { x: 12, z: 18, level: -1, to: "s" },
    { x: 35, z: 23, level: -1, to: "e" },
    { x: 20, z: 27, level: -1, to: "s" },
  ],
  gadgets: [{ id: 1, kind: "turret", x: 19.2, z: 12, level: 1, to: "e" }],
  things: [
    // La cantine, le commandement, le poste central, le dortoir
    ...[...lot("cantine", 4, 8), ...lot("bataille", 14.6, 8)],
    ...lamps(0, [6, 10.4], [11.4, 11], [6, 14.6], [12, 14.6]),
    ...lamps(0, [16, 13.4], [19.6, 10]),
    ...[thing("table", 9, 20.6), thing("tabouret", 7.8, 20.6)],
    ...[thing("tabouret", 9.2, 21.8), leant("radio", "s", 26, 7.4)],
    ...lamps(0, [8.9, 18.4], [9, 23.4], [13, 25], [15.5, 23.6]),
    ...lot("dortoir", 4.6, 29, 2),
    ...[leant("trou", "n", 26, 5.6)],
    ...lamps(0, [6.2, 28], [10.2, 29], [6.4, 31.4]),
    // Le toit

    ...strewn("caisse-munitions", 1, [15.4, 9.2], [6.4, 11.2], [9.6, 21, 90]),
    ...strewn("projecteur", 1, [13.2, 16.8], [20.2, 15.2]),
    ...[...strewn("mat", 1, [5, 9.2]), ...strewn("ventilation", 1, [8, 31])],
    // La soute, la passerelle, la couveuse
    ...[...lot("hamac", 33, 15), thing("moteur", 40.6, 20.2)],
    ...strewn("eclats", 0, [34.2, 20.4], [35.4, 19.6, 80], [31.6, 20, 40]),
    ...[thing("caisse-alien", 37.4, 21.4, { turn: 90 })],
    ...glands(0, [35, 18.6], [39, 17.8], [36.4, 22], [40.8, 22.4]),
    ...[leant("console-alien", "n", 9, 39), leant("glyphes", "w", 36, 10.6)],
    ...[thing("siege-alien", 37.8, 11.4), thing("siege-alien", 40.2, 11.4)],
    ...[thing("eclats", 41.2, 14.2)],
    ...glands(0, [37.6, 11.6], [40.4, 11.6]),
    ...[thing("reacteur", 37, 29.8), thing("cocon", 34.2, 33.8, { turn: 90 })],
    ...[
      thing("hamac-alien", 35.5, 33.8),
      thing("cocon", 36.8, 33.8, { turn: 90 }),
    ],
    ...strewn("oeuf", 0, [34, 27.8], [34.4, 28.6, 90], [38.6, 33.6]),
    ...glands(0, [35.2, 27.6], [38.8, 28], [35.2, 31.8], [38.8, 32]),
    // Les couchettes, et le balcon
    ...[...lot("hamac", 34.6, 15, 0, 1), leant("hublot", "e", 44, 24, 1)],
    ...[thing("cocon", 40.4, 23.8, { turn: 270, ...on(1) })],
    ...glands(1, [35, 18], [40, 17.6], [35.2, 22.6], [40.2, 22.8]),
    ...strewn("cristaux", 1, [34.2, 33.8], [38, 28.4, 90]),
    thing("caisse-alien", 34.4, 28.4, on(1)),
    // La réserve, la grotte
    ...[...lot("caisses", 4, 16, 0, -1), ...lot("dynamo", 4, 20.8, 1, -1)],
    ...lamps(-1, [6, 19.4], [10.6, 19], [6.4, 24], [10.4, 23.8]),
    ...lamps(-1, [16.4, 16]),
    ...strewn("cristaux", -1, [20.2, 15.2], [26, 20.4], [31.8, 15.2, 90]),
    ...strewn("cristaux", -1, [31.9, 23.8], [23, 30.4], [20.2, 21], [41, 20.2]),
    // (les deux bouts sont loin des cristaux : trois glandes y pendent)
    ...glands(-1, [36, 21], [22.9, 26.2], [23, 31.6]),
    ...strewn("tuyaux", -1, [23.4, 17.4], [29, 24, 90]),
    ...strewn("oeuf", -1, [25.4, 14.8], [26.2, 15.4, 90]),
    ...strewn("petit-parasol", -1, [27.8, 21.6]),
    ...strewn("vertebre", -1, [29.6, 18.4], [23, 21.6]),
    // La tranchée
    ...strewn("caisse-munitions", 0, [23.8, 24.2], [26.4, 19.9]),
    ...strewn("bidon", 0, [18, 24.4, 30], [31.8, 22.3, 70]),
    ...strewn("projecteur", 0, [17.8, 20.2], [24, 25.8], [31.4, 18.2]),
    // Le cratère
    ...[thing("debris-coque", 28, 6.6), thing("moteur", 32, 4)],
    ...strewn("cristaux", 0, [23.4, 11.6], [32.6, 11.6, 90], [23.4, 3.4]),
    ...strewn("eclats", 0, [25, 8.6], [31, 6.8, 60]),
    ...[thing("crane", 29.4, 10.8), thing("langues", 24.4, 5.8)],
    // La plage, et le désert autour
    ...[...lot("plage", 25, 36), ...lot("barrage", 14.6, 38)],
    ...[thing("oeil-mort", 28.4, 29.6, { turn: 30 }), thing("parasol", 38, 40)],
    ...[thing("crane", 7, 39.4, { turn: 40 }), thing("cairn", 23.6, 33.4)],
    ...strewn("herisson", 0, [18.6, 18], [29.6, 16.4, 40], [47, 21]),
    ...strewn("sacs", 0, [24.4, 30.2]),
    ...strewn("caisse-munitions", 0, [46.8, 29, 90], [35, 39.6, 30]),
    ...strewn("tuyaux", 0, [2, 22], [46.6, 10], [12, 41.6]),
    ...strewn("cristaux", 0, [45.6, 38], [2.2, 35.4], [17.6, 4], [40.4, 43.4]),
    ...strewn(
      "projecteur",
      0,
      [2, 13],
      [45.6, 26.6],
      [40.2, 36.4],
      [33.6, 6.6],
    ),
    ...strewn("touffe", 0, [19.4, 5.8], [47.6, 33], [31, 44.4], [2.6, 43.6]),
    ...strewn("cote", 0, [38, 4.4, 90], [41.4, 4.4, 90]),
    ...strewn("caillou", 0, [20.8, 17.4], [12.4, 43], [44.6, 5.8], [27, 33.6]),
    ...strewn("langues", 0, [2, 28.6], [22, 43.6], [47.4, 15]),
  ],
  signs: [
    board("number", "s", 26, [15.5, 3.05, 2.4]),
    board("menu", "w", 14, [10.6, 2.4, 1.3]),
    board("roger", "e", 4, [22, 1.8, 0.85]),
    board("guard", "e", 17, [25.4, 1.9, 0.6]),

    board("tally", "e", 4, [31.6, 2.2, 1.1]),
    board("alienmap", "e", 33, [24, 1.9, 0.9], 1),
  ],
  ground: { x: 0, z: 0, w: 50, d: 46 },
  mood: {
    ...{ hour: "day", horizon: "planet" },
    ...{ tune: "planet", air: "planet", arms: "planet" },
  },
  spawns: [
    { x: 9, z: 2.6 },
    { x: 2, z: 31.6 },
    { x: 10.4, z: 44 },
    { x: 34, z: 43.6 },
    { x: 48, z: 43 },
    { x: 48, z: 6 },
    { x: 28, z: 14.6 },
    { x: 27, z: 17.6, level: -1 },
  ],
  arms: [
    // (la meilleure est sur le balcon du vaisseau ; une autre au fond de la grotte)
    { x: 36, z: 32.6, level: 1, slot: 5 },
    { x: 29.4, z: 21, level: -1, slot: 5 },
    { x: 11, z: 13, level: 1, slot: 4 },
    { x: 17.4, z: 11.4, level: 1, slot: 3 },
    { x: 9.4, z: 31, level: 1, slot: 2 },
    { x: 41, z: 21, level: 1, slot: 3 },
    { x: 8, z: 21.6, level: -1, slot: 4 },
    { x: 8, z: 14.6, slot: 2 },
    { x: 7, z: 28, slot: 3 },
    { x: 39, z: 13.4, slot: 4 },
    { x: 35, z: 31.4, slot: 3 },
    { x: 27.6, z: 10.4, slot: 5 },
    { x: 22, z: 23, slot: 2 },
    { x: 29, z: 39.4, slot: 4 },
  ],
  kits: [
    { x: 17.4, z: 14.6, gives: "health" },
    { x: 36.4, z: 27.4, level: 1, gives: "armor" },
    { x: 6.8, z: 26.8, level: 1, gives: "health" },
    { x: 39, z: 21.6, level: -1, gives: "health" },
    { x: 10.4, z: 24.6, level: -1, gives: "armor" },
    { x: 21, z: 17.6, level: -1, gives: "health" },
    { x: 39, z: 22, gives: "health" },
    { x: 24.4, z: 9.8, gives: "armor" },
    { x: 20.6, z: 36.6, gives: "health" },
  ],
  areas: [
    { x: 29, z: 21, rank: 0 },
    { x: 9, z: 22.6, rank: 1 },
    { x: 38.4, z: 38, rank: 2 },
  ],
  bases: [
    { x: 2, z: 5, camp: 0 },
    { x: 47.4, z: 40, camp: 1 },
  ],
};
