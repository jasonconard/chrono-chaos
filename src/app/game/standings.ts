import type { CastId } from "../sim/cast";
import type { Fighter } from "../sim/fighter";

export interface Rank {
  readonly name: string;
  readonly cast: CastId;
  readonly kills: number;
  readonly deaths: number;
  readonly me: boolean;
}

const order = (a: Fighter, b: Fighter) =>
  b.kills - a.kills || a.deaths - b.deaths;

/** Du meilleur au dernier ; à égalité, le moins abattu passe devant */
export const standings = (
  fighters: readonly Fighter[],
  me: Fighter,
): readonly Rank[] =>
  [...fighters].sort(order).map((f) => ({
    ...{
      name: f.name,
      cast: f.cast,
      kills: f.kills,
      deaths: f.deaths,
      me: f === me,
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
