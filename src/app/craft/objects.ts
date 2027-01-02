import type { Era, Side } from "./blueprint";
import { countOf } from "./cars";
import { EXTRAS } from "./extras";
import { type Row, type Rows, against, hung, top } from "./object-rows";
import { CASTLE_ROWS } from "./objects-castle";
import { ALLEY_ROWS } from "./objects-alley";
import { KARAOKE_ROWS } from "./objects-karaoke";
import { PLANET_ROWS } from "./objects-planet";
import { VILLA_ROWS } from "./objects-manor";
import { TOWER_ROWS } from "./objects-tower";
import { type Box, SHAPES } from "./shapes";
import { SIZES } from "./sizes";

/** Meubles, À casser, Aux murs, Lumières, Dehors, Figurants */
export type Family =
  "furniture" | "fragile" | "walls" | "lights" | "outside" | "extras";

/** Où il tient : au sol, contre ou sur un mur, dans un coin, au plafond, sur un meuble */
export type Hold = "floor" | "wall" | "corner" | "ceiling" | "top";

/** Un objet à poser. Sans autre précision, son origine est à ses pieds. */
export interface ObjectSpec {
  /** La pièce du kit ; « tower/… » pour celles d'un autre univers */
  readonly id: string;
  /** Son univers ; sans lui, le western */
  readonly era?: Era;
  /** En français, court : 14 lettres au plus */
  readonly name: string;
  readonly family: Family;
  readonly hold: Hold;
  /** Au sol, il préfère quand même un mur : son dos s'y colle */
  readonly leans?: true;
  /** Le côté qui touche le mur quand `turn` vaut 0 */
  readonly back?: Side;
  /** Sa boîte à `turn` 0 : x0, y0, z0, x1, y1, z1 autour de son origine (m) */
  readonly box: Box;
  /** La hauteur de départ de ce qui s'accroche, ou dont l'origine n'est pas aux pieds (m) */
  readonly up?: number;
  /** On peut poser quelque chose dessus, à cette hauteur (m) */
  readonly table?: number;
  readonly triangles: number;
}

/**
 * Le dos et les hauteurs se règlent à la main, en regardant l'objet ; sa boîte et son
 * poids viennent du kit (sizes.ts).
 */
const ROWS: Rows = {
  furniture: [
    ["comptoir", "Comptoir", "floor", against("n", { table: 1.16 })],
    ["meuble-bar", "Meuble de bar", "floor", against("n", { table: 1.5 })],
    ["table-jeu", "Table de jeu", "floor", top(0.9)],
    ["table-tonneau", "Table tonneau", "floor", top(0.95)],
    // (son clavier regarde l'ouest)
    ["piano", "Piano", "floor", against("e", { table: 1.3 })],
    ["harmonium", "Harmonium", "floor", against("n")],
    ["canape", "Canapé", "floor", against("n")],
    ["tonneau", "Tonneau", "floor", against("n", { table: 0.96 })],
    // (sa tête est au sud)
    ["lit", "Lit", "floor", against("s", { table: 0.64 })],
    ["armoire", "Armoire", "floor", against("w")],
    ["commode", "Commode", "floor", against("w", { table: 1.12 })],
    ["toilette", "Lave-mains", "floor", against("n", { table: 0.8 })],
    ["bureau-sherif", "Bureau", "floor", top(1.02)],
    ["coffre", "Coffre", "floor", against("n")],
    ["chalit", "Lit de cellule", "floor", against("n", { table: 0.45 })],
    ["fauteuil-barbier", "Siège barbier"],
    ["banc-eglise", "Banc", "floor", against("s")],
    ["autel", "Autel", "floor", against("n", { table: 0.96 })],
    ["pupitre", "Pupitre"],
    ["enclume", "Enclume"],
    ["soufflet", "Soufflet", "floor", { up: 0.42 }],
    ["charbon", "Charbon"],
    ["grille-guichet", "Guichet", "top", top(0.12)],
    ["registre-hotel", "Registre", "top", top(0.1)],
    ["sonnette", "Sonnette", "top"],
    ["cafetiere", "Cafetière", "top"],
    ["bocal-dents", "Bocal de dents", "top"],
    ["lingots", "Lingots", "top"],
    ["pieces-or", "Pièces d’or", "top"],
    ["chat", "Chat endormi", "top"],
    ["punaise", "Punaise", "top"],
    ["valises", "Valises", "floor", against("n")],
    ["sac", "Sac", "floor", against("n")],
    ["seau", "Seau", "floor", against("n")],
    ["crachoir", "Crachoir", "floor", against("n")],
    ["pot", "Pot de chambre", "floor", against("n")],
    ["balai", "Balai", "floor", against("n")],
    ["echelle", "Échelle", "floor", against("n")],
    ["corde", "Corde"],
    ["selle", "Selle", "floor", { up: 0.3 }],
  ],
  // (ce qu'ils font en jeu : breakables.ts)
  fragile: [
    ["bouteille", "Bouteille", "top"],
    ["cruche", "Cruche", "top"],
    ["vase", "Vase", "top"],
    ["lampe", "Lampe à huile", "top"],
    ["pasteque", "Pastèque", "top"],
  ],
  walls: [
    ["porte-chapeaux", "Patère", "wall", hung(1.7)],
    ["ratelier", "Râtelier", "wall", hung(0)],
    ["outils", "Outils", "wall", hung(0.4)],
    ["cible", "Cible", "wall", hung(1.6)],
    ["roue-fortune", "Roue malchance", "wall", hung(1.75)],
    ["miroir-barbier", "Miroir", "wall", { ...hung(0.8, "e"), table: 0.08 }],
    ["crane-boeuf", "Crâne de bœuf", "wall", hung(1.9)],
    ["plaque", "Plaque", "wall", hung(1.8)],
    ["banjo", "Banjo", "wall", hung(1.1)],
    ["corde-murale", "Corde au mur", "wall", hung(1.8)],
    ["collier", "Collier", "wall", hung(1.7)],
    ["fers-a-cheval", "Fer à cheval", "wall", hung(2)],
    // (ce qui est d'une église : il faut y mettre une pièce)
    ["tronc", "Offrandes", "wall", hung(0)],
    ["porte-coffre", "Chambre forte", "wall", hung(1, "e")],
    ["enseigne-barbier", "Poteau barbier", "wall", hung(1.1)],
    // (sans chaîne : au ras du plafond)
    ["enseigne-dent", "Enseigne dent", "ceiling", { up: 3.4 }],
    // (l'angle du nord et de l'ouest)
    ["toile-araignee", "Toile araignée", "corner", hung(3.35)],
  ],
  lights: [
    ["lustre-roue", "Lustre", "ceiling", { up: 2.3 }],
    // (à l'air libre, elle s'accroche à un mur)
    ["lanterne", "Lanterne", "ceiling", hung(2.6)],
    ["bougie", "Bougie", "top"],
  ],
  outside: [
    ["cactus", "Cactus"],
    ["touffe-seche", "Herbe sèche"],
    ["pierre", "Pierre"],
    ["abreuvoir", "Abreuvoir"],
    ["charrette-foin", "Charrette"],
    ["diligence", "Diligence"],
    ["cheval", "Cheval"],
    ["ane", "Âne"],
    ["poule", "Poule"],
    ["niche", "Niche"],
    ["puits", "Puits"],
    ["latrines", "Latrines"],
    ["fagot", "Bûches", "floor", against("n")],
    ["fourche", "Fourche", "floor", against("n")],
    ["etal-primeurs", "Étal", "floor", top(0.6)],
    ["poteau-directions", "Directions", "floor", top(2.06)],
    ["panneau-gare", "Panneau gare"],
    ["ecriteau", "Écriteau"],
    ["pancarte", "Pancarte"],
    ["linge-long", "Linge"],
    ["chateau-eau", "Château d’eau"],
    ["tombe", "Tombe", "floor", top(1.02)],
    ["croix-pierre", "Croix", "floor", top(1.15)],
    ["fleurs-tombe", "Fleurs"],
    ["crane", "Crâne"],
    ["crottin", "Crottin"],
    ["oiseau-noir", "Vautour", "top"],
  ],
};

