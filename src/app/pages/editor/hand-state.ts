import { Injectable, computed, inject } from "@angular/core";
import type { Rect } from "../../craft/blueprint";
import { DRESSES } from "../../craft/dresses";
import { DecorState } from "./decor-state";
import { EditorState } from "./editor-state";
import { HouseState } from "./house-state";

type Spot = Readonly<{ x: number; z: number }>;

/** Ce qu'on tient, si cela se range sur la grille : une salle, un escalier, un bâtiment */
interface Block {
  readonly name: string;
  /** Comment le poser */
  readonly about: string;
  readonly rect: Rect;
  /** Son milieu, là où est le doigt */
  readonly middle: Spot;
  /** Il tient là */
  readonly ok: boolean;
}

/** Ce qu'on tient ou qu'on a choisi, quoi que ce soit : chaque geste va à qui s'en occupe */
@Injectable()
export class HandState {
  private readonly state = inject(EditorState);
  private readonly decor = inject(DecorState);
  private readonly houses = inject(HouseState);

  readonly held = computed((): Block | null => {
    const [room, house] = [this.state.held(), this.houses.held()];
    if (room) {
      const { name, middle, outcome, at, stamp } = room;
      return {
        ...{ name, middle, ok: "plan" in outcome },
        about: "Traînez-la, ou touchez où la mettre",
        rect: { ...at, w: stamp.w, d: stamp.d },
      };
    }
    return (
      house && {
        ...{ name: house.name, middle: house.middle, ok: this.houses.ready() },
        about: "Traînez, ou touchez où poser",
        rect: this.houses.frame()!,
      }
    );
  });
  /** On tient quelque chose, un objet ou un lot compris */
  readonly holding = computed(() => !!this.held() || !!this.decor.carried());
  readonly middle = computed(
    (): Spot | null =>
      this.decor.carried()?.middle ?? this.held()?.middle ?? null,
  );

  /** Ce qui est bâti et choisi : son nom, et ce qu'il faut en savoir */
  readonly chosen = computed(() => {
    const hall = this.state.hall();
    if (this.held()) {
      return null;
    }
    if (hall) {
      const size = `${hall.w} × ${hall.d} m`;
      return {
        name: DRESSES[hall.dress]?.name ?? "Salle",
        about: hall.tall === 2 ? `${size}, deux étages` : size,
      };
    }
    return this.houses.house()
      ? { name: this.houses.name(), about: "De Trou-les-Mouches" }
      : this.state.built()
        ? { name: "Escalier", about: "Monte d’un étage" }
        : null;
  });

  /** Ce qu'on tient passe avant ce qui est choisi */
  private readonly owner = computed(() => {
    const { state, decor, houses } = this;
    return decor.carried()
      ? decor
      : this.held()
        ? state.held()
          ? state
          : houses
        : decor.thing()
          ? decor
          : houses.house()
            ? houses
            : state;
  });
  /** Ce qu'il faut savoir de ce qu'on tient, et les points au sol qu'il couvre */
  readonly news = computed(() => {
    const held = this.held();
    const marks = held ? null : this.decor.carried() && this.decor.marks();
    if (!held && !marks) {
      return null;
    }
    const spots: readonly (readonly [number, number])[] = held
      ? [
          [held.rect.x, held.rect.z],
          [held.rect.x + held.rect.w, held.rect.z + held.rect.d],
        ]
      : marks!.outlines.flatMap(({ floor }) => floor);
    const ok = held ? held.ok : !!marks!.ok;
    // (le trait d'un bâtiment est bleu, celui du reste est vert)
    return { ok, text: this.owner().word(), spots, blue: !!this.houses.held() };
  });

  /** La carte de la maquette : l'objet qu'on déplace se dessine à part */
  readonly seen = computed(
    () =>
      this.decor.carried()?.base.plan ??
      this.houses.seen() ??
      this.state.seen(),
  );
  readonly marks = computed(() => this.decor.marks() ?? this.houses.marks());

  /** Décolle la salle, l'escalier ou le bâtiment choisi */
  move(): void {
    (this.houses.house() ? this.houses : this.state).move();
  }

  /** Amène ce qu'on tient à cet endroit (m) */
  aim(x: number, z: number): void {
    this.owner().aim(x, z);
  }

  turn(): void {
    this.owner().turn();
  }

  copy(): void {
    if (!this.holding()) {
      this.owner().copy();
    }
  }

  /** Supprime ce qui est choisi ; ce qu'on tient se lâche d'abord */
  remove(): void {
    if (!this.holding()) {
      this.state.remove();
    }
  }

  /** Vrai : posé */
  put(): boolean {
    return this.owner().put();
  }

  /** Le lâche, sans le poser */
  cancel(): void {
    this.decor.cancel();
    this.houses.cancel();
    this.state.cancel();
  }
}
