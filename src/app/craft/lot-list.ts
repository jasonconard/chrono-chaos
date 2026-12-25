import type { PropKind, PropSpot } from "../sim/props";
import { HALF, type Thing } from "./blueprint";
import { round } from "./contents";
import { objectOf } from "./objects";
import { spun, turnTo } from "./thing-box";

/** Des meubles qui vont ensemble, posés d'un coup ; le dos au nord */
export interface Lot {
  readonly id: string;
  readonly name: string;
  /** Les cases qu'il prend */
  readonly w: number;
  readonly d: number;
  readonly things: readonly Thing[];
  readonly props?: readonly PropSpot[];
  /** Les habillages où « Meubler » le choisit */
  readonly suits: readonly string[];
  /** Il va dehors : il n'a pas besoin d'un mur derrière lui */
  readonly outside?: true;
}

const at = (piece: string, x: number, z: number, turn = 0): Thing => ({
  ...{ piece, x, z },
  ...(objectOf(piece)!.up ? { y: objectOf(piece)!.up } : {}),
  ...(turn ? { turn } : {}),
});

/** Le dos contre le mur du nord, à sa hauteur */
function back(piece: string, x: number, lift = 0): Thing {
  const { box, back: side = "n", up = 0 } = objectOf(piece)!;
  const turn = turnTo(side, "n");
  const y = round(up + lift);
  return {
    ...{ piece, x, z: round(HALF - spun(box, turn, 1)[2]) },
    ...(y ? { y } : {}),
    ...(turn ? { turn } : {}),
  };
}

const topOf = ({ piece, y = 0 }: Thing): number =>
  round(y + objectOf(piece)!.table!);

/** Posé sur ce meuble, à tant de son milieu (m) */
const on = (
  support: Thing,
  piece: string,
  [dx, dz]: readonly [number, number] = [0, 0],
  turn = 0,
): Thing => ({
  ...{ piece, x: round(support.x + dx), z: round(support.z + dz) },
  y: topOf(support),
  ...(turn ? { turn } : {}),
});

const SIZES = {
  bottle: [0.1, 0.34, 0.1],
  jug: [0.24, 0.32, 0.24],
  melon: [0.3, 0.28, 0.3],
  vase: [0.2, 0.42, 0.2],
  lamp: [0.26, 0.46, 0.26],
} as const satisfies Partial<Record<PropKind, PropSpot["size"]>>;

/** De quoi casser, sur un meuble : à tant de son milieu (m) */
const glass = (
  kind: keyof typeof SIZES,
  support: Thing,
  ...spots: readonly (readonly [dx: number, dz: number])[]
): PropSpot[] =>
  spots.map(([dx, dz], k) => ({
    ...{ kind, x: round(support.x + dx), z: round(support.z + dz) },
    y: round(topOf(support) + SIZES[kind][1] / 2),
    size: SIZES[kind],
    ...(k ? { turn: round(k * 0.9) } : {}),
  }));

const make = (
  [id, name, w, d]: readonly [string, string, number, number],
  suits: readonly string[],
  things: readonly Thing[],
  props?: readonly PropSpot[],
): Lot => ({ ...{ id, name, w, d, suits, things }, ...(props && { props }) });
const outside = (lot: Lot): Lot => ({ ...lot, outside: true });

function bar(): Lot {
  const counter = at("comptoir", 2.6, 2.2);
  const [cask, other] = [back("tonneau", 0.7), back("tonneau", 1.5)];
  return make(
    ["coin-bar", "Coin bar", 7, 4],
    ["saloon", "parlor"],
    [
      ...[counter, cask, other, on(cask, "tonneau")],
      ...[back("commode", 3.6), back("crane-boeuf", 1.9, 0.35)],
      ...[at("crachoir", 5.3, 2.6), back("porte-chapeaux", 5.9)],
    ],
    [
      ...glass("bottle", counter, [-1.6, 0], [-1.3, 0.1], [0.7, 0], [1.1, 0.1]),
      ...glass("jug", other, [0, 0]),
    ],
  );
}

