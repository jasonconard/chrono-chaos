import type { Part } from "./hud-state";
import type { Scoreboard } from "./standings";

/** Le temps restant qui s'annonce (s) */
const TIMES: Readonly<Record<number, string>> = {
  60: "Encore une minute !",
  30: "Encore 30 secondes !",
  10: "Encore 10 secondes !",
};
/** Les victimes restantes qui s'annoncent */
const KILLS: Readonly<Record<number, string>> = {
  3: "ncore 3 victimes !",
  1: "ncore une victime !",
};

export type Board = Pick<
  Scoreboard,
  "mode" | "goal" | "score" | "rival" | "rivalScore"
> & { readonly left: number };

/** La fin approche : ce qu'il faut annoncer en grand, une seule fois par partie */
export class Milestones {
  private left = 0;
  private kills = 0;

  /** À appeler quand on veut : ce qui vient d'être franchi, ou rien */
  step(board: Board): readonly Part[] | null {
    const { mode, goal, score, rival, rivalScore } = board;
    let news: readonly Part[] | null = null;
    // (le chrono d'un compte à rebours est à chacun, et remonte)
    if (mode !== "countdown") {
      const mark = crossed(TIMES, this.left, board.left);
      news = mark ? [{ text: mark }] : null;
      this.left = this.left ? Math.min(this.left, board.left) : board.left;
    }
    if (mode === "solo" || mode === "teams") {
      const kills = goal - Math.max(score, rivalScore);
      const mark = crossed(KILLS, this.kills, kills);
      if (mark) {
        news =
          score >= rivalScore
            ? [{ text: `E${mark}` }]
            : [
                { text: rival, side: mode === "teams" ? "them" : null },
                { text: ` : e${mark}` },
              ];
      }
      this.kills = kills;
    }
    return news;
  }

  clear(): void {
    this.left = this.kills = 0;
  }
}

/** Le palier passé entre ces deux valeurs. `from` à 0 : rien de vu avant. */
function crossed(
  marks: Readonly<Record<number, string>>,
  from: number,
  to: number,
): string | null {
  for (const at of Object.keys(marks).map(Number)) {
    if (from > at && to <= at && to > 0) {
      return marks[at]!;
    }
  }
  return null;
}
