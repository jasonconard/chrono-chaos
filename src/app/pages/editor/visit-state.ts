import { Injectable, computed, inject, signal } from "@angular/core";
import type { Lot } from "../../craft/lots";
import type { ObjectSpec } from "../../craft/objects";
import { isPlacard } from "../../craft/placards";
import type { Sight } from "../../craft/sight";
import type { VisitOrder } from "../../game/visit-orders";
import type { Ray } from "../../sim/ray";
import { DecorState } from "./decor-state";
import { EditorState, type Tab } from "./editor-state";

/** Un meuble dépasse son bord : de quoi poser près du bord d'une table (m) */
const BRIM = 0.6;
/** Moins que cela, on n'a pas bougé (m) */
const STILL = 0.01;

/**
 * Ce qu'on fait de sa carte pendant qu'on la visite. Ce qu'on vise est « choisi », comme
 * sur la maquette : les mêmes gestes marchent, et le même historique les défait.
 */
@Injectable()
export class VisitState {
  private readonly state = inject(EditorState);
  private readonly decor = inject(DecorState);

  /** La carte telle qu'on la voit : sans ce qu'on tient, dessiné à part */
  readonly seen = computed(
    () => this.decor.carried()?.base.plan ?? this.state.plan(),
  );
  /** À combien de mètres est ce qu'on vise */
  readonly far = signal(0);
  private readonly adding = signal(false);
  /** La bande est ouverte : on choisit quoi ajouter, ou par quoi remplacer */
  readonly shopping = computed(() => this.adding() || this.decor.swapping());

  /** Devant soi : là où arrive ce qu'on prend dans la bande */
  private ahead = { x: 0, z: 0, level: 0 };
  private before: { readonly level: number; readonly tab: Tab } | null = null;

  /** On descend dans la carte */
  enter(): void {
    this.before = { level: this.state.level(), tab: this.state.tab() };
    this.state.choose(null);
  }

  /** On remonte : l'étage qu'on regardait, et rien en main */
  leave(): void {
    this.close();
    this.decor.cancel();
    this.state.choose(null);
    if (this.before) {
      this.state.level.set(this.before.level);
      this.state.tab.set(this.before.tab);
      this.before = null;
    }
  }

  /** Le regard, plusieurs fois par seconde */
  gaze(sight: Sight, ray: Ray): void {
    if (this.shopping()) {
      return;
    }
    const { decor, state } = this;
    const { far, up, ...where } = sight.reach(ray);
    this.ahead = where;
    if (decor.carried()) {
      state.level.set(where.level);
      const straight = sight.onGrid(ray);
      const [x, , z] = straight.from;
      const top = decor.over(straight);
      const near = top && Math.hypot(top.x - x, top.z - z) < far + BRIM;
      this.aim(near ? top : where, up);
      return;
    }
    const found = sight.aim(ray);
    const now = state.picked();
    const at = now?.kind === "thing" ? now.at : null;
    if (found && found.at !== at) {
      state.choose({ kind: "thing", at: found.at });
      // (le prendre en main part de son étage)
      state.level.set(decor.thing()?.level ?? 0);
    } else if (!found && now) {
      state.choose(null);
    }
    this.far.set(found ? Math.max(1, Math.round(found.far)) : 0);
  }

  order(one: VisitOrder): void {
    const { decor, state } = this;
    if (this.shopping()) {
      return;
    }
    if (decor.carried()) {
      switch (one) {
        case "hold":
          return void decor.put();
        case "turn":
        case "swap":
          return decor.turn();
        case "add":
          return decor.magnet.set(!decor.magnet());
        case "cancel":
        case "remove":
        case "undo":
          return this.drop();
        default:
          return;
      }
    }
    switch (one) {
      case "hold":
        return decor.lift();
      case "turn":
        return decor.turn();
      case "swap": {
        const thing = decor.thing();
        return thing && isPlacard(thing) ? decor.compose() : decor.replace();
      }
      case "copy":
        return decor.copy();
      case "remove":
        return decor.thing() ? state.remove() : undefined;
      case "add":
        return this.adding.set(!state.isFull());
      case "undo":
      case "redo":
        state[one]();
        // (l'historique peut avoir choisi une salle : ici, on ne choisit qu'en visant)
        return state.choose(null);
    }
  }

  /** Ce qu'on a choisi dans la bande : en main, ou à la place de ce qu'on vise */
  take(what: ObjectSpec | Lot): void {
    this.state.level.set(this.ahead.level);
    this.decor.take(what, this.ahead);
    if (!this.decor.swapping()) {
      this.close();
    }
  }

  close(): void {
    this.adding.set(false);
    this.decor.swapping.set(false);
  }

  private drop(): void {
    this.decor.cancel();
    this.state.choose(null);
  }

  private aim(
    { x, z }: { readonly x: number; readonly z: number },
    up: number,
  ): void {
    const { middle, look = Infinity } = this.decor.carried()!;
    if (Math.hypot(middle.x - x, middle.z - z, look - up) > STILL) {
      this.decor.aim(x, z, up);
    }
  }
}