function cards(): Lot {
  const table = at("table-jeu", 1.5, 1.5);
  return make(
    ["table-jeu", "Table de jeu", 3, 3],
    ["saloon", "parlor", "lobby"],
    [
      ...[table, on(table, "pieces-or", [0.25, -0.2], 30)],
      ...[on(table, "bougie"), at("crachoir", 0.5, 0.6)],
    ],
    glass("bottle", table, [-0.3, 0.15], [-0.15, -0.32]),
  );
}

function piano(): Lot {
  const keys = back("piano", 1.5);
  return make(
    ["coin-piano", "Coin piano", 3, 2],
    ["saloon", "parlor", "lobby"],
    [
      ...[keys, on(keys, "bougie", [-0.7, -0.15])],
      ...[back("banjo", 2.7), at("crachoir", 0.4, 0.5)],
    ],
    glass("jug", keys, [0.6, -0.1]),
  );
}

function sofa(): Lot {
  const [seat, cask] = [back("canape", 1.5), at("table-tonneau", 1.6, 2.1)];
  return make(
    ["coin-salon", "Coin salon", 4, 3],
    ["parlor", "suite", "lobby", "house"],
    [
      ...[seat, cask, back("porte-chapeaux", 3.2), back("cible", 1.5, 0.3)],
      ...[on(cask, "bougie", [-0.15, 0.1]), at("crachoir", 3.2, 0.5)],
    ],
    glass("bottle", cask, [0.2, -0.1], [0.05, 0.25]),
  );
}

function bedroom(): Lot {
  const [bed, chest] = [back("lit", 0.95), back("commode", 2.8)];
  return make(
    ["chambre", "Chambre", 4, 3],
    ["suite", "house", "cabin", "adobe"],
    [
      ...[bed, chest, back("fers-a-cheval", 0.95), at("pot", 1.8, 0.5)],
      ...[at("valises", 2.3, 2.3, 75), on(chest, "bougie", [0.5, 0.05])],
    ],
    glass("vase", chest, [-0.5, 0.05]),
  );
}

function bunk(): Lot {
  const [bed, cask] = [back("chalit", 1.3), back("tonneau", 2.75)];
  return make(
    ["paillasse", "Paillasse", 4, 2],
    ["cabin", "adobe", "tunnel", "barn"],
    [
      ...[bed, cask, on(cask, "bougie", [0.1, 0.05])],
      ...[on(bed, "sac", [0.65, 0], 40), back("corde-murale", 1.3)],
      ...[back("sac", 3.5), at("pot", 0.5, 1.2)],
    ],
    glass("bottle", cask, [-0.15, 0.1]),
  );
}

function sheriff(): Lot {
  // (sa chaise est contre le mur : il regarde la porte)
  const desk = at("bureau-sherif", 2, 2.1, 90);
  return make(
    ["bureau-sherif", "Bureau du shérif", 5, 3],
    ["office"],
    [
      ...[desk, back("ratelier", 1.3), back("coffre", 4.2)],
      ...[back("porte-chapeaux", 2.9), on(desk, "cafetiere", [0.55, 0.2], 200)],
      ...[at("crachoir", 3.5, 2.5), back("cible", 4.2)],
    ],
    glass("bottle", desk, [-0.7, 0.2]),
  );
}

function cell(): Lot {
  const bed = back("chalit", 1.3);
  return make(
    ["cellule", "Cellule", 3, 2],
    ["office", "cellar"],
    [
      ...[bed, at("pot", 2.6, 0.5), back("corde-murale", 1.3, -0.1)],
      ...[at("seau", 2.55, 1.2), on(bed, "punaise", [0.2, 0.05], 40)],
    ],
    glass("jug", bed, [0.75, -0.1]),
  );
}

function counter(): Lot {
  const desk = at("comptoir", 2.6, 2);
  const grate = on(desk, "grille-guichet", [0.02, 0]);
  return make(
    ["guichet", "Guichet", 6, 3],
    ["lobby", "office", "store"],
    [
      ...[desk, grate, back("porte-coffre", 1.6, 0.05), back("coffre", 3.6)],
      ...[back("porte-chapeaux", 5.2), at("valises", 5.4, 2.1, 80)],
      at("lingots", 4.35, 0.45),
    ],
    glass("lamp", grate, [1.5, -0.1]),
  );
}

