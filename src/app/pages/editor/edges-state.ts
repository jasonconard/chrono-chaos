import { Injectable, computed, inject, signal } from "@angular/core";
import {
  type Blueprint,
  type Rim,
  SIDES,
  type Side,
} from "../../craft/blueprint";
import { EditorState } from "./editor-state";

/** Met ce bord sur ces côtés ; une clôture ne s'écrit pas. Rien de neuf : la même carte */
function rimmed(plan: Blueprint, sides: readonly Side[], rim: Rim): Blueprint {
  const { edges = {} } = plan;
  if (sides.every((side) => (edges[side] ?? "fence") === rim)) {
    return plan;
  }
  const next = SIDES.flatMap((side) => {
    const now = sides.includes(side) ? rim : (edges[side] ?? "fence");
    return now === "fence" ? [] : [[side, now] as const];
  });
  return {
    ...plan,
    edges: next.length > 0 ? Object.fromEntries(next) : undefined,
  };
}

/** Ce qui ferme chaque côté du terrain */
@Injectable()
export class EdgesState {
  private readonly state = inject(EditorState);

  /** Pourquoi cette carte n'en a pas ; vide : elle en a */
  readonly off = computed(() =>
    this.state.plan().ground
      ? ""
      : "Cette carte n’a pas de terrain : elle n’a donc pas de bords",
  );
  /** Le côté qu'on règle */
  readonly side = signal<Side>("s");
  /** L'onglet est ouvert */
  readonly open = signal(false);
  /** Le côté à montrer sur la maquette */
  readonly shown = computed(() =>
    this.open() && !this.off() ? this.side() : null,
  );

  /** Ce qui ferme le côté qu'on règle */
  readonly rim = computed(() => this.rimOf(this.side()));
  /** Les quatre sont déjà pareils */
  readonly even = computed(() =>
    SIDES.every((side) => this.rimOf(side) === this.rim()),
  );

  rimOf(side: Side): Rim {
    return this.state.plan().edges?.[side] ?? "fence";
  }

  set(rim: Rim): void {
    this.state.change((plan) => rimmed(plan, [this.side()], rim));
  }

  /** Le bord de ce côté, sur les quatre */
  spread(): void {
    this.state.change((plan) => rimmed(plan, SIDES, this.rim()));
  }
}
