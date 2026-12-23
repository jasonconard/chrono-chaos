import type { CastId } from "../sim/cast";
import { Award, tell } from "../sim/feats";
import type { Fighter } from "../sim/fighter";
import type { World } from "../sim/world";

export interface Rank {
  readonly name: string;
  readonly cast: CastId;
  readonly kills: number;
  readonly deaths: number;
  readonly me: boolean;
  /** Ses succès, et ce qui les explique ; vide tant qu'ils ne sont pas connus */
  readonly feats: readonly { name: string; line: string }[];
}

const order = (a: Fighter, b: Fighter) =>
  b.kills - a.kills || a.deaths - b.deaths;

/** Du meilleur au dernier ; à égalité, le moins abattu passe devant */
export const standings = (
  world: World,
  awards: readonly Award[] = [],
): readonly Rank[] =>
  [...world.fighters].sort(order).map((f) => ({
    ...{
      name: f.name,
      cast: f.cast,
      kills: f.kills,
      deaths: f.deaths,
      me: f === world.me,
      feats: awards
        .filter(({ who }) => who === f.id)
        .map((award) => tell(award, world)),
    },
  }));

/** Ma place, et le mieux placé des autres */
export function placeOf(fighters: readonly Fighter[], me: Fighter) {
  let place = 1;
  let rival: Fighter | null = null;
  for (const other of fighters) {
    if (other !== me) {
      place += order(other, me) < 0 ? 1 : 0;
      rival = !rival || order(other, rival) < 0 ? other : rival;
    }
  }
  return { place, rival };
}
