import {
  type Blueprint,
  HALF,
  type Hall,
  type Side,
  type Thing,
} from "./blueprint";
import { moved, round } from "./contents";
import { VILLA_LOTS } from "./lots-manor";
import type { Module } from "./modules";
import { cuts } from "./sample-parts";
import { type Stamp, turned } from "./stamp";
import { turnTo } from "./thing-box";

type Four = readonly [x: number, z: number, w: number, d: number];
const room = (
  [x, z, w, d]: Four,
  dress: string,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: `manor/${dress}`, ...more });

const thing = (
  piece: string,
  x: number,
  z: number,
  more: Partial<Thing> = {},
): Thing => ({ piece: `manor/${piece}`, x, z, ...more });

const levelled = (level: number) => (level ? { level } : {});
/** Sur le mur de ce côté-là, à cette hauteur : `at` le long du mur, `line` sa ligne */
const hung =
  (piece: string, y: number) =>
  (side: Side, line: number, at: number, level = 0): Thing => {
    const near = round(
      side === "n" || side === "w" ? line + HALF : line - HALF,
    );
    const [x, z] = side === "n" || side === "s" ? [at, near] : [near, at];
    const turn = turnTo("n", side);
    return thing(piece, x, z, {
      ...{ y, ...levelled(level) },
      ...(turn ? { turn } : {}),
    });
  };
const [sconce, candle] = [hung("applique", 2), hung("chandelle-murale", 2)];
const [portrait, trophy] = [hung("portrait", 1.75), hung("trophee", 2.2)];
/** Ce qui pend au plafond */
const pendant = (piece: string, x: number, z: number, level = 0): Thing =>
  thing(piece, x, z, { y: 3.4, ...levelled(level) });

/** Les meubles d'un ensemble, son coin nord-ouest là, après des quarts de tour */
function lot(id: string, x: number, z: number, quarters = 0): readonly Thing[] {
  const { w, d, things } = VILLA_LOTS.find((one) => one.id === `manor/${id}`)!;
  let one: Stamp = { ...{ w, d, things }, halls: [], spawns: [], arms: [] };
  for (let k = 0; k < quarters; k++) {
    one = turned(one);
  }
  return moved(one, (i, j) => [i + x, j + z], 0).things!;
}

const stamp = (
  [w, d]: readonly [number, number],
  halls: readonly Hall[],
  things: readonly Thing[] = [],
  more: Partial<Pick<Blueprint, "flights" | "gadgets" | "arms">> = {},
): Stamp => ({ ...{ w, d, halls, things, spawns: [], arms: [] }, ...more });

/** On entre par le sud, et le jour vient du nord ; contre une autre salle, tout s'ouvre seul */
const LONE = { s: "door", n: "window" } as const;

/**
 * L'escalier longe le mur de l'ouest, la galerie tourne au nord et à l'est, et le grand
 * lustre attend au milieu du vide. Dessous, la cheminée et les ancêtres.
 */
function hall(): Stamp {
  return stamp(
    [12, 12],
    [
      room([0, 3, 9, 9], "hall", {
        tall: 2,
        walls: { s: cuts("arch", 4), w: cuts("door", 7) },
        upper: { s: cuts("window", 1, 6), w: cuts("window", 1, 6) },
      }),
      room([0, 0, 12, 3], "hall", {
        walls: { s: "none" },
      }),
      room([9, 3, 3, 9], "hall", {
        walls: { n: "none", w: "none", s: "window", e: cuts("door", 4) },
      }),
      room([0, 0, 12, 3], "hall", {
        level: 1,
        finish: { floor: "manor/carpetr" },
        walls: {
          n: cuts("window", 2, 8),
          s: [
            { at: 0, kind: "none", long: 2 },
            { at: 2, kind: "rail", long: 7 },
            { at: 9, kind: "none", long: 3 },
          ],
        },
      }),
      room([9, 3, 3, 9], "hall", {
        level: 1,
        finish: { floor: "manor/carpetr" },
        walls: {
          ...{ n: "none", s: "window", e: cuts("door", 4) },
          w: [{ at: 0, kind: "rail", long: 9 }],
        },
      }),
    ],
    [
      thing("cheminee", 6, 0.501),
      ...[thing("armure", 3.4, 0.6), thing("armure", 8.6, 0.6)],
      ...[thing("tapis", 5.5, 7), thing("horloge-parquet", 10.5, 0.425)],
      ...[thing("console", 11.6, 9.8, { turn: 270 })],
      ...[thing("statue", 2.9, 11.3, { turn: 180 })],
      ...[thing("buste", 7.4, 11.5, { turn: 180 })],
      ...[thing("porte-manteau", 11.5, 11.4, { turn: 270 })],
      ...[sconce("n", 0, 2.4), sconce("n", 0, 9.3), sconce("s", 12, 3.4)],
      ...[sconce("s", 12, 6.8), sconce("e", 12, 5.4), sconce("w", 0, 1.5)],
      ...[sconce("n", 0, 6, 1), sconce("e", 12, 6, 1), sconce("e", 12, 10, 1)],
      ...[portrait("n", 0, 1, 1), portrait("e", 12, 4.6, 1)],
      ...[thing("plante-geante", 11.2, 0.9, { level: 1 })],
    ],
    {
      flights: [{ x: 0, z: 3, to: "n" }],
      gadgets: [{ id: 1, kind: "lustre", x: 5.5, z: 7.5 }],
    },
  );
}

