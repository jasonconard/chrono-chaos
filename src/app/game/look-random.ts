import { type Catalog, piecesFor } from "../render/look/catalog";
import {
  BODIES,
  type BodyId,
  FEATURES,
  GRAVE,
  type Hex,
  type Look,
  readShape,
  SLOTS,
  type Slot,
} from "../sim/look";
import { locks } from "./ligue";
import { PALETTES } from "./look-colors";
import { FIGURES } from "./look-figures";

type Random = () => number;

const pick = <T>(list: readonly T[], random: Random): T =>
  list[Math.min(list.length - 1, Math.floor(random() * list.length))]!;

/** Un teint, et ce qui lui va ; lèvres et paupières : d'abord sans maquillage */
interface Complexion {
  readonly peau: readonly Hex[];
  readonly cheveux: readonly Hex[];
  readonly levres: readonly Hex[];
  readonly paupieres: readonly Hex[];
}

const COMPLEXIONS: readonly Complexion[] = [
  {
    peau: ["#fbe3d3", "#f6d6c2", "#f2c9a8"],
    cheveux: [
      ...["#1c1a1e", "#5a3621", "#7a4a2a", "#8a3a1c", "#b5451f"],
      ...["#d9743a", "#c89a5a", "#e3c27a", "#f2e2b0"],
    ],
    levres: ["#c98472", "#b8443f", "#d8362f", "#e0607a", "#e0a08c"],
    paupieres: ["#f0cdb4", "#d98a9a", "#8a6a9a", "#c99a78", "#8a8f99"],
  },
  {
    peau: ["#e8b58e", "#dca077", "#c98a5e", "#b5764a"],
    cheveux: ["#1c1a1e", "#3a2318", "#5a3621", "#7a4a2a", "#c89a5a"],
    levres: ["#b8695c", "#b8443f", "#a01f2c", "#d9744a", "#8a5240"],
    paupieres: ["#c99a78", "#b98a5a", "#b0506a", "#3aa0a8", "#5a3a2a"],
  },
  {
    peau: ["#9a5f3a", "#7d4a2c", "#633820", "#4a2a1a", "#36201a"],
    cheveux: ["#1c1a1e", "#3a2318", "#5a3621", "#8a3a1c", "#a9a6a5"],
    levres: ["#6a3a2c", "#a01f2c", "#7a1f33", "#8a3f7a", "#d6408a"],
    paupieres: ["#8a5a40", "#d9a83a", "#5f3f8a", "#3aa0a8", "#5a3a2a"],
  },
];

/** (sans le rose ni le rouge, en fin de palette : on peut toujours les choisir) */
const EYES = PALETTES.iris.slice(0, -2);

/** Une fois sur quatre, des cheveux qui ne poussent pas tout seuls */
const DYED: readonly Hex[] = [
  ...["#e86fa0", "#7a3fa0", "#2f62c4", "#1fa39a", "#3f9a4a", "#f2efea"],
];

/** Des tenues accordées : la couleur forte, son accent, le bas, les chaussures */
const OUTFITS: readonly (readonly [Hex, Hex, Hex, Hex])[] = [
  ["#c4262e", "#f4efe6", "#17181d", "#17181d"],
  ["#2f62c4", "#f0b92a", "#1f2f57", "#f4efe6"],
  ["#1f8a8f", "#e8762c", "#1f2f57", "#6b4a30"],
  ["#f0b92a", "#17181d", "#8a8f99", "#17181d"],
  ["#4f5a32", "#cdbfa6", "#6b4a30", "#17181d"],
  ["#7a4fa8", "#f0b92a", "#17181d", "#f4efe6"],
  ["#e86fa0", "#f4efe6", "#1f8a8f", "#f4efe6"],
  ["#7a1f33", "#cdbfa6", "#17181d", "#6b4a30"],
  ["#e8762c", "#f4efe6", "#1f2f57", "#f4efe6"],
  ["#3f8a4a", "#f4efe6", "#cdbfa6", "#6b4a30"],
  ["#f4efe6", "#c4262e", "#2f62c4", "#c4262e"],
  ["#17181d", "#c4262e", "#8a8f99", "#c4262e"],
  ["#cdbfa6", "#7a1f33", "#b5713a", "#6b4a30"],
  ["#17181d", "#1f8a8f", "#7a4fa8", "#17181d"],
  ["#b5713a", "#f4efe6", "#1f2f57", "#6b4a30"],
  ["#1f2f57", "#e86fa0", "#f4efe6", "#e86fa0"],
];

