import { board, leant, lot, pendant, room, thing } from "./alley-parts";
import type { Blueprint, Cut, Hall, Side, Thing } from "./blueprint";
import { cuts } from "./sample-parts";

type Spots = readonly (readonly [x: number, z: number])[];

const on = (level: number) => ({ level }) as const;
const rail = (at: number, long: number): Cut => ({ at, kind: "rail", long });
const none = (at: number, long: number): Cut => ({ at, kind: "none", long });
/** Un abat-jour à chacun de ces endroits */
const lamps = (level: number, ...spots: Spots): Thing[] =>
  spots.map(([x, z]) => pendant("suspension", x, z, level));
/** Des becs de gaz */
const posts = (level: number, ...spots: Spots): Thing[] =>
  spots.map(([x, z]) => thing("reverbere", x, z, level ? on(level) : {}));
/** Des lampes de ruelle sur ce mur */
const sconces = (
  side: Side,
  line: number,
  at: readonly number[],
  level = 0,
): Thing[] => at.map((one) => leant("applique", side, line, one, level));

/** Un toit plat où l'on se bat, à l'abri de son parapet */
const roofed = { top: "terrace", rim: "parapet" } as const;
/** Rien autour, sauf le mur qui était déjà là */
const BARE = { w: "none", e: "none", s: "none" } as const;
/** Une chambre de l'hôtel, à son papier peint */
const chamber = (
  spot: readonly [number, number, number, number],
  paper: string,
  walls: Hall["walls"],
): Hall =>
  room(spot, "hotel", {
    ...{ ...on(1), ...roofed, walls },
    finish: { walls: `alley/${paper}`, facade: "alley/brick2" },
  });
/** Une planche d'est en ouest, entre deux toits */
const plank = (x: number, z: number, w: number, level: number): Hall =>
  room([x, z, w, 2], "roof", {
    ...{ ...on(level), top: "open", finish: { floor: "alley/plank" } },
    walls: { w: "none", e: "none", n: "rail", s: "rail" },
  });

/**
 * Le quartier du Chat Trempé : au nord le garage, la ruelle et l'hôtel ; au sud un immeuble
 * et la banque. Des planches vont d'un toit à l'autre, et un tunnel que personne n'a
 * déclaré, de la cave du bar au coffre.
 */
