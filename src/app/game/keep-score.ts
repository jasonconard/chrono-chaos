import { type MapQuest, isDone } from "./map-quests";
import { noted, scoresOf } from "./map-scores";
import type { Shelf } from "./map-shelf";
import type { Outcome } from "./medals";

/** Le score d'un défi, une fois comparé à ceux de sa carte */
export interface KeptScore {
  readonly record: boolean;
  readonly best: number | null;
  /** Faux : l'appareil a refusé de l'enregistrer */
  readonly kept: boolean;
}

/** Garde ce score avec la carte, s'il est le meilleur qu'on y ait fait */
export async function keepScore(
  shelf: Pick<Shelf, "find" | "put">,
  id: string,
  quest: MapQuest,
  outcome: Outcome,
): Promise<KeptScore> {
  // (relue : elle a pu changer dans un autre onglet)
  const map = await shelf.find(id);
  const { map: next, record } =
    map && isDone(quest, outcome)
      ? noted(map, outcome.score)
      : { map, record: false };
  const kept = !record || (await shelf.put(next!));
  return { record, best: (next && scoresOf(next)?.mine) ?? null, kept };
}
