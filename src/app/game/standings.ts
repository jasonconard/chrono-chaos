import type { Fighter } from "../sim/fighter";

export interface Rank {
  readonly name: string;
  readonly kills: number;
  readonly deaths: number;
  readonly me: boolean;
}

/** Du meilleur au dernier ; à égalité, le moins abattu passe devant */
export const standings = (
  fighters: readonly Fighter[],
  me: Fighter,
): readonly Rank[] =>
  [...fighters]
    .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths)
    .map((f) => ({
      ...{ name: f.name, kills: f.kills, deaths: f.deaths, me: f === me },
    }));
