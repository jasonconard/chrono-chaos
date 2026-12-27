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
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { Router } from "@angular/router";
import { Sounds } from "../../audio/sounds";
import { voiceOf } from "../../audio/voices";
import {
  type Creation,
  MOST_CREATIONS,
  dropCreation,
  findCreation,
  loadCreations,
  newCreationId,
  putCreation,
} from "../../game/creations";
import { loadLoadout, saveLoadout } from "../../game/loadout";
import { type GaitId, usualGait } from "../../sim/gait";
import {
  type Draft,
  channelsOf,
  cheer,
  trot,
  figure,
  colorOf,
  defaultVoice,
  fitLook,
  isUsable,
  paint,
  sameDraft,
  strike,
  wear,
} from "../../game/look-draft";
import { randomFace, randomLook, randomName } from "../../game/look-random";
import { loadSettings } from "../../game/settings";
import { firstPad, stick } from "../../input/gamepad";
import { cleanName } from "../../net/code";
import { OnlineService } from "../../net/online.service";
import { type Catalog, isHidden } from "../../render/look/catalog";
import { BackdropComponent } from "../../shared/backdrop.component";
import {
  type History,
  NOTHING,
  record,
  redo,
  settle,
  undo,
} from "../../shared/history";
import { IconComponent } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import type { CastId } from "../../sim/cast";
import {
  BODIES,
  BODY_IDS,
  type BodyId,
  type Look,
  MOODS,
  type Mood,
  POSES,
  type Pose,
  type Shape,
  type Slot,
} from "../../sim/look";
import { AttitudeComponent } from "./attitude.component";
import { ColorsComponent, type Target } from "./colors.component";
import { IdentityComponent } from "./identity.component";
import { NameFieldComponent } from "./name-field.component";
import { PiecesComponent } from "./pieces.component";
import {
  type Question,
  QuestionComponent,
} from "../../shared/question.component";
import {
  type Step,
  isFace,
  isFeature,
  isHead,
  isIn,
  slotOf,
  stepsOf,
  tabsOf,
} from "./sections";
import { SilhouetteComponent } from "./silhouette.component";
import { STUDIO, type Stage } from "./studio";

const FULL: Question = {
  title: "Liste pleine",
  text: `Vous avez déjà ${MOST_CREATIONS} personnages. Supprimez-en un pour pouvoir en enregistrer un nouveau.`,
  yes: "Compris",
};
const REFUSED: Question = {
  title: "Pas enregistré",
  text: "Cet appareil a refusé l’enregistrement : son stockage est plein ou bloqué. Rien n’a été perdu ici.",
  yes: "Compris",
};

const HINTS: Partial<Record<Slot, string>> = {
  haut: "Choisir un haut enlève la tenue complète.",
  bas: "Choisir un bas enlève la tenue complète.",
  jambes:
    "Cachées pour l’instant : il faut une jupe, un short ou une robe pour les voir.",
  chaussures: "Cachées pour l’instant : cette tenue a ses propres bottes.",
};