/** Un mur de livres qui pivote, et le cabinet où l'on compte les étoiles */
function books(): Stamp {
  return stamp(
    [12, 7],
    [
      room([0, 0, 8, 7], "library", {
        walls: { s: "door", w: "door", e: cuts("door", 4) },
      }),
      room([8, 0, 4, 7], "library", {
        finish: { walls: "manor/leafy", ceiling: "manor/stars" },
      }),
    ],
    [
      ...lot("lecture", 1.5, 1),
      ...[pendant("lustre", 4, 3), sconce("s", 7, 1.6), sconce("s", 7, 6.4)],
      ...[thing("secretaire", 2, 0.475), thing("horloge-parquet", 5.6, 0.425)],
      ...[thing("coffre-fort", 11.35, 0.7, { turn: 270 })],
      ...[thing("telescope", 9, 1.4, { turn: 20 })],
      ...[
        thing("planetaire", 11.2, 3),
        thing("lutrin", 11.2, 6.2, { turn: 270 }),
      ],
      ...[sconce("n", 0, 10.2), sconce("e", 12, 4.6)],
      hung("cadre", 1.8)("s", 7, 9.6),
    ],
    { gadgets: [{ id: 1, kind: "secret", x: 8, z: 5, to: "w" }] },
  );
}

/** Une arme au râtelier, et un plafond qui n'aime pas qu'on la prenne */
function trapped(): Stamp {
  return stamp(
    [8, 7],
    [
      room([0, 0, 8, 7], "hall", {
        finish: { walls: "manor/tartan", floor: "manor/parquet" },
        walls: { s: "door", e: cuts("door", 4) },
      }),
    ],
    [
      ...[hung("ratelier", 1.4)("n", 0, 4), thing("peau-bete", 4, 3.2)],
      ...[trophy("n", 0, 1.6), trophy("n", 0, 6.4), trophy("w", 0, 1.6)],
      ...[sconce("w", 0, 3), sconce("s", 7, 1.4), sconce("e", 8, 2.6)],
      ...[thing("fauteuil", 0.9, 0.9, { turn: 45 })],
      thing("globe", 7.2, 0.8),
    ],
    {
      arms: [{ x: 4, z: 1.2, slot: 4 }],
      gadgets: [{ id: 1, kind: "ceiling", x: HALF, z: 4.75, to: "e" }],
    },
  );
}

/** Des baies de tous les côtés, et des plantes qui regardent passer */
function greenhouse(): Stamp {
  const side = cuts("curtain", 0, 2).concat(
    ...[cuts("door", 4), cuts("curtain", 6, 8)],
  );
  return stamp(
    [10, 8],
    [
      room([0, 0, 10, 8], "glasshouse", {
        walls: {
          ...{ n: side, s: side },
          ...{ w: cuts("curtain", 0, 2, 4, 6), e: cuts("curtain", 0, 2, 4, 6) },
        },
      }),
    ],
    [
      ...[
        thing("table-botanique", 2.2, 2.6),
        thing("table-botanique", 7.8, 5.4),
      ],
      ...[thing("plante-carnivore", 8.9, 1.2, { turn: 330 })],
      ...[thing("plante-carnivore", 1.1, 6.9, { turn: 40 })],
      ...[
        thing("plante-geante", 1, 1),
        thing("plante-geante", 9, 7, { turn: 60 }),
      ],
      ...[thing("grand-pot", 7.4, 2.4), thing("grand-pot", 2.6, 5.6)],
      ...[thing("champignons", 6.6, 6.7), thing("seau", 3.4, 6.9)],
      ...[pendant("lampe-cave", 2.5, 4), pendant("lampe-cave", 7.5, 4)],
      ...[pendant("panier-suspendu", 5, 2), pendant("panier-suspendu", 5, 6)],
    ],
  );
}

