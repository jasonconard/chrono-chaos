import type { CastId, Undead } from "./cast";

/** Les façons de courir ; sans elles, la course ordinaire */
export const GAITS = [
  ...(["balourd", "gorille", "patte", "savant"] as const),
  ...(["cour", "ninja", "danseur", "militaire"] as const),
  ...(["robot", "cowboy", "marin", "trouillard"] as const),
  "macabre",
] as const;
export type GaitId = (typeof GAITS)[number];

/** Qui court comment. En ajouter un : son nom dans une ligne. */
const RUNNERS: Readonly<Record<GaitId, readonly CastId[]>> = {
  balourd: [
    "barnabe",
    "donato",
    "gaston",
    "noel",
    "barbotin",
    "ponpon",
    "ronfle",
  ],
  gorille: ["grok", "sigrun", "grabuge"],
  patte: ["suaire", "compost", "canape", "rogaton"],
  savant: ["demesure", "girolle", "soupape"],
  cour: [
    ...(["melisande", "rosa", "ada", "margot", "hortense"] as const),
    ...(["victoria", "monica"] as const),
  ],
  ninja: ["goro", "nyx", "katya"],
  danseur: ["johnny", "sunny", "eddie", "cabriole", "reiko"],
  militaire: ["otto", "vrac", "thermidor", "tibere", "wasabi", "kenji"],
  robot: ["firmin", "toner", "planton", "brutus"],
  cowboy: ["cowboy", "piquant", "bruno"],
  marin: ["rascasse", "alba", "malo"],
  trouillard: ["kevin", "lenny", "broutille", "ramier"],
  macabre: ["frisson"],
};

const BY_CAST = new Map(
  GAITS.flatMap((gait) => RUNNERS[gait].map((cast) => [cast, gait] as const)),
);

/** Jusqu'aux pieds : une grande foulée ferait sortir la chaussure à travers l'étoffe */
const LONG: ReadonlySet<string | undefined> = new Set([
  ...["tenue-gothique-longue", "tenue-annees30", "tenue-princesse"],
  ...["tenue-kimono", "tenue-kimono-lys"],
]);

interface Clothed {
  readonly gait?: GaitId;
  readonly pieces?: { readonly tenue?: string };
}

interface Runner {
  readonly cast: CastId;
  readonly undead?: Undead | null;
  readonly made?: { readonly look: Clothed } | null;
}

/** Celle d'un personnage créé qui n'en a pas choisi : sa robe décide */
export const usualGait = ({ pieces }: Clothed): GaitId | null =>
  LONG.has(pieces?.tenue) ? "cour" : null;

/** Sa façon de courir ; un personnage créé a celle qu'on lui a choisie */
export function gaitOf({ cast, made, undead }: Runner): GaitId | null {
  if (made) {
    const { look } = made;
    return look.gait ?? (undead === "zombie" ? "patte" : usualGait(look));
  }
  return BY_CAST.get(cast) ?? null;
}

/** Dans la horde, un zombie traîne la patte, sauf celui qui danse ; un mutant court */
export const feralGait = (who: Runner): GaitId | null =>
  who.undead !== "zombie"
    ? null
    : gaitOf(who) === "macabre"
      ? "macabre"
      : "patte";