function hotel(): Lot {
  const desk = back("comptoir", 2.6);
  const book = on(desk, "registre-hotel", [-0.6, 0]);
  return make(
    ["accueil", "Accueil", 6, 2],
    ["lobby"],
    [
      ...[desk, book, on(desk, "sonnette", [0.75, 0.2])],
      ...[back("valises", 5.35), at("sac", 5.35, 1.1, 30)],
    ],
    glass("vase", desk, [1.8, 0]),
  );
}

function pantry(): Lot {
  const casks = [0.6, 1.36].map((x) => back("tonneau", x));
  const [first, second] = casks as [Thing, Thing];
  return make(
    ["reserve", "Réserve", 3, 2],
    ["kitchen", "cellar", "store", "barn", "tunnel"],
    [
      ...[first, second, on(first, "tonneau"), back("sac", 2.2)],
      ...[at("sac", 2.55, 0.85, 60), at("corde", 1.3, 1.3)],
    ],
    glass("jug", second, [0, 0]),
  );
}

function kitchen(): Lot {
  const [sink, chest] = [back("toilette", 0.65), back("commode", 2.1)];
  const cask = back("tonneau", 3.4);
  return make(
    ["cuisine", "Cuisine", 4, 2],
    ["kitchen", "cabin", "house", "adobe"],
    [
      ...[sink, chest, cask, on(cask, "cafetiere", [0, 0], 20)],
      ...[at("seau", 0.6, 0.85), at("sac", 3.4, 1.3, 25), back("balai", 1.18)],
    ],
    glass("jug", chest, [-0.45, 0.05], [0.4, 0.05]),
  );
}

function shop(): Lot {
  const [desk, cask] = [at("comptoir", 2.6, 2.1), back("tonneau", 4.3)];
  return make(
    ["epicerie", "Épicerie", 6, 3],
    ["store"],
    [
      ...[desk, cask, back("armoire", 0.9), back("commode", 2.4)],
      ...[back("sac", 5.2), at("sac", 5.5, 0.95, 50), at("seau", 5.4, 2.2)],
      on(desk, "sonnette", [1.7, 0.2]),
    ],
    [
      ...glass("melon", desk, [-1.7, 0], [-1.35, 0.1]),
      ...glass("jug", desk, [0.6, 0], [0.95, 0.05]),
      ...glass("melon", cask, [0, 0]),
    ],
  );
}

function stable(): Lot {
  return make(
    ["ecurie", "Écurie", 4, 3],
    ["barn"],
    [
      ...[at("cheval", 1.1, 1.05), back("collier", 2.1), at("seau", 1.8, 2.2)],
      ...[back("fagot", 2.95), at("selle", 2.9, 1.5, 25)],
      ...[back("fourche", 1.85), at("crottin", 0.5, 0.45)],
      back("corde-murale", 3.2),
    ],
  );
}

function forge(): Lot {
  const cask = back("tonneau", 3.45);
  return make(
    ["forge", "Forge", 4, 3],
    ["barn"],
    [
      ...[at("enclume", 2.2, 1.9), at("charbon", 0.8, 0.75), cask],
      ...[at("soufflet", 0.8, 1.75), back("outils", 1.9), at("seau", 3.3, 2)],
      back("fers-a-cheval", 3.45),
    ],
    glass("jug", cask, [0, 0]),
  );
}

function barber(): Lot {
  const sink = back("toilette", 2.9);
  return make(
    ["barbier", "Barbier", 4, 3],
    ["store", "suite"],
    [
      ...[back("miroir-barbier", 1.35), at("fauteuil-barbier", 1.35, 1.7, 180)],
      ...[sink, back("porte-chapeaux", 3.2), at("seau", 3.55, 0.45)],
    ],
    glass("bottle", sink, [-0.22, 0], [0.24, 0.02]),
  );
}

