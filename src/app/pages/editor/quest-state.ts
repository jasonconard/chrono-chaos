import { Injectable, computed, inject } from "@angular/core";
import type { QuestKind } from "../../craft/blueprint";
import {
  BOUNDS,
  FRAGILE,
  SMASH_TIME,
  fragileIn,
  hasQuest,
  isMarked,
  withQuest,
} from "../../craft/quests";
import { CheckState } from "./check-state";
import { EditorState } from "./editor-state";
import { PointsState } from "./points-state";

/** Ce qu'on pose pour chaque défi */
const MARKS = { race: "anneau", range: "carton" } as const;

const many = (count: number, name: string): string =>
  `${count} ${name}${count > 1 ? (name.endsWith("eau") ? "x" : "s") : ""}`;

/** Le défi de la carte : lequel, ce qu'il lui faut, et s'il est prêt */
@Injectable()
export class QuestState {
  private readonly state = inject(EditorState);
  private readonly points = inject(PointsState);
  private readonly check = inject(CheckState);

  readonly kind = computed(() => this.state.plan().quest?.kind ?? null);
  /** Ce qui se pose pour ce défi ; nul s'il n'y a rien à poser */
  readonly mark = computed(() => {
    const kind = this.kind();
    return kind && isMarked(kind) ? MARKS[kind] : null;
  });
  readonly marking = computed(() => this.points.brush()?.kind === "mark");
  readonly ready = computed(() => hasQuest(this.state.plan()));
  /** Le temps du casse-tout (s) */
  readonly time = computed(() => this.state.plan().quest?.time ?? SMASH_TIME);

  /** Où l'on en est, et ce qu'il reste à faire */
  readonly line = computed((): string => {
    const plan = this.state.plan();
    const kind = this.kind();
    const count = plan.marks?.length ?? 0;
    if (kind && plan.spawns.length === 0) {
      return "Il faut un départ : onglet « Jeu »";
    }
    switch (kind) {
      case null:
        return "Un défi se tente seul, et part avec la carte : à vos amis de battre votre score.";
      case "race":
        return count < BOUNDS.race.least
          ? `${many(count, "anneau")} : il en faut ${BOUNDS.race.least} au moins`
          : `${many(count, "anneau")}, à passer dans l’ordre`;
      case "range": {
        const unseen = (this.check.report()?.faults ?? []).filter(
          ({ kind }) => kind === "unseen",
        ).length;
        return count < BOUNDS.range.least
          ? `${many(count, "carton")} : il en faut ${BOUNDS.range.least} au moins`
          : unseen
            ? `${many(unseen, "carton")} ${many(unseen, "invisible").slice(`${unseen} `.length)} depuis « Votre départ »`
            : `${many(count, "carton")}, à toucher en 1 min depuis « Votre départ »`;
      }
      case "smash": {
        const fragile = fragileIn(plan);
        return fragile < FRAGILE
          ? `${many(fragile, "objet")} à casser : posez-en dans « Décor »`
          : `${many(fragile, "objet")} à casser`;
      }
      case "siege":
        return plan.gates?.length
          ? "La horde arrive, une seule vie : tenir le plus longtemps"
          : "La horde arrive de partout, une seule vie : tenir le plus longtemps";
    }
  });

  /** Change de défi ; `null` le retire. On pose ses marques dans la foulée */
  choose(kind: QuestKind | null): void {
    const { state, points } = this;
    const plan = withQuest(state.plan(), kind);
    state.choose(null);
    if (plan !== state.plan()) {
      state.commit({ plan, picked: null });
    }
    points.brush.set(kind && isMarked(kind) ? { kind: "mark" } : null);
  }

  last(time: number): void {
    const { state } = this;
    state.commit({
      plan: {
        ...state.plan(),
        quest: { kind: "smash", ...(time !== SMASH_TIME && { time }) },
      },
      picked: null,
    });
  }
}
