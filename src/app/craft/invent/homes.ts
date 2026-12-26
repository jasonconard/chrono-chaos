import type { Cut, Flight, Hall, Joint, Sign, Thing, Wall } from "../blueprint";
import type { Stamp } from "../stamp";
import type { Dice } from "./dice";

/** Une maison type : la place qu'il lui faut, et comment on la bâtit, face au sud */
export interface Home {
  readonly id: string;
  /** Façade et profondeur, porche compris (cases) */
  readonly least: readonly [w: number, d: number];
  readonly most: readonly [w: number, d: number];
  make(dice: Dice, w: number, d: number): Stamp;
}

export const stampOf = (
  w: number,
  d: number,
  halls: readonly Hall[],
  more: Partial<Stamp> = {},
): Stamp => ({ ...{ w, d, halls, spawns: [], arms: [] }, ...more });

/** Ces ouvertures, réparties sur un côté ; celles qui ne tiennent pas s'en vont, la porte en dernier */
export function spread(long: number, kinds: readonly Joint[]): readonly Cut[] {
  const kept = [...kinds];
  while (kept.length * 3 - 1 > long - 1 && kept.length > 1) {
    const at = Math.max(kept.lastIndexOf("window"), kept.lastIndexOf("glass"));
    kept.splice(at < 0 ? kept.length - 1 : at, 1);
  }
  const each = long / kept.length;
  return kept.map((kind, k) => ({
    ...{ at: Math.round((k + 0.5) * each - 1), kind },
  }));
}

/** Un côté ouvert sauf une balustrade à chaque bout */
const railed = (long: number, open: number): readonly Cut[] => {
  const side = Math.floor((long - open) / 2);
  return [
    { at: 0, kind: "rail", long: side },
    { at: side, kind: "none", long: long - 2 * side },
    { at: long - side, kind: "rail", long: side },
  ];
};

const FACADES = ["red", "cream", "teal", "barn", "plum", "log", "adobe"];
/** Une façade d'une autre couleur, une fois sur deux */
const painted = (dice: Dice): Pick<Hall, "finish"> =>
  dice.chance(0.5) ? { finish: { facade: dice.pick(FACADES) } } : {};

/** L'enseigne d'une boutique, d'après ce qu'on y fait */
const SIGNS: Readonly<Record<string, readonly string[]>> = {
  store: ["store", "bazar"],
  office: ["telegraphe", "sheriff", "concession"],
  parlor: ["soif", "bains", "relais"],
  lobby: ["bank", "relais", "bains"],
  kitchen: ["gustave", "soif"],
};

const sign = (image: string, x: number, z: number, y: number, wide: number) =>
  ({
    ...{ image, x, z, y, to: "s", wide },
    high: Math.round(18 * wide) / 100,
  }) as const satisfies Sign;

/** Une boutique : fausse façade, vitrines et auvent ; profonde, elle a une arrière-salle */
export const shop: Home = {
  ...{ id: "boutique", least: [6, 7], most: [11, 14] },
  make(dice, w, d) {
    const dress = dice.pick(Object.keys(SIGNS));
    const deep = d - 2;
    const back = deep >= 10 ? 4 : 0;
    const look = painted(dice);
    const sides: Wall = spread(deep - back, ["window"]);
    const halls: Hall[] = [
      {
        ...{ x: 0, z: back, w, d: deep - back, dress, front: "s", ...look },
        walls: {
          s: spread(w, ["glass", "door", "glass"]),
          ...{ w: sides, e: sides },
          ...(back ? {} : { n: spread(w, ["door", "window"]) }),
        },
      },
      {
        ...{ x: 0, z: deep, w, d: 2, dress: "porch", top: "flat" },
        walls: { w: "none", e: "none", s: "none" },
      },
    ];
    if (back) {
      halls.push({
        ...{ x: 0, z: 0, w, d: back, ...look },
        dress: dice.pick(["kitchen", "house", "store", "office"]),
        walls: { n: spread(w, ["door", "window"]) },
      });
    }
    return stampOf(w, d, halls, {
      signs: [sign(dice.pick(SIGNS[dress]!), w / 2, deep + 0.21, 5, 3.4)],
    });
  },
};