/** L'écran où le joueur crée son personnage, ou en modifie un */
@Component({
  selector: "app-creation",
  imports: [
    AttitudeComponent,
    BackdropComponent,
    ColorsComponent,
    IconComponent,
    IdentityComponent,
    NameFieldComponent,
    PadMenuDirective,
    PiecesComponent,
    QuestionComponent,
    SilhouetteComponent,
  ],
  templateUrl: "./creation.component.html",
  styleUrl: "./creation.component.scss",
  host: { "(document:keydown)": "press($event)" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreationComponent {
  /** #/creation?id=… : le personnage à modifier */
  readonly id = input<string>();
  /** ?retour=en-ligne : venu du salon, qui attend */
  readonly retour = input<string>();

  protected made: Creation | null = null;
  protected fallback = "";
  protected readonly step = signal<Step>("identite");
  protected readonly slot = computed(() => slotOf(this.step()));
  /** Le nom de la rubrique ouverte, pour ceux qui n'en voient pas la forme */
  protected readonly tab = computed(
    () => this.tabs().find((tab) => isIn(tab, this.step()))?.name,
  );
  protected readonly onFace = computed(() => isFace(this.step()));
  /** Le visage de près, ou tout le corps : selon la rubrique, puis au choix */
  protected readonly close = linkedSignal(() => isHead(this.step()));
  protected readonly state = signal<"loading" | "ready" | "failed">("loading");
  protected readonly saving = signal(false);
  protected readonly asking = signal<Question | null>(null);
  protected readonly draft = signal<Draft | null>(null);
  protected readonly history = signal<History<Draft>>(NOTHING);
  private readonly catalogs = signal<Partial<Record<BodyId, Catalog>>>({});
  protected readonly bodies = computed(() =>
    BODY_IDS.filter((body) => this.catalogs()[body]),
  );
  private readonly look = computed(() => this.draft()?.look);
  /** Ce qui se coud : changer d'attitude ne rhabille pas */
  private readonly outfit = computed(() => this.look(), { equal: sameOutfit });
  protected readonly manner = computed(
    () => ({
      pose: this.look()?.pose ?? POSES[0],
      mood: this.look()?.mood ?? MOODS[0],
    }),
    { equal: (a, b) => a.pose === b.pose && a.mood === b.mood },
  );
  protected readonly gait = computed(() => this.look()?.gait ?? null);
  protected readonly catalog = computed(
    () => this.catalogs()[this.look()?.body ?? "femme"],
  );
  protected readonly tabs = computed(() => {
    const catalog = this.catalog();
    return catalog ? tabsOf(catalog) : [];
  });
  protected readonly traits = computed(() => {
    const catalog = this.catalog();
    const tabs = catalog ? tabsOf(catalog) : [];
    return tabs.find((tab) => isIn(tab, this.step()))?.parts ?? [];
  });
  protected readonly targets = computed((): readonly Target[] => {
    const [look, slot, catalog] = [this.look(), this.slot(), this.catalog()];
    if (!look || !slot || !catalog || isHidden(look, slot, catalog)) {
      return [];
    }
    return channelsOf(look, slot, catalog).map((id) => ({
      ...{ id, hex: colorOf(look, slot, id, catalog) },
    }));
  });

  /** La pièce choisie ; sous une tenue complète, ni haut ni bas */
  protected readonly worn = computed(() => {
    const [look, slot] = [this.look()!, this.slot()!];
    const under = slot === "haut" || slot === "bas";
    return under && look.pieces.tenue ? undefined : look.pieces[slot];
  });
  /** Pourquoi ce qu'on choisit ici ne se voit pas */
  protected readonly hint = computed(() => {
    const [look, slot, catalog] = [this.look()!, this.slot()!, this.catalog()!];
    return isHidden(look, slot, catalog) ? (HINTS[slot] ?? "") : "";
  });
  /** Un uniforme d'école garde la poitrine du corps */
  protected readonly locked = computed(() => {
    const [look, catalog] = [this.look()!, this.catalog()!];
    return !!catalog.pieces[look.pieces.tenue ?? ""]?.sage;
  });
  protected readonly isIn = isIn;
  protected readonly undo = undo;
  protected readonly redo = redo;

  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly page =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly studio = inject(STUDIO);
  private readonly router = inject(Router);
  private readonly stage = signal<Stage | null>(null);
  /** Le brouillon tel qu'enregistré : rien à perdre tant qu'il n'a pas changé */
  private first: Draft | null = null;
  private sounds: Sounds | null = null;
  private reply: ((yes: boolean) => void) | null = null;
  private left = false;
  /** Enregistré ou supprimé : on part sans rien demander */
  private done = false;

  constructor() {
    // (les autres voient qu'on fait son choix, et la partie peut démarrer)
    const salon = inject(OnlineService);
    salon.choose(true);
    effect(() => {
      if (salon.lobby().step === "ready") {
        this.done = true;
        const queryParams = { mode: "en-ligne" };
        void this.router.navigate(["/jeu"], { queryParams });
      }
    });
    inject(DestroyRef).onDestroy(() => {
      salon.choose(false);
      this.left = true;
      this.stage()?.dispose();
      this.sounds?.dispose();
      this.studio.close();
    });
    afterNextRender(() => {
      this.made = findCreation(this.id() ?? null);
      const count = loadCreations().length;
      this.fallback = this.made?.name ?? `Perso ${count + 1}`;
      if (!this.made && count >= MOST_CREATIONS) {
        void this.ask(FULL);
      }
      try {
        // (dès maintenant : les cris sont prêts au premier appui)
        this.sounds = new Sounds();
        this.sounds.level(loadSettings());
      } catch (error) {
        console.warn(error);
      }
      void this.load();
    });
    effect(() => {
      const tight = isFeature(this.step()) || this.step() === "attitude";
      this.stage()?.frame(this.close(), tight);
    });
    effect(() => {
      const { pose, mood } = this.manner();
      this.stage()?.live(pose, mood);
    });
    effect(() => {
      const [stage, look] = [this.stage(), this.outfit()];
      if (stage && look) {
        untracked(() => void this.dress(stage, look));
      }
    });
  }

  /** Demandé par la route avant de quitter la page */
  mayLeave(): boolean | Promise<boolean> {
    const draft = this.draft();
    if (this.done || !draft || !this.first || sameDraft(draft, this.first)) {
      return true;
    }
    return this.ask({
      title: "Quitter sans enregistrer ?",
      text: "Vos changements seront perdus.",
      ...{ yes: "Quitter", no: "Rester" },
    });
  }

  protected async load() {
    this.state.set("loading");
    try {
      await this.openCatalogs();
      if (!this.stage()) {
        const stage = await this.studio.open(this.canvas().nativeElement);
        if (this.left) {
          stage.dispose();
          return;
        }
        stage.steer = () => {
          const { axes = [] } = firstPad() ?? {};
          return this.asking() ? 0 : stick(axes[2] ?? 0, 0)[0];
        };
        this.stage.set(stage);
      } else {
        await this.dress(this.stage()!, this.look()!);
      }
    } catch (error) {
      this.fail(error);
    }
  }

  /** Un changement, qu'on pourra défaire ; ceux d'un même geste ne comptent qu'une fois */
  protected change(part: Partial<Draft>, gesture: string | null = null) {
    const now = this.draft()!;
    const next = { ...now, ...part };
    if (!sameDraft(now, next)) {
      this.history.update((history) => record(history, now, gesture));
      this.draft.set(next);
    }
  }

  /** Le doigt a quitté la jauge, ou le nom est tapé */
  protected settle() {
    this.history.update(settle);
  }

  protected travel(way: typeof undo | typeof redo) {
    const now = this.draft();
    const moved = now && !this.asking() && way(this.history(), now);
    if (!moved) {
      return;
    }
    this.history.set(moved.history);
    this.draft.set(moved.now);
    // (l'autre corps n'a pas forcément cette partie : pas de barbe pour une femme)
    if (!stepsOf(this.catalog()!).includes(this.step())) {
      const tab = this.tabs().find(({ id }) => isHead(id) && !isFace(id));
      this.step.set((tab ?? this.tabs()[0]!).id);
    }
  }

  /** Une pièce à débloquer que ce personnage portait déjà */
  protected kept(slot: Slot) {
    return this.made?.look.pieces[slot];
  }

  protected wear(slot: Slot, piece: string | null) {
    this.change({ look: wear(this.look()!, slot, piece) });
  }

  protected paint(slot: Slot, { id, hex }: Target, gesture: string | null) {
    const look = paint(this.look()!, slot, id, hex, this.catalog()!);
    this.change({ look }, gesture);
  }

  protected embody(body: BodyId) {
    const { look, voice } = this.draft()!;
    if (body !== look.body) {
      this.change({
        look: fitLook(look, body, this.catalogs()[body]!, this.catalog()),
        voice: defaultVoice(voice, look.body, body),
      });
    }
  }

  protected strike(pose: Pose) {
    this.close.set(false);
    this.change({ look: strike(this.look()!, pose) });
  }

  protected nextPose() {
    const at = POSES.indexOf(this.manner().pose);
    this.strike(POSES[(at + 1) % POSES.length]!);
  }

  protected trot(gait: GaitId | null) {
    this.close.set(false);
    this.change({ look: trot(this.look()!, gait) });
    this.stage()?.run(gait ?? usualGait(this.look()!));
  }

  protected cheer(mood: Mood) {
    this.close.set(true);
    this.change({ look: cheer(this.look()!, mood) });
  }

  protected shape(shape: Shape, gesture: string | null) {
    this.close.set(false);
    this.change({ look: figure(this.look()!, shape) }, gesture);
  }

  /** (l'attitude reste) */
  protected shuffle() {
    const look = randomLook(this.look()!.body, this.catalog()!);
    const { pose, mood } = this.manner();
    const manner = strike(cheer(look, mood), pose);
    this.change({ look: trot(manner, this.gait()) });
  }

  protected shuffleFace() {
    this.change({ look: randomFace(this.look()!, this.catalog()!) });
  }

  protected rename() {
    const { look, name } = this.draft()!;
    this.change({ name: randomName(look.body, name) });
  }

  protected speak(voice: CastId) {
    this.change({ voice });
    const { hit, pitch, groans } = voiceOf(voice);
    this.sounds?.say(hit[0]!, pitch, false, groans);
  }

  /** L1 et R1, ou Page précédente et Page suivante : la rubrique d'à côté */
  protected turn(by: 1 | -1) {
    const catalog = this.catalog();
    const steps = catalog ? stepsOf(catalog) : [];
    const next = steps[steps.indexOf(this.step()) + by];
    if (!next || this.asking()) {
      return;
    }
    this.step.set(next);
    // (la pièce choisie a disparu : sans cela, on repartirait du haut de la page)
    const focus = () =>
      [...this.page.querySelectorAll<HTMLElement>("nav [aria-current]")]
        .at(-1)
        ?.focus({ focusVisible: true } as FocusOptions);
    afterNextRender({ read: focus }, { injector: this.injector });
  }

  protected press(event: KeyboardEvent) {
    const typing =
      event.target instanceof HTMLInputElement && event.target.type === "text";
    const key = event.ctrlKey || event.metaKey ? event.key.toLowerCase() : "";
    if (event.code === "Escape") {
      this.back();
    } else if (event.code === "PageUp" || event.code === "PageDown") {
      event.preventDefault();
      this.turn(event.code === "PageDown" ? 1 : -1);
    } else if (key === "z" || key === "y") {
      event.preventDefault();
      this.travel(key === "y" || event.shiftKey ? redo : undo);
    } else if (!typing && !key && !this.asking()) {
      // (A et E sur un clavier français)
      const way = { KeyQ: -1, KeyE: 1 }[event.code] ?? 0;
      this.stage()?.rotate(way * 0.25);
    }
  }

  protected async save() {
    const { name, voice, look } = this.draft()!;
    if (!this.made && loadCreations().length >= MOST_CREATIONS) {
      void this.ask(FULL);
      return;
    }
    this.saving.set(true);
    const portrait = await this.portrait(look);
    if (this.left) {
      return;
    }
    this.saving.set(false);
    const id = this.made?.id ?? newCreationId();
    const kept = cleanName(name, this.fallback);
    if (putCreation({ ...{ id, voice, look, portrait }, name: kept })) {
      if (!this.made) {
        saveLoadout({ ...loadLoadout(), made: id });
      }
      this.leave();
    } else {
      void this.ask(REFUSED);
    }
  }

  protected async remove() {
    const { id, name } = this.made!;
    const sure = await this.ask({
      title: `Supprimer ${name} ?`,
      text: "Ce personnage disparaîtra pour de bon.",
      ...{ yes: "Supprimer", no: "Garder" },
    });
    if (!sure) {
      return;
    }
    if (dropCreation(id)) {
      this.leave();
    } else {
      void this.ask({ ...REFUSED, title: "Pas supprimé" });
    }
  }

  protected answer(yes: boolean) {
    this.asking.set(null);
    this.reply?.(yes);
    this.reply = null;
  }

  protected back() {
    if (this.asking()) {
      this.answer(false);
    } else {
      this.exit();
    }
  }

  private async ask(question: Question): Promise<boolean> {
    this.reply?.(false);
    const before = document.activeElement;
    this.asking.set(question);
    const yes = await new Promise<boolean>((resolve) => {
      this.reply = resolve;
    });
    // (le menu est encore inerte : on lui rend le choix d'avant juste après)
    setTimeout(() => {
      if (!this.asking() && this.page.contains(before)) {
        (before as HTMLElement).focus();
      }
    });
    return yes;
  }

  private leave() {
    this.done = true;
    this.exit();
  }

  private exit() {
    const retour = this.retour();
    const queryParams = { etape: "perso", ...(retour && { retour }) };
    void this.router.navigate(["/arcade"], { queryParams, replaceUrl: true });
  }

  /** Les corps qui existent, puis le personnage de départ */
  private async openCatalogs() {
    const found = await Promise.allSettled(
      BODY_IDS.map((body) => this.studio.catalog(body)),
    );
    const catalogs = { ...this.catalogs() };
    found.forEach((one, i) => {
      if (one.status === "fulfilled" && isUsable(one.value)) {
        catalogs[BODY_IDS[i]!] = one.value;
      }
    });
    this.catalogs.set(catalogs);
    if (this.draft()) {
      return;
    }
    const { made } = this;
    const body = made?.look.body ?? this.bodies()[0];
    const catalog = body && catalogs[body];
    if (!catalog) {
      throw new Error("Aucune pièce pour ce corps");
    }
    this.first = {
      name: made?.name ?? "",
      voice: made?.voice ?? BODIES[body].cast,
      look: made
        ? fitLook(made.look, body, catalog)
        : randomLook(body, catalog),
    };
    this.draft.set(this.first);
  }

  private async dress(stage: Stage, look: Look) {
    this.state.set("loading");
    try {
      if (await stage.wear(look)) {
        this.state.set("ready");
      }
    } catch (error) {
      this.fail(error);
    }
  }

  /** Sans image, le personnage reste jouable : on l'enregistre quand même */
  private async portrait(look: Look): Promise<string> {
    try {
      return (await this.stage()?.portrait(look)) ?? "";
    } catch (error) {
      console.error(error);
      return "";
    }
  }

  private fail(error: unknown) {
    if (!this.left) {
      console.error(error);
      this.state.set("failed");
    }
  }
}

const sameOutfit = (a?: Look, b?: Look): boolean =>
  a?.body === b?.body &&
  a?.pieces === b?.pieces &&
  a?.colors === b?.colors &&
  a?.fabrics === b?.fabrics &&
  a?.shape === b?.shape;
