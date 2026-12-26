import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type { Baked } from "../../craft/workshop";
import { openCraft } from "../../game/craft";
import { loadSettings } from "../../game/settings";
import { isPlacard } from "../../craft/placards";
import type { Arrival, Visitor, Wish } from "../../game/visit";
import { type VisitOrder, visitKey } from "../../game/visit-orders";
import { CrosshairComponent } from "../../hud/crosshair.component";
import { StickComponent } from "../../hud/stick.component";
import type { Device } from "../../input/actions";
import { IconComponent, type IconName } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { UiFeel } from "../../shared/ui-feel";
import { type Free, PlayComponent } from "../play/play.component";
import { DecorBandComponent } from "./decor-band.component";
import { DecorState } from "./decor-state";
import { EditorState } from "./editor-state";
import { SignTextComponent } from "./sign-text.component";
import { VisitState } from "./visit-state";
import { VISITS } from "./visits";

interface Action {
  readonly order: VisitOrder;
  readonly name: string;
  readonly icon: IconName;
  readonly look?: "yes" | "red";
}

const ADD: Action = { order: "add", name: "Ajouter", icon: "plus" };
/** (« Ajouter » ne change jamais de place : c'est le seul bouton toujours là) */
const AIMED: readonly Action[] = [
  { order: "hold", name: "Déplacer", icon: "drag" },
  { order: "turn", name: "Tourner", icon: "turn" },
  { order: "swap", name: "Remplacer", icon: "swap" },
  { order: "copy", name: "Copier", icon: "copy" },
  { order: "remove", name: "Supprimer", icon: "trash", look: "red" },
  ADD,
];
/** On écrit sur une pancarte, au lieu de la remplacer */
const SIGNED: readonly Action[] = AIMED.map((one) =>
  one.order === "swap" ? { ...one, name: "Texte", icon: "pencil" } : one,
);
const HOLDING: readonly Action[] = [
  { order: "turn", name: "Tourner", icon: "turn" },
  { order: "add", name: "Aimant", icon: "magnet" },
  { order: "cancel", name: "Annuler", icon: "close" },
  { order: "hold", name: "Poser", icon: "check", look: "yes" },
];

/** La touche de chaque geste ; au doigt, le bouton suffit */
const HINTS: Readonly<
  Record<Device, Readonly<Partial<Record<VisitOrder, string>>>>
> = {
  touch: {},
  keyboard: {
    ...{ hold: "Clic", turn: "R", swap: "A", copy: "E", add: "F" },
    ...{ remove: "Suppr", cancel: "C", photo: "O", menu: "P" },
  },
  gamepad: {
    ...{ hold: "RT", turn: "X", swap: "Y", copy: "LT", add: "RB" },
    ...{ remove: "Croix bas", cancel: "B", photo: "Croix haut" },
    ...{ menu: "Start", undo: "Croix gauche", redo: "Croix droite" },
  },
};

const coarse = () => window.matchMedia("(pointer: coarse)").matches;