const specsOf = (rows: Rows, era?: Era): ObjectSpec[] =>
  (Object.entries(rows) as [Family, readonly Row[]][]).flatMap(
    ([family, all]) =>
      all.map(([name, title, hold = "floor", more]): ObjectSpec => {
        const id = era ? `${era}/${name}` : name;
        const [box, weight] = SIZES[id]!;
        const triangles = countOf(id, weight);
        const spec = { id, name: title, family, hold, box, triangles };
        return { ...spec, ...(era ? { era } : {}), ...more };
      }),
  );

/**
 * Tout ce qu'on peut poser, univers par univers, puis famille par famille, dans l'ordre où
 * on le montre ; les figurants, de tous les univers, à la fin
 */
export const OBJECTS: readonly ObjectSpec[] = [
  ...specsOf(ROWS),
  ...specsOf(TOWER_ROWS, "tower"),
  ...specsOf(CASTLE_ROWS, "castle"),
  ...specsOf(VILLA_ROWS, "manor"),
  ...specsOf(ALLEY_ROWS, "alley"),
  ...specsOf(PLANET_ROWS, "planet"),
  ...specsOf(KARAOKE_ROWS, "karaoke"),
  ...EXTRAS,
];

const known = new Map(OBJECTS.map((one) => [one.id, one]));

export const objectOf = (id: string): ObjectSpec | undefined => known.get(id);

/** Une forme de collision s'arrête au dixième près : le dessus d'un meuble en est proche */
const NEAR = { below: 0.05, above: 0.1 } as const;
const tops = new Map<string, Box | null>();

/** La partie du dessus où l'on peut poser quelque chose, sans dossier, miroir ni clavier */
export function tableOf({ id, box, table }: ObjectSpec): Box | null {
  let found = tops.get(id);
  if (found === undefined && table !== undefined) {
    const flat = SHAPES[id]?.boxes.filter(
      ([, , , , high]) =>
        high > table - NEAR.below && high < table + NEAR.above,
    );
    const all = flat?.length ? flat : [box];
    const edge = (k: number, pick: (...of: number[]) => number) =>
      pick(...all.map((one) => one[k]!));
    found = [
      ...([edge(0, Math.min), table, edge(2, Math.min)] as const),
      ...([edge(3, Math.max), table, edge(5, Math.max)] as const),
    ];
  }
  tops.set(id, (found ??= null));
  return found;
}