/** Un saloon à étage : la salle, l'escalier, le palier, deux chambres et leur balcon */
export const inn: Home = {
  ...{ id: "auberge", least: [11, 14], most: [14, 16] },
  make(dice, w, d) {
    const deep = d - 3;
    const half = Math.floor(deep / 2);
    const look = painted(dice);
    const rooms = dice.shuffled(["suite", "parlor", "house"]);
    const room = (k: 0 | 1): Hall => ({
      ...{ x: 4, z: k * half, w: w - 4, d: k ? deep - half : half, level: 1 },
      ...{ dress: rooms[k]!, ...look },
      walls: {
        ...{ w: [{ at: 2, kind: "door" }], e: "window" },
        ...(k ? { s: spread(w - 4, ["door", "window"]) } : { n: "window" }),
      },
    });
    const main = dice.pick(["saloon", "saloon", "parlor"]);
    return stampOf(
      w,
      d,
      [
        {
          ...{ x: 0, z: 0, w, d: deep, dress: main, ...look },
          walls: {
            s: spread(w, ["glass", dice.pick(["swing", "door"]), "glass"]),
            n: [{ at: w - 4, kind: "door" }],
            w: "wall",
            e: spread(deep, ["window", "door"]),
          },
        },
        {
          ...{ x: 0, z: 0, w: 4, d: deep, level: 1, dress: "lobby", ...look },
          walls: { s: [{ at: 1, kind: "door" }], w: "window" },
        },
        ...[room(0), room(1)],
        {
          ...{ x: 0, z: deep, w, d: 3 },
          ...{ dress: "porch", rim: "rail", top: "terrace" },
          walls: { w: "none", e: "none", s: "none" },
        },
      ],
      {
        flights: [{ x: 0, z: 2, to: "n" }],
        signs: [
          sign(
            dice.pick(["hotel", "soif", "relais"]),
            ...([w / 2, deep + 0.21, 6.84, 3.8] as const),
          ),
        ],
      },
    );
  },
};

/** Un grand saloon haut de deux étages, et sa mezzanine */
export const dance: Home = {
  ...{ id: "bal", least: [9, 14], most: [13, 16] },
  make(dice, w, d) {
    const deep = d - 2;
    // (sa profondeur : moins, et un meuble y bouche le passage)
    const loft = 4;
    const look = painted(dice);
    const dress = dice.pick(["saloon", "lobby", "parlor"]);
    const front = spread(w, ["glass", "door", "glass"]);
    return stampOf(
      w,
      d,
      [
        {
          ...{
            x: 0,
            z: loft,
            w,
            d: deep - loft,
            tall: 2,
            dress,
            front: "s",
            ...look,
          },
          walls: {
            s: front,
            ...{ e: spread(deep - loft, ["window"]) },
          },
          upper: {
            s: front.map(({ at }) => ({ at, kind: "window" })),
            e: spread(deep - loft, ["window"]),
          },
        },
        {
          ...{ x: 0, z: 0, w, d: loft, dress, ...look },
          walls: { s: "none", n: spread(w, ["window", "door"]), e: "wall" },
        },
        {
          ...{ x: 0, z: 0, w, d: loft, level: 1, dress, ...look },
          walls: {
            n: spread(w, ["window", "window"]),
            s: [
              { at: 0, kind: "none", long: 2 },
              { at: 2, kind: "rail", long: w - 2 },
            ],
          },
        },
        {
          ...{ x: 0, z: deep, w, d: 2, dress: "porch", top: "flat" },
          walls: { w: "none", e: "none", s: railed(w, 4) },
        },
      ],
      { flights: [{ x: 0, z: loft, to: "n" }] },
    );
  },
};

/** Une grange, ouverte des deux côtés */
export const barn: Home = {
  ...{ id: "grange", least: [7, 7], most: [11, 13] },
  make: (dice, w, d) =>
    stampOf(
      ...[w, d],
      [
        {
          ...{ x: 0, z: 0, w, d, dress: "barn", ...painted(dice) },
          walls: {
            ...{ n: "arch", s: "arch" },
            ...{ w: spread(d, ["window"]), e: spread(d, ["door", "window"]) },
          },
        },
      ],
      { signs: [sign("ecurie", w / 2, d + 0.21, 3.4, 2.6)] },
    ),
};

