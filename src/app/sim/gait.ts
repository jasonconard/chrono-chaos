import type { CastId, Undead } from "./cast";

/** Les façons de courir ; sans elles, la course ordinaire */
export const GAITS = [
  ...(["balourd", "gorille", "patte", "savant"] as const),
  ...(["cour", "ninja", "danseur", "militaire"] as const),
  ...(["robot", "cowboy", "marin", "trouillard"] as const),
] as const;
export type GaitId = (typeof GAITS)[number];

/** Qui court comment. En ajouter un : son nom dans une ligne. */
const RUNNERS: Readonly<Record<GaitId, readonly CastId[]>> = {
  balourd: ["barnabe", "donato", "gaston", "noel", "barbotin"],
  gorille: ["grok", "sigrun", "grabuge"],
  patte: ["suaire", "compost", "canape", "rogaton"],
  savant: ["demesure", "girolle", "soupape"],
  cour: ["melisande", "rosa", "ada", "margot", "hortense"],
  ninja: ["goro", "nyx", "katya"],
  danseur: ["johnny", "sunny", "eddie", "cabriole"],
  militaire: ["otto", "vrac", "thermidor", "tibere"],
  robot: ["firmin", "toner", "planton", "brutus"],
  cowboy: ["cowboy", "piquant", "bruno"],
  marin: ["rascasse", "alba", "malo"],
  trouillard: ["kevin", "lenny", "broutille", "ramier"],
};

const BY_CAST = new Map(
  GAITS.flatMap((gait) => RUNNERS[gait].map((cast) => [cast, gait] as const)),
);

interface Runner {
  readonly cast: CastId;
  readonly undead?: Undead | null;
  readonly made?: { readonly look: { readonly gait?: GaitId } } | null;
}

/** Sa façon de courir ; un personnage créé a celle qu'on lui a choisie */
export function gaitOf({ cast, made, undead }: Runner): GaitId | null {
  if (made) {
    return made.look.gait ?? (undead === "zombie" ? "patte" : null);
  }
  return BY_CAST.get(cast) ?? null;
}