/** Des tombes en rang, une allée, et un lampadaire qui tient compagnie */
function graves(): Stamp {
  const grave = (x: number, z: number, fresh = false): Thing[] => [
    thing("tombe", x, z),
    ...(fresh ? [thing("terre-tombe", x, z + 1.25)] : []),
  ];
  return stamp(
    [10, 9],
    [
      room([0, 0, 10, 9], "garden", {
        walls: { s: "arch", n: "arch", e: cuts("arch", 4) },
      }),
    ],
    [
      ...[...grave(1.2, 0.8), ...grave(2.8, 0.8, true)],
      ...[...grave(1.2, 3.6, true), ...grave(2.8, 3.6)],
      ...[...grave(1.2, 6.4), ...grave(2.8, 6.4)],
      ...[...grave(7.2, 0.8), ...grave(8.8, 0.8, true)],
      ...[thing("arbre-mort", 8.2, 7.4, { turn: 200 })],
      ...[thing("lampadaire", 4, 3), thing("lampadaire", 6.2, 6.6)],
      ...[thing("gargouille", 7.2, 3.1, { turn: 250 })],
      ...[thing("champignons", 0.6, 5), thing("champignons", 6.6, 8.2)],
      ...[thing("touffe-herbe", 9.3, 3), thing("touffe-herbe", 3.7, 8.2)],
      thing("touffe-herbe", 2, 2.3, { turn: 90 }),
    ],
  );
}

function lab(): Stamp {
  return stamp(
    [12, 9],
    [room([0, 0, 12, 9], "lab")],
    [
      ...lot("paillasse", 0, 0),
      ...[thing("cuves", 9.6, 0.8), thing("machine", 10.7, 3.6)],
      ...[thing("table-operation", 7.6, 5.2), pendant("scialytique", 7.6, 5.2)],
      ...[thing("chauffe-eau", 11.4, 6.2)],
      ...[pendant("neon", 3, 2), pendant("neon", 9, 2.4)],
      ...[pendant("neon", 3, 5.4), pendant("neon", 7, 8)],
    ],
    { flights: [{ x: 2, z: 7, to: "e" }] },
  );
}

/** On descend au milieu de la famille, au complet */
function crypt(): Stamp {
  const niche = hung("niche-crypte", 1.4);
  return stamp(
    [10, 8],
    [room([0, 0, 10, 8], "crypt")],
    [
      ...[thing("sarcophage", 2.4, 2.6), thing("sarcophage", 7.6, 2.6)],
      ...[niche("n", 0, 1), niche("n", 0, 5), niche("n", 0, 9)],
      ...[candle("n", 0, 3.2), candle("n", 0, 6.8), candle("w", 0, 4.8)],
      ...[candle("e", 10, 4.8), candle("s", 8, 5)],
      ...[thing("statue", 5, 0.65), thing("lutrin", 5, 3.6)],
      ...[pendant("lampe-cave", 5, 4.6), thing("seau", 9.4, 5.4)],
    ],
    { flights: [{ x: 2, z: 6, to: "e" }] },
  );
}

/** Vingt mètres sous terre : la niche du wagonnet, et l'escalier par où l'on descend */
function gallery(): Stamp {
  return stamp(
    [20, 14],
    [
      room([0, 3, 20, 3], "mine"),
      room([11, 0, 5, 3], "mine", { walls: { s: "none" } }),
      room([3, 6, 2, 8], "mine", { walls: { n: "none" } }),
    ],
    [
      ...[3, 8, 13, 18].map((x) => pendant("lampe-cave", x, 4.5)),
      ...[pendant("lampe-cave", 13.5, 1.5), candle("w", 3, 7)],
      ...[thing("wagonnet", 13, 0.8), thing("caisses-vin", 15.1, 0.9)],
      ...[thing("malle", 8.4, 5.3, { turn: 180 }), thing("seau", 11.6, 0.6)],
      ...[thing("champignons", 0.6, 3.6), thing("champignons", 19.4, 5.4)],
      thing("champignons", 10.4, 5.5, { turn: 80 }),
    ],
    { flights: [{ x: 3, z: 8, to: "s" }] },
  );
}

