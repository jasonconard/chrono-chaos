import type { CastId } from "../sim/cast";
import { Award, tell } from "../sim/feats";
import type { Fighter } from "../sim/fighter";
import { byRank, campScore, isOut, livesLeft, standing } from "../sim/score";
import type { Look } from "../sim/look";
import type { GameMode, World } from "../sim/world";

export interface Rank {
  readonly name: string;
  readonly cast: CastId;
  /** Le numéro d'un personnage créé ; nul pour la troupe */
  readonly made: string | null;
  /** Son apparence, s'il est créé */
  readonly look: Look | null;
  readonly kills: number;
  readonly deaths: number;
  readonly me: boolean;
  /** De mon camp ; nul hors du mode en équipe */
  readonly mine: boolean | null;
  /** Vies restantes ; nulles hors de la survie */
  readonly lives: number | null;
  /** Combien de temps il a tenu (s) ; nul hors du compte à rebours */
  readonly held: number | null;
  /** Ses succès, et ce qui les explique ; vide tant qu'ils ne sont pas connus */
  readonly feats: readonly { name: string; line: string }[];
}

/** Du meilleur au dernier, camp par camp en équipe */
export const standings = (
  world: World,
  awards: readonly Award[] = [],
): readonly Rank[] =>
  [...world.fighters].sort(byRank(world)).map((f) => ({
    ...{
      name: f.name,
      cast: f.cast,
      made: f.made?.id ?? null,
      look: f.made?.look ?? null,
      kills: f.kills,
      deaths: f.deaths,
      me: f === world.me,
      mine: f.camp === null ? null : f.camp === world.me.camp,
      lives: world.rules.mode === "survival" ? livesLeft(world, f) : null,
      held: world.rules.mode === "countdown" ? heldBy(world, f) : null,
      feats: awards
        .filter(({ who }) => who === f.id)
        .map((award) => tell(award, world)),
    },
  }));

const heldBy = (world: World, who: Fighter): number =>
  (world.match?.played ?? 0) - (isOut(world, who) ? who.since : 0);

/** Ma place, et le mieux placé des autres */
export function placeOf(world: World) {
  const { fighters, me } = world;
  const order = byRank(world);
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

/** Le score en cours, tel que le montre le haut de l'écran */
export interface Scoreboard {
  readonly mode: GameMode;
  /** Mes points, ceux de mon camp, ou mes vies */
  readonly score: number;
  readonly goal: number;
  readonly place: number;
  /** À qui se comparer ; quand on peut être éliminé, combien sont encore debout */
  readonly rival: string;
  readonly rivalScore: number;
}

export function scoreboard(world: World): Scoreboard {
  const { rules, fighters, me } = world;
  const { mode, goal } = rules;
  if (mode === "teams") {
    const score = campScore(fighters, me.camp!);
    const rivalScore = campScore(fighters, me.camp === 0 ? 1 : 0);
    const place = score < rivalScore ? 2 : 1;
    return { mode, score, goal, place, rival: "Eux", rivalScore };
  }
  const { place, rival } = placeOf(world);
  if (mode === "survival") {
    return {
      ...{ mode, place, score: livesLeft(world, me), goal: rules.lives },
      ...{ rival: "debout", rivalScore: standing(world) },
    };
  }
  if (mode === "countdown") {
    return {
      ...{ mode, place, goal, score: me.kills },
      ...{ rival: "debout", rivalScore: standing(world) },
    };
  }
  return {
    ...{ mode, place, goal, score: me.kills },
    ...{ rival: rival?.name ?? "", rivalScore: rival?.kills ?? 0 },
  };
}