/** Une cabane d'une pièce, ou deux si elle est profonde */
export const cabin: Home = {
  ...{ id: "cabane", least: [5, 5], most: [8, 10] },
  make(dice, w, d) {
    const dress = dice.pick(["cabin", "cabin", "house", "adobe"]);
    const back = d >= 9 ? 4 : 0;
    const more: Partial<Hall> =
      dress === "adobe" ? { top: "terrace" } : painted(dice);
    return stampOf(w, d, [
      {
        ...{ x: 0, z: back, w, d: d - back, dress, ...more },
        walls: {
          s: spread(w, dice.shuffled(["door", "window"])),
          e: spread(d - back, ["window"]),
          ...(back ? {} : { n: spread(w, ["door"]) }),
        },
      },
      ...(back
        ? [
            {
              ...{ x: 0, z: 0, w, d: back, ...more },
              dress: dress === "house" ? "kitchen" : dress,
              walls: { n: spread(w, ["door"]), w: "window" as const },
            },
          ]
        : []),
    ]);
  },
};

/** Le toit de cette maison-là est un balcon de tir : l'escalier y monte de l'intérieur */
export const perch: Home = {
  ...{ id: "terrasse", least: [6, 10], most: [9, 12] },
  make(dice, w, d) {
    const dress = dice.pick(["adobe", "adobe", "store", "office"]);
    const flights: readonly Flight[] = [{ x: 0, z: 2, to: "n" }];
    return stampOf(
      ...[w, d],
      [
        {
          ...{ x: 0, z: 0, w, d, dress, top: "terrace", rim: "parapet" },
          ...(dress === "adobe" ? {} : painted(dice)),
          walls: {
            s: spread(w, ["window", "door"]),
            n: [{ at: w - 3, kind: "door" }],
            e: spread(d, ["window", "window"]),
          },
        },
      ],
      { flights },
    );
  },
};

/** Un enclos, ouvert sur la rue */
export const corral: Home = {
  ...{ id: "enclos", least: [8, 6], most: [15, 11] },
  make(dice, w, d) {
    const horse = (x: number, z: number): Thing => ({
      ...{ piece: "cheval", x, z, turn: 30 * dice.int(0, 11) },
    });
    return stampOf(
      ...[w, d],
      [
        {
          ...{ x: 0, z: 0, w, d, dress: "yard", top: "open" },
          walls: { ...{ w: "rail", e: "rail", n: "rail" }, s: railed(w, 4) },
        },
      ],
      {
        things: [
          ...[horse(2.5, 2.5), ...(w > 10 ? [horse(w - 3, d - 3.5)] : [])],
          { piece: "abreuvoir", x: w / 2 + 1, z: 1.4 },
        ],
      },
    );
  },
};

/** Une ruine : plus de toit, des pans de murs tombés, et les meubles encore là */
export const ruin: Home = {
  ...{ id: "ruine", least: [7, 7], most: [11, 11] },
  make(dice, w, d) {
    const hole = (long: number): readonly Cut[] => {
      const wide = dice.int(2, 3);
      const at = dice.int(1, long - wide - 1);
      return [{ at, kind: "none", long: wide }];
    };
    const dress = dice.pick(["adobe", "saloon", "house", "parlor"]);
    return stampOf(w, d, [
      {
        ...{ x: 0, z: 0, w, d, dress, top: "open" },
        walls: {
          ...{ s: spread(w, ["door", "window"]), n: hole(w) },
          ...{ e: hole(d), w: spread(d, ["window"]) },
        },
      },
    ]);
  },
};

/** Du plus grand au plus petit ; tout ce qui se range le long d'une rue */
export const HOMES: readonly Home[] = [inn, dance, shop, perch, barn, cabin];
export const OUTBUILDINGS: readonly Home[] = [barn, cabin, corral];

/** Une maison qui tient dans cette place, à une taille au hasard */
export function homeIn(
  dice: Dice,
  homes: readonly Home[],
  w: number,
  d: number,
): Stamp | null {
  const fit = homes.filter(({ least }) => least[0] <= w && least[1] <= d);
  if (fit.length === 0) {
    return null;
  }
  const { least, most, make } = dice.pick(fit);
  return make(
    dice,
    dice.int(least[0], Math.min(most[0], w)),
    dice.int(
      Math.max(least[1], Math.min(most[1], d) - 3),
      Math.min(most[1], d),
    ),
  );
}