function chapel(): Lot {
  const altar = back("autel", 3);
  // (assis, on regarde l'autel ; au pupitre, on regarde les bancs)
  const pew = (x: number, z: number) => at("banc-eglise", x, z);
  return make(
    ["chapelle", "Chapelle", 6, 6],
    ["adobe", "house"],
    [
      ...[altar, at("pupitre", 4.4, 1, 180), back("harmonium", 1.2)],
      ...[on(altar, "bougie", [-0.5, 0]), on(altar, "bougie", [0.5, 0])],
      ...[pew(1.55, 2.7), pew(4.45, 2.7), pew(1.55, 4), pew(4.45, 4)],
      ...[back("tronc", 5.4), pew(1.55, 5.3), pew(4.45, 5.3)],
    ],
    glass("vase", altar, [-0.2, 0], [0.2, 0]),
  );
}

function porch(): Lot {
  const cask = back("tonneau", 2.5);
  return make(
    ["perron", "Perron", 3, 1],
    ["porch"],
    [back("banc-eglise", 1.15), cask, back("lanterne", 1.15, -0.4)],
    glass("jug", cask, [0, 0]),
  );
}

function camp(): Lot {
  const stones = Array.from({ length: 7 }, (_, k) => {
    const angle = (k * 2 * Math.PI) / 7;
    return at(
      ...(["pierre", round(2.5 + 0.55 * Math.cos(angle))] as const),
      ...([round(2 + 0.55 * Math.sin(angle)), k * 45] as const),
    );
  });
  return outside(
    make(
      ["campement", "Campement", 5, 4],
      ["yard"],
      [
        ...[at("charbon", 2.5, 2), ...stones, at("cafetiere", 2.5, 2.95, 40)],
        ...[at("selle", 1, 2.2, 90), at("sac", 1, 1.4, 120)],
        ...[at("selle", 3.9, 1.5, 250), at("valises", 4, 2.5, 100)],
        at("corde", 3.3, 3.3),
      ],
    ),
  );
}

function graves(): Lot {
  const [cross, first] = [at("croix-pierre", 4, 0.8), at("tombe", 1, 0.8)];
  return outside(
    make(
      ["cimetiere", "Cimetière", 5, 4],
      ["yard"],
      [
        ...[cross, first, at("tombe", 2.5, 0.8), at("tombe", 1, 2.9)],
        ...[at("tombe", 2.5, 2.9), at("fleurs-tombe", 1.1, 1.2)],
        ...[at("fleurs-tombe", 4.1, 1.2, 60), at("touffe-seche", 3.9, 3)],
        ...[on(cross, "oiseau-noir", [0, 0], 20), at("pierre", 4.4, 2.4, 30)],
      ],
    ),
  );
}

function well(): Lot {
  return outside(
    make(
      ["puits", "Puits", 4, 4],
      ["yard"],
      [
        ...[at("puits", 2, 1.2), at("seau", 3.3, 1.2), at("poule", 1, 2.6, 60)],
        ...[at("abreuvoir", 2.4, 3.2), at("poule", 3.5, 2.3, 200)],
        at("touffe-seche", 0.5, 0.6),
      ],
    ),
  );
}

function halt(): Lot {
  return outside(
    make(
      ["halte", "Halte", 4, 3],
      ["yard", "porch"],
      [
        ...[at("abreuvoir", 1.3, 0.7), at("cheval", 3.1, 1.5, 180)],
        ...[at("crottin", 3.4, 2.5), at("fagot", 1.3, 1.9)],
        at("touffe-seche", 0.5, 2.5),
      ],
    ),
  );
}

export const LOTS: readonly Lot[] = [
  ...[bar(), cards(), piano(), sofa(), bedroom(), bunk()],
  ...[sheriff(), cell(), counter(), hotel(), pantry(), kitchen()],
  ...[shop(), barber(), stable(), forge(), chapel()],
  ...[porch(), camp(), graves(), well(), halt()],
];

const known = new Map(LOTS.map((lot) => [lot.id, lot]));
export const lotOf = (id: string): Lot | undefined => known.get(id);