export const CHAT_TREMPE: Blueprint = {
  ...{ version: 1, name: "Rue du Chat-Trempé" },
  halls: [
    room([2, 8, 12, 14], "garage", {
      ...roofed,
      walls: {
        s: [...cuts("window", 1), ...cuts("arch", 5, 7)],
        ...{ w: cuts("window", 6), e: cuts("door", 11), n: cuts("door", 8) },
      },
    }),
    // La ruelle, qui n'est pas une impasse : on ressort par la réserve
    // (haute de deux étages sous la planche du haut, qui a ainsi un dessous)
    room([14, 10, 6, 8], "lane", {
      ...{ tall: 2, top: "open", walls: { s: "none", w: "wall", e: "wall" } },
      upper: {
        ...{ w: "parapet", e: "wall", s: "none" },
        n: [none(0, 2), rail(2, 4)],
      },
    }),
    room([14, 18, 6, 4], "lane", {
      ...{ top: "open", walls: { s: "none", w: "wall", e: "wall" } },
    }),
    room([14, 7, 6, 3], "store", {
      ...roofed,
      walls: { n: cuts("door", 2), s: cuts("door", 2), w: "wall", e: "wall" },
    }),
    // L'épicerie, le bar derrière son mur, et le hall de l'hôtel
    room([20, 16, 4, 6], "store", {
      finish: { facade: "alley/shop" },
      walls: {
        s: [...cuts("curtain", 0), ...cuts("door", 2)],
        ...{ w: cuts("door", 3), e: "wall", n: cuts("door", 2) },
      },
    }),
    room([20, 8, 14, 8], "speakeasy", {
      walls: { n: cuts("door", 10), s: "wall", w: "wall", e: "wall" },
    }),
    room([24, 16, 10, 6], "hotel", {
      finish: { facade: "alley/brick2" },
      walls: {
        s: [...cuts("window", 1, 7), ...cuts("door", 4)],
        ...{ n: "wall", w: "wall", e: cuts("door", 3) },
      },
    }),
    // Au-dessus, le palier, les chambres, et l'escalier du toit
    chamber([20, 14, 10, 4], "stripes", { w: cuts("window", 1) }),
    chamber([30, 8, 4, 10], "stripes", {
      ...{ n: "wall", w: [none(6, 4)], e: cuts("window", 2) },
    }),
    chamber([20, 8, 6, 6], "damask", {
      ...{ w: cuts("door", 0), n: cuts("window", 2), s: cuts("door", 0) },
    }),
    room([26, 8, 4, 6], "hotel", {
      ...{ ...on(1), ...roofed },
      finish: { walls: "alley/subway", floor: "alley/hexa" },
      walls: { n: cuts("window", 1), s: cuts("door", 2), w: "wall" },
    }),
    chamber([20, 18, 6, 4], "flowers", {
      ...{ n: cuts("door", 0), w: cuts("door", 0), e: "wall" },
      s: cuts("window", 2),
    }),
    chamber([26, 18, 8, 4], "damask", {
      ...{ n: cuts("door", 4), w: "wall", e: cuts("window", 1) },
      s: cuts("window", 1, 5),
    }),
    // La banque : ses clients, ses guichets, et son coffre resté ouvert
    room([22, 31, 10, 6], "bank", {
      ...roofed,
      walls: {
        n: [...cuts("window", 1, 7), ...cuts("arch", 4)],
        ...{ e: cuts("window", 2), w: cuts("arch", 2) },
      },
    }),
    room([22, 37, 10, 4], "bank", {
      ...roofed,
      walls: {
        n: [none(0, 3), { at: 3, kind: "bars", long: 5 }, none(8, 2)],
        ...{ s: cuts("door", 1), w: "wall", e: "wall" },
      },
    }),
    room([17, 33, 5, 9], "bank", {
      ...roofed,
      finish: { walls: "alley/subway", floor: "alley/concrete" },
      walls: { n: "wall", s: "wall", w: "wall" },
    }),
    // La laverie, l'appartement du détective au-dessus, et sa terrasse
    room([2, 31, 11, 7], "laundry", {
      ...{ ...roofed, finish: { facade: "alley/shop" } },
      walls: {
        n: [...cuts("curtain", 1, 8), ...cuts("door", 4)],
        ...{ w: "wall", e: cuts("window", 1), s: cuts("door", 1) },
      },
    }),
    room([2, 31, 6, 7], "flat", {
      ...{ ...on(1), top: "flat", finish: { facade: "alley/brick3" } },
      walls: {
        ...{ n: cuts("window", 2), w: cuts("window", 3) },
        ...{ e: cuts("door", 2), s: cuts("door", 1) },
      },
    }),
    // De la ruelle à l'hôtel, puis à son toit ; et de l'appartement au toit de la banque
    ...[plank(14, 18, 6, 1), plank(14, 12, 6, 2), plank(13, 35, 4, 1)],
    // En haut de leurs escaliers de secours
    room([2, 38, 5, 2], "roof", {
      ...{ ...on(1), top: "open", finish: { floor: "alley/plank" } },
      walls: { n: cuts("door", 1), s: "rail", w: "rail", e: "none" },
    }),
    room([22, 41, 4, 2], "roof", {
      ...{ ...on(1), top: "open", finish: { floor: "alley/plank" } },
      walls: { n: "none", s: "rail", w: "rail", e: "none" },
    }),
    // Le pavé dessous, et sous la planche : sans lui, elle n'aurait pas d'envers
    room([13, 31, 4, 7], "lane", {
      ...{ top: "open", walls: { n: "none", s: "none", e: [none(0, 2)] } },
    }),
    room([2, 38, 13, 2], "lane", {
      ...{
        top: "open",
        walls: { ...BARE, n: [...cuts("door", 1), none(11, 2)] },
      },
    }),
    room([22, 41, 12, 2], "lane", {
      ...{
        top: "open",
        walls: { ...BARE, n: [...cuts("door", 1), none(10, 2)] },
      },
    }),
    // Dessous : la cave, le tunnel, et le dessous du coffre
    room([19, 10, 7, 8], "cellar", on(-1)),
    room([19, 18, 3, 13], "cellar", { ...on(-1), walls: { n: "none" } }),
    room([18, 31, 4, 12], "cellar", { ...on(-1), walls: { n: "none" } }),
  ],
  flights: [
    // La ruelle, puis du toit du garage à celui de l'hôtel
    { x: 14, z: 10, to: "n" },
    { x: 8, z: 12, level: 1, to: "e" },
    // L'hôtel, puis son toit
    { x: 24, z: 16, to: "w" },
    { x: 32, z: 10, level: 1, to: "n" },
    // Les escaliers de secours de l'immeuble et de la banque
    { x: 7, z: 38, to: "w" },
    { x: 26, z: 41, to: "w" },
    // Sous le bar, et sous le coffre
    { x: 20, z: 10, level: -1, to: "n" },
    { x: 20, z: 35, level: -1, to: "n" },
  ],
  gadgets: [{ id: 1, kind: "secret", x: 23, z: 16, to: "s" }],
  things: [
    // Le garage
    ...[leant("etabli", "w", 2, 12), leant("velo", "w", 2, 18.4)],
    ...[thing("berline", 9, 16.2, { turn: 90 })],
    ...[
      leant("enseigne-pneu", "e", 14, 13),
      leant("banquette-auto", "n", 8, 6),
    ],
    thing("flaque", 5.6, 18.6),
    ...lamps(0, [5, 11], [10.6, 11.4], [5.4, 17.4], [11.6, 18.6]),
    // La ruelle et sa réserve
    ...[leant("benne", "e", 20, 12.6), thing("poubelles", 19.2, 14.6)],
    ...[thing("caisses", 19.1, 17.4, { turn: 90 }), thing("flaque", 17, 20.6)],
    ...[thing("chat", 18.2, 14.4, { turn: 250 }), thing("rat", 17.8, 18.6)],
    ...[thing("gamelles", 17.8, 15.6), thing("plaque-egout", 17.4, 12.6)],
    ...[...sconces("e", 20, [15.4]), ...sconces("w", 14, [18, 21.5])],
    ...[thing("bidons", 19.3, 8), ...lamps(0, [17, 8.5])],
    // L'épicerie, et derrière elle le bar
    leant("casiers", "e", 24, 18),
    ...[thing("caisse-poisson", 23.5, 20.4), ...lamps(0, [22, 19])],
    ...[...lot("jazz", 23, 8), ...lot("comptoir", 26, 12, 2)],
    ...[thing("table-nappe", 33, 9.2), thing("tabouret-bar", 33, 10.3)],
    ...lamps(0, [23.4, 13.4], [27, 11.6], [29.4, 13.4]),
    // L'accueil de l'hôtel, puis ses chambres
    ...[leant("canape", "w", 24, 20.4), leant("boites-lettres", "w", 24, 19)],
    ...[leant("horloge-parquet", "s", 22, 33.5), thing("tapis", 29, 19.8)],
    ...lamps(0, [27, 20], [32, 19.4]),
    ...[thing("tapis", 21.6, 15.4, on(1)), thing("tapis", 22.6, 20, on(1))],
    ...[...lot("hotel", 22, 8, 1, 1), ...lot("bains", 26, 8.4, 3, 1)],
    ...[leant("lit", "e", 26, 20.7, 1), leant("commode", "w", 20, 21.2, 1)],
    ...[leant("lit", "w", 26, 20, 1), leant("armoire", "e", 34, 21.2, 1)],
    thing("tapis", 30, 20.4, on(1)),
    ...lamps(1, [22.4, 15.2], [28.6, 15], [32.6, 17], [23, 11.6]),
    ...lamps(1, [28.4, 11], [31, 11], [22.4, 20], [30, 20]),
    // La banque
    ...[thing("file-attente", 27.4, 35.4), thing("tapis", 27, 33.4)],
    ...[
      thing("buste-fondateur", 22.8, 31.8),
      leant("banc-marbre", "e", 32, 36),
    ],
    ...[
      thing("bureau-employe", 26.4, 38.4),
      thing("bureau-employe", 28.8, 38.4),
    ],
    ...[leant("classeurs", "s", 41, 28), leant("casiers", "e", 32, 39.6)],
    ...lamps(0, [24.6, 34], [29.4, 34], [24.4, 39], [29.6, 39.4]),
    ...[
      leant("porte-coffre", "n", 33, 18.6),
      ...lamps(0, [18.6, 35], [18.6, 40]),
    ],
    ...[17.8, 19].map((x) => leant("etagere-lingots", "s", 42, x)),
    thing("chariot-lingots", 18.2, 38, { turn: 90 }),
    // La laverie, puis l'appartement et sa terrasse
    ...[...lot("buanderie", 6.4, 34, 2)],
    ...lamps(0, [4.6, 34.5], [9.6, 34.5]),
    ...[leant("lit", "w", 2, 32.4, 1), leant("cuisiniere", "s", 38, 7.2, 1)],
    thing("bureau-enquete", 5.6, 33, on(1)),
    ...[thing("tapis", 4.8, 35.4, on(1)), ...lamps(1, [5, 34.8])],
    thing("caisse-assise", 11.6, 33.2, on(1)),
    ...[thing("transat", 9.4, 32.6, on(1)), ...sconces("w", 8, [36.6], 1)],
    ...sconces("n", 38, [2.6], 1),
    // Les toits : la banque, le garage, l'hôtel
    ...[thing("panneau-toit", 27, 31.8, { turn: 180, ...on(1) })],
    ...[thing("verriere", 20, 37, { turn: 90, ...on(1) })],
    ...[
      thing("lanterneau", 27, 36.6, on(1)),
      thing("caisses", 23, 34.8, { turn: 90, ...on(1) }),
    ],
    ...posts(1, [31.2, 33.6], [18, 41]),
    ...[
      thing("panneau-toit", 8, 21.2, on(1)),
      thing("chateau-eau", 4.4, 10.6, on(1)),
    ],
    ...[thing("verriere", 5, 17, on(1)), thing("mitrons", 12.4, 8.6, on(1))],
    ...[thing("caisses", 11, 18, on(1)), ...posts(1, [13, 19.6])],
    ...[
      thing("lanterneau", 27.4, 12.4, on(2)),
      thing("caisses", 24.6, 17.6, on(2)),
    ],
    ...[
      thing("pigeonnier", 21.6, 9, on(2)),
      thing("bal-chats", 28.6, 20.4, on(2)),
    ],
    ...[thing("mitrons", 27, 8.7, on(2)), thing("antenne", 33, 20.8, on(2))],
    ...[
      thing("girouette-chat", 21, 21.2, on(2)),
      thing("caisses", 30.6, 17.6, on(2)),
    ],
    ...posts(2, [26, 20.8]),
    // La cave du bar, et le tunnel
    ...[
      thing("alambic", 25.2, 10.9, on(-1)),
      leant("futs-couches", "e", 26, 13, -1),
      thing("bidons", 19.6, 28.4, on(-1)),
    ],
    ...[thing("dynamite", 19, 32.2, on(-1)), thing("rat", 21, 24, on(-1))],
    ...lamps(-1, [23, 14.4], [20.5, 19.6], [20.5, 25], [19.2, 33], [19.2, 41]),
    // La rue
    ...[thing("camion", 9.4, 28), thing("kiosque", 36, 29.8, { turn: 180 })],
    ...[
      thing("horloge", 21.6, 26.6),
      thing("caisses", 30.4, 26.4, { turn: 90 }),
    ],
    ...[thing("cabine", 14.4, 30.2), thing("bouche-incendie", 20, 30)],
    ...[thing("caisses", 4.6, 25), thing("benne", 36.4, 25)],
    ...[
      thing("flaque", 12, 25),
      thing("flaque", 25, 28.4),
      thing("herbes", 1.4, 24),
    ],
    ...[thing("plaque-egout", 17, 25.4), thing("plaque-egout", 32, 28)],
    thing("pigeon", 23.4, 27.4, { turn: 40 }),
    ...posts(0, [1.2, 24], [12.8, 23.4], [27.4, 23.4], [38.6, 23.4]),
    ...posts(0, [15.6, 29.8], [33.2, 30]),
    ...[
      ...sconces("n", 22, [6, 12.5, 24.5, 30.5]),
      leant("enseigne-hotel", "n", 22, 33.6),
    ],
    ...[
      ...sconces("s", 31, [5.5, 9.5, 25.5, 28.5]),
      ...sconces("w", 34, [10, 18]),
    ],
    // Les arrière-cours, le passage, et le terrain vague
    thing("caisses", 8, 3.6),
    ...[thing("caisses", 29, 3.2), ...posts(0, [17.6, 3.4], [36.6, 4])],
    ...[...sconces("s", 8, [9, 29]), ...sconces("e", 17, [40])],
    ...[...sconces("w", 13, [37]), thing("poubelles", 16.2, 33)],
    ...posts(0, [15, 44.8], [28, 45], [35.6, 40]),
    ...[...sconces("n", 41, [22.4]), ...sconces("n", 38, [6])],
    ...[thing("caisses", 20, 44.6), thing("pompe-essence", 36.6, 34)],
    ...[thing("caisses", 37.4, 14, { turn: 90 })],
  ],
  signs: [
    board("garage", "s", 22, [9, 3.4, 4.2]),
    ...[
      board("deli", "s", 22, [22, 3.5, 3.4]),
      board("hotelb", "s", 22, [29, 3.4, 3]),
    ],
    ...[
      board("artists", "n", 8, [31, 2.9, 1.7]),
      board("hush", "w", 34, [13, 2.4, 1.6]),
    ],
    ...[
      board("bank", "n", 31, [27, 3.5, 5]),
      board("bank2", "n", 31, [27, 3, 3.6]),
    ],
    ...[
      board("taux", "n", 41, [25.6, 1.9, 1.1]),
      board("laundry", "n", 31, [7, 3.4, 3.4]),
    ],
  ],
  ground: { x: 0, z: 0, w: 40, d: 46 },
  // (des murs de brique : le reste du quartier n'a rien vu)
  edges: { n: "wall", s: "wall", w: "wall", e: "wall" },
  mood: {
    ...{ hour: "night", weather: "rain", horizon: "alley" },
    ...{ tune: "alley", air: "alley", arms: "alley" },
  },
  spawns: [
    { x: 20, z: 23 },
    { x: 1.6, z: 1.6 },
    { x: 38, z: 1.6 },
    { x: 1.6, z: 44 },
    { x: 38, z: 44 },
    { x: 1.6, z: 27.6 },
    { x: 19, z: 41.6, level: -1 },
    { x: 20, z: 4.6 },
  ],
  arms: [
    // (la meilleure est sur le toit de l'hôtel, et il faut deux escaliers pour y monter)
    { x: 27.4, z: 15.6, level: 2, slot: 5 },
    { x: 29.6, z: 36, level: 1, slot: 4 },
    { x: 10.4, z: 35.6, level: 1, slot: 3 },
    { x: 8.4, z: 17, level: 1, slot: 2 },
    { x: 30, z: 20, level: 1, slot: 3 },
    { x: 23.6, z: 16.4, level: -1, slot: 5 },
    { x: 20.4, z: 27, level: -1, slot: 4 },
    { x: 18.8, z: 35.6, slot: 3 },
    { x: 27, z: 12, slot: 2 },
    { x: 6.4, z: 15, slot: 3 },
    { x: 27, z: 34, slot: 2 },
    { x: 7.6, z: 34.6, slot: 4 },
    { x: 36.6, z: 27.4, slot: 5 },
  ],
  kits: [
    { x: 23, z: 20, level: 2, gives: "armor" },
    { x: 30.6, z: 39.4, level: 1, gives: "health" },
    { x: 5, z: 34.4, level: 1, gives: "armor" },
    { x: 23, z: 10.6, level: 1, gives: "health" },
    { x: 19.2, z: 37.4, level: -1, gives: "health" },
    { x: 17, z: 8.6, gives: "health" },
    { x: 29.6, z: 40.2, gives: "armor" },
  ],
  areas: [
    { x: 20, z: 23, rank: 0 },
    { x: 35.6, z: 36.6, rank: 1 },
    { x: 7, z: 4.6, rank: 2 },
  ],
  bases: [
    { x: 2.6, z: 5, camp: 0 },
    { x: 37.6, z: 43, camp: 1 },
  ],
};