/** On marche dans sa carte, et on y retouche ce qu'on vise ; ou on s'y bat contre des bots */
@Component({
  selector: "app-visit",
  imports: [
    CrosshairComponent,
    DecorBandComponent,
    IconComponent,
    PadMenuDirective,
    PlayComponent,
    SignTextComponent,
    StickComponent,
  ],
  templateUrl: "./visit.component.html",
  styleUrl: "./visit.component.scss",
  providers: [VisitState],
  host: { "(document:keydown)": "press($event)" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisitComponent {
  /** La carte qu'on visite */
  readonly id = input.required<string>();
  readonly from = input.required<Arrival>();
  /** On remonte au plan */
  readonly left = output<void>();
  /** On part pour une vraie partie */
  readonly played = output<void>();

  protected readonly state = inject(EditorState);
  protected readonly decor = inject(DecorState);
  protected readonly visit = inject(VisitState);
  private readonly feel = inject(UiFeel);
  private readonly visits = inject(VISITS);
  private readonly injector = inject(Injector);

  protected readonly phase = signal<"loading" | "ready" | "failed">("loading");
  /** Une partie libre est en cours, ou se prépare */
  protected readonly bots = signal<Free | null>(null);
  protected readonly crowded = signal(false);
  /** La manette et le clavier choisissent des boutons, au lieu de marcher */
  protected readonly menu = signal(false);
  /** Toute la carte se rouvre */
  protected readonly waiting = signal(false);
  protected readonly device = signal<Device>(coarse() ? "touch" : "keyboard");
  protected readonly locked = signal(false);
  protected readonly flash = signal(0);

  protected readonly roaming = computed(
    () =>
      this.phase() === "ready" &&
      !this.crowded() &&
      !this.menu() &&
      !this.decor.writing() &&
      !this.visit.shopping(),
  );
  protected readonly actions = computed((): readonly Action[] => {
    const thing = this.decor.thing();
    if (this.decor.carried() || !thing) {
      return this.decor.carried() ? HOLDING : [ADD];
    }
    return isPlacard(thing) ? SIGNED : AIMED;
  });
  protected readonly hints = computed(() => HINTS[this.device()]);
  /** Ce qu'on vise ou ce qu'on tient, et ce qu'il faut en savoir */
  protected readonly card = computed(() => {
    const held = this.decor.carried();
    if (held) {
      const refused = !!this.decor.landed()?.refused;
      return { name: held.name, about: this.decor.word(), refused };
    }
    const spec = this.decor.spec();
    return (
      spec && {
        ...{ name: spec.name, about: `Visé, à ${this.visit.far()} m` },
        refused: false,
      }
    );
  });

  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly surface = viewChild<ElementRef<HTMLElement>>("surface");
  private readonly stick = viewChild(StickComponent);
  private readonly game = viewChild<PlayComponent>("game");
  private readonly page =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly visitor = signal<Visitor | null>(null);
  /** Où l'on revient, et la lumière déjà calculée */
  private arrival: Arrival | null = null;
  private baked: Baked | null = null;
  private gone = false;

  constructor() {
    this.visit.enter();
    inject(DestroyRef).onDestroy(() => {
      this.gone = true;
      this.visitor()?.dispose();
      this.visit.leave();
    });
    afterNextRender(() => void this.walk());
    effect(() => {
      const [visitor, wish] = [this.visitor(), this.wish()];
      if (visitor) {
        untracked(() => visitor.show(wish));
      }
    });
    effect(() => {
      const on = this.roaming();
      this.visitor()?.roam(on);
      if ((this.menu() || this.visit.shopping()) && this.device() !== "touch") {
        untracked(() => this.focus());
      }
    });
  }

  private readonly wish = computed((): Wish => ({
    ...{ seen: this.visit.seen(), held: this.decor.drawn() },
    ...{ marks: this.decor.marks(), saved: this.state.plan() },
  }));

  /** On descend dans la carte, seul */
  protected async walk() {
    this.phase.set("loading");
    try {
      const visitor = await this.visits.start({
        canvas: this.canvas()!.nativeElement,
        surface: this.surface()!.nativeElement,
        settings: loadSettings(),
        wish: this.wish(),
        from: this.arrival ?? this.from(),
        baked: this.baked,
        onStick: (view) => this.stick()?.move(view),
        onGaze: (sight, ray) => this.visit.gaze(sight, ray),
        onOrder: (order) => this.obey(order),
        onDevice: (device, locked) => {
          this.device.set(device);
          this.locked.set(locked);
        },
        onWait: (on) => this.waiting.set(on),
      });
      if (this.gone) {
        visitor?.dispose();
        return;
      }
      if (!visitor) {
        this.state.say("Il n’y a encore aucun sol où marcher");
        this.climb();
        return;
      }
      this.visitor.set(visitor);
      this.phase.set("ready");
    } catch (error) {
      console.warn(error);
      this.phase.set("failed");
    }
  }

  /** On remonte ; la maquette retrouve son étage avant de se montrer */
  protected climb() {
    this.visit.leave();
    this.left.emit();
  }

  protected play() {
    this.visit.leave();
    this.played.emit();
  }

  /** Cinq bots autour de soi, là où l'on est ; puis de nouveau seul, au même endroit */
  protected async crowd(on: boolean) {
    if (on === this.crowded() || this.phase() === "loading") {
      return;
    }
    if (!on) {
      const pose = this.game()?.pose();
      this.arrival = pose ? { pose } : this.arrival;
      this.bots.set(null);
      this.crowded.set(false);
      this.phase.set("loading");
      // (la visite se redessine sur une toile neuve)
      afterNextRender(() => void this.walk(), { injector: this.injector });
      return;
    }
    const visitor = this.visitor();
    if (!visitor) {
      return;
    }
    this.visit.close();
    this.visit.order("cancel");
    this.menu.set(false);
    this.crowded.set(true);
    this.phase.set("loading");
    // (la lumière du moment sert aussi à la partie)
    this.baked = await visitor.baked();
    if (this.gone) {
      return;
    }
    const pose = visitor.pose();
    this.arrival = { pose };
    this.visitor.set(null);
    visitor.dispose();
    const craft = openCraft(this.id(), this.state.plan());
    craft.baked = this.baked ?? undefined;
    this.bots.set({ craft, pose });
    this.phase.set("ready");
  }

  /** Un geste du clavier ou de la manette */
  private obey(order: VisitOrder) {
    if (!this.roaming()) {
      return;
    }
    if (order === "menu") {
      this.menu.set(true);
    } else if (order === "photo") {
      void this.shoot();
    } else {
      this.visit.order(order);
    }
    if (this.device() !== "touch") {
      this.feel.play("tap");
    }
  }

  protected press(event: KeyboardEvent) {
    if (this.crowded()) {
      return;
    }
    if (this.roaming()) {
      const order = visitKey(event);
      if (order) {
        event.preventDefault();
        this.obey(order);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      this.retreat();
    }
  }

  /** La main revient à la marche */
  protected retreat() {
    this.decor.closeText();
    this.visit.close();
    this.menu.set(false);
  }

  /** Ce qu'on a sous les yeux devient la vignette de la carte */
  protected async shoot() {
    const visitor = this.visitor();
    if (!visitor) {
      return;
    }
    try {
      const photo = await visitor.photo();
      this.state.photograph(photo, true);
      this.flash.update((count) => count + 1);
      this.state.say("Photo prise : c’est la vignette de votre carte");
      await this.state.flush();
    } catch (error) {
      console.warn(error);
      this.state.say("La photo n’a pas pu se faire");
    }
  }

  /** Le premier bouton de ce qui vient de s'ouvrir */
  private focus() {
    const where = this.visit.shopping() ? ".goods button" : "header button";
    setTimeout(() =>
      this.page
        .querySelector<HTMLElement>(where)
        ?.focus({ focusVisible: true } as FocusOptions),
    );
  }
}
