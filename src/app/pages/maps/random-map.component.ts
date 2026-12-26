import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { Router } from "@angular/router";
import { type Blueprint, ERAS } from "../../craft/blueprint";
import {
  EXTENTS,
  SHAPES,
  type Shape,
  type Wish,
  anyWish,
} from "../../craft/invent";
import { SHELF, newMapId } from "../../game/map-shelf";
import { keepParcel } from "../../game/parcel";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import {
  type Question,
  QuestionComponent,
} from "../../shared/question.component";
import type { Board } from "../editor/board";
import { SOILS } from "../editor/labels";
import { ChoiceRowComponent } from "./choice-row.component";
import { REFUSED } from "./refused";
import { TurntableComponent } from "./turntable.component";

const SHAPE_NAMES: Readonly<Record<Shape, string>> = {
  ...{ duel: "Duel", arena: "Arène", street: "Rue" },
  ...{ building: "Bâtiment", valley: "Vallée" },
};
/** La photo ne retient pas plus longtemps en partant (ms) */
const PATIENCE = 1500;

const anySeed = () => Math.floor(Math.random() * 1e9);

/** Une carte tirée au hasard : on la relance jusqu'à ce qu'elle plaise */
@Component({
  selector: "app-random-map",
  imports: [
    BackdropComponent,
    ChoiceRowComponent,
    IconComponent,
    PadMenuDirective,
    QuestionComponent,
    TurntableComponent,
  ],
  templateUrl: "./random-map.component.html",
  styleUrl: "./random-map.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RandomMapComponent {
  protected readonly shapes = SHAPES.map((id) => ({
    ...{ id, name: SHAPE_NAMES[id] },
  }));
  protected readonly soils = ERAS.map((id) => ({ id, name: SOILS[id].name }));
  protected readonly extents = EXTENTS.map((id) => ({ id, name: `${id} m` }));
  protected readonly wish = signal<Wish>(anyWish(anySeed()));
  /** La carte sous les yeux ; celle d'avant y reste pendant qu'on en tire une autre */
  protected readonly plan = signal<Blueprint | null>(null);
  protected readonly phase = signal<"waiting" | "ready" | "failed">("waiting");
  protected readonly roofs = signal(false);
  protected readonly asking = signal<Question | null>(null);
  /** On s'en va avec elle */
  private readonly leaving = signal(false);
  protected readonly ready = computed(
    () => this.phase() === "ready" && !this.leaving(),
  );
  private readonly table = viewChild.required(TurntableComponent);
  private readonly shelf = inject(SHELF);
  private readonly router = inject(Router);
  /** Le rang du dernier tirage : les autres n'ont plus rien à montrer */
  private turn = 0;
  private go: () => void = () => undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.turn = -1));
    afterNextRender(() => void this.draw());
  }

  protected choose(part: Partial<Wish>) {
    this.wish.update((wish) => ({ ...wish, ...part }));
    void this.draw();
  }

  /** Tire une carte neuve ; seule la dernière demandée se montre */
  protected async draw() {
    if (this.leaving()) {
      return;
    }
    const turn = ++this.turn;
    this.phase.set("waiting");
    try {
      const board = await this.table().open();
      const plan =
        turn === this.turn && (await board.invent(this.wish(), anySeed()));
      if (!plan || turn !== this.turn) {
        return;
      }
      const weight = await this.show(board, plan, this.roofs());
      if (weight !== null && turn === this.turn) {
        // (elle n'est pas encore peinte : la vue d'avant ne saute pas)
        this.table().frame(plan.ground ?? { x: 0, z: 0, w: 40, d: 40 });
        this.plan.set(plan);
        this.phase.set("ready");
      }
    } catch (error) {
      if (turn === this.turn) {
        console.warn(error);
        this.phase.set("failed");
      }
    }
  }

  /** Avec les toits, ou le rez-de-chaussée ouvert */
  protected async flip() {
    this.roofs.update((on) => !on);
    try {
      await this.show(await this.table().open(), this.plan()!, this.roofs());
    } catch (error) {
      console.warn(error);
      this.phase.set("failed");
    }
  }

  protected leave(to: "editor" | "game") {
    if (this.ready()) {
      this.leaving.set(true);
      void this.keep(to);
    }
  }

  /** (l'appareil a refusé : la carte dure le temps de la page, on y va quand même) */
  protected answer() {
    this.asking.set(null);
    this.go();
  }

  protected back() {
    if (this.asking()) {
      this.answer();
    } else {
      void this.router.navigate(["/cartes/nouvelle"]);
    }
  }

  private async keep(to: "editor" | "game") {
    const plan = this.plan()!;
    const key = newMapId();
    const photo = await this.photograph(plan);
    const kept = await keepParcel(this.shelf, { key, by: "", plan, photo });
    // (le retour du téléphone ne ramène pas ici : on y tirerait une autre carte)
    const [path, queryParams] =
      to === "editor"
        ? (["/editeur", { id: key }] as const)
        : (["/jeu", { carte: key, retour: "editeur" }] as const);
    this.go = () =>
      void this.router.navigate([path], { queryParams, replaceUrl: true });
    if (kept) {
      this.go();
    } else {
      this.asking.set(REFUSED);
    }
  }

  /** Sa vignette, sans les toits ; vide si elle se fait attendre */
  private async photograph(plan: Blueprint): Promise<string> {
    const shoot = async () => {
      const board = await this.table().open();
      if (this.roofs()) {
        await this.show(board, plan, false);
      }
      return board.photo();
    };
    const wait = new Promise<string>((done) =>
      setTimeout(() => done(""), PATIENCE),
    );
    return Promise.race([shoot().catch(() => ""), wait]);
  }

  private show(board: Board, plan: Blueprint, roofs: boolean) {
    return board.show(plan, { level: 0, roofs });
  }
}