/** Un chapeau, deux fois sur cinq ; une barbe aussi ; une tenue complète, une fois sur trois */
const CHANCES: Partial<Record<Slot, number>> = {
  ...{ chapeau: 0.4, barbe: 0.4, tenue: 0.33 },
};

function isWorn(slot: Slot, random: Random): boolean {
  const chance = CHANCES[slot];
  return chance === undefined || random() < chance;
}

/** Des traits de yōkai : drôles quand on les choisit, déroutants quand ils tombent tout seuls */
export const ODD: ReadonlySet<string> = new Set([
  ...["yeux-effaces", "sourcils-effaces", "nez-efface"],
  ...["bouche-effacee", "bouche-bec"],
]);

/** (le hasard ne fait pas de mort-vivant ni de visage étrange : on les choisit ; ni rien d'encore à gagner) */
const living = (
  catalog: Catalog,
  slot: Slot,
  locked: ReadonlyMap<string, unknown>,
): readonly string[] =>
  piecesFor(catalog, slot).filter(
    (id) => !(id in GRAVE) && !ODD.has(id) && !locked.has(id),
  );

export function randomLook(
  body: BodyId,
  catalog: Catalog,
  random: Random = Math.random,
): Look {
  const pieces: Partial<Record<Slot, string>> = {};
  const locked = locks();
  for (const slot of SLOTS) {
    const all = living(catalog, slot, locked);
    if (all.length && isWorn(slot, random)) {
      pieces[slot] = pick(all, random);
    }
  }
  const { peau, cheveux, levres, paupieres } = pick(COMPLEXIONS, random);
  const bare = BODIES[body].parts === "homme";
  const [main, accent, under, shoes] = pick(OUTFITS, random);
  // (une fois sur deux, la silhouette du corps)
  const shape = random() < 0.5 ? null : readShape(pick(FIGURES, random).shape);
  return {
    ...{ body, pieces },
    colors: {
      peau: pick(peau, random),
      cheveux: pick(random() < 0.25 ? DYED : cheveux, random),
      iris: pick(EYES, random)[0],
      levres: bare ? levres[0]! : pick(levres, random),
      paupieres: bare ? paupieres[0]! : pick(paupieres, random),
    },
    ...(shape && { shape }),
    fabrics: {
      ...{ haut: [main, accent], bas: [under, main] },
      ...{ chaussures: [shoes, accent], chapeau: [main, under] },
      ...{ tenue: [main, accent], jambes: [accent, main] },
    },
  };
}

/** Une autre forme et d'autres traits ; la barbe, les couleurs et la tenue restent */
export function randomFace(
  look: Look,
  catalog: Catalog,
  random: Random = Math.random,
): Look {
  const pieces = { ...look.pieces };
  const locked = locks();
  for (const slot of ["visage", ...FEATURES] as const) {
    const all = living(catalog, slot, locked);
    // (la forme change à chaque fois : sinon le bouton semblerait en panne)
    const others = all.filter((id) => slot !== "visage" || id !== pieces[slot]);
    const list = others.length ? others : all;
    if (list.length) {
      pieces[slot] = pick(list, random);
    }
  }
  return { ...look, pieces };
}

const NAMES: Readonly<Record<BodyId, readonly string[]>> = {
  femme: [
    ...["Zelda", "Capucine", "Foxy", "Mirabelle", "Olga", "Pépita"],
    ...["Cassandre", "Ginger", "Violette", "Tempête", "Suzie", "Ramona"],
  ],
  homme: [
    ...["Marcel", "Zéphyr", "Rocky", "Basile", "Igor", "Gaspard"],
    ...["Néon", "Fernand", "Django", "Tonnerre", "Achille", "Pablo"],
  ],
  costaude: [
    ...["Brunehilde", "Gudule", "Bertille", "Tornade", "Olga", "Mastoc"],
    ...["Gertrude", "Boum-Boum", "Philomène", "Bulldozer", "Hilda", "Rosalba"],
  ],
  costaud: [
    ...["Hector", "Bouledogue", "Gros-Louis", "Boris", "Ragnar", "Enclume"],
    ...["Balthazar", "Mammouth", "Gédéon", "Ursin", "Gustave", "Tonton"],
  ],
};

/** Pour ne rien avoir à taper, à la manette surtout */
export const randomName = (
  body: BodyId,
  last: string,
  random: Random = Math.random,
): string =>
  pick(
    NAMES[body].filter((name) => name !== last),
    random,
  );