/** Les salles de la villa, dans l'ordre de la bande */
export const VILLA_MODULES: readonly Module[] = [
  {
    ...{ id: "manor/petite", name: "Petite" },
    stamp: stamp(
      [4, 4],
      [room([0, 0, 4, 4], "salon", { walls: LONE })],
      [sconce("w", 0, 2), sconce("e", 4, 2)],
    ),
  },
  {
    ...{ id: "manor/grande", name: "Grande" },
    // (assez longue pour un escalier)
    stamp: stamp(
      [10, 8],
      [room([0, 0, 10, 8], "hall", { walls: LONE })],
      [pendant("lustre", 5, 4), sconce("w", 0, 4), sconce("e", 10, 4)],
    ),
  },
  {
    ...{ id: "manor/couloir", name: "Couloir" },
    stamp: stamp(
      [6, 2],
      [
        room([0, 0, 6, 2], "hall", {
          finish: { floor: "manor/carpetr" },
          walls: { w: "door", e: "door" },
        }),
      ],
      [sconce("n", 0, 1.5), sconce("s", 2, 4.5)],
    ),
  },
  {
    ...{ id: "manor/angle", name: "Angle" },
    stamp: stamp(
      [5, 5],
      [
        room([0, 0, 5, 2], "hall", {
          finish: { floor: "manor/carpetr" },
          walls: { e: "door" },
        }),
        room([0, 2, 2, 3], "hall", {
          finish: { floor: "manor/carpetr" },
          walls: { n: "none", s: "door" },
        }),
      ],
      [sconce("n", 0, 3), sconce("w", 0, 3.5)],
    ),
  },
  {
    ...{ id: "manor/escalier", name: "Escalier" },
    stamp: stamp([2, 6], [], [], { flights: [{ x: 0, z: 0, to: "n" }] }),
  },
  { ...{ id: "manor/hall", name: "Grand hall" }, stamp: hall() },
  { ...{ id: "manor/bibliotheque", name: "Bibliothèque" }, stamp: books() },
  { ...{ id: "manor/fusil", name: "Fusil piégé" }, stamp: trapped() },
  { ...{ id: "manor/serre", name: "Serre" }, stamp: greenhouse() },
  {
    ...{ id: "manor/cour", name: "Cour" },
    stamp: stamp(
      [10, 10],
      [room([0, 0, 10, 10], "yard", { walls: { s: "arch", n: "arch" } })],
      [
        ...[thing("fontaine", 5, 5), thing("gargouille", 1, 0.8)],
        ...[thing("lampadaire", 0.8, 9.2), thing("lampadaire", 9.2, 0.8)],
        ...[thing("feuilles-mortes", 8.6, 8.4), thing("grand-pot", 9.3, 9.3)],
        thing("feuilles-mortes", 1.3, 3, { turn: 60 }),
      ],
    ),
  },
  { ...{ id: "manor/cimetiere", name: "Cimetière" }, stamp: graves() },
  {
    ...{ id: "manor/cave", name: "Cave", sunk: true },
    stamp: stamp(
      [10, 6],
      [room([0, 0, 10, 6], "crypt", { finish: { floor: "manor/soil" } })],
      [
        ...lot("distillerie", 0, 0),
        ...[thing("caisses-vin", 9.1, 0.9), thing("malle", 7.2, 0.7)],
        ...[pendant("lampe-cave", 2.5, 2.6), pendant("lampe-cave", 7.5, 2.6)],
        candle("w", 0, 4.6),
      ],
      { flights: [{ x: 2, z: 4, to: "e" }] },
    ),
  },
  {
    ...{ id: "manor/laboratoire", name: "Laboratoire", sunk: true },
    stamp: lab(),
  },
  { ...{ id: "manor/crypte", name: "Crypte", sunk: true }, stamp: crypt() },
  {
    ...{ id: "manor/galerie", name: "Galerie", sunk: true },
    stamp: gallery(),
  },
];
