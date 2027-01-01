import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { GameRuntime } from "../../game/game-runtime";
import { loadLoadout } from "../../game/loadout";
import { FIRST_RULES } from "../../game/match-rules";
import { loadSettings } from "../../game/settings";
import { DEFAULT_SET } from "../../sim/armory";
import { MAPS, knownMap } from "../../sim/maps";
import { type Report, crowdName, linesOf, reportText } from "../../vr/measures";
import { type VrPrefs, loadPrefs, savePrefs } from "../../vr/prefs";
import { hasHeadset, openSession } from "../../vr/support";

/** Deux images à dessiner au lieu d'une : moins de monde qu'à l'écran */
const BOTS = 5;

type Step = "loading" | "ready" | "inside" | "none" | "failed";

/** L'entrée du casque : une carte où se promener, ses réglages, puis ce qu'on y a mesuré */
@Component({
  selector: "app-headset",
  imports: [RouterLink],
  templateUrl: "./headset.component.html",
  styleUrl: "./headset.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeadsetComponent {
  /** #/casque?carte=town */
  readonly carte = input<string>();
  /** Contre des bots, avec le set d'armes choisi au menu : #/casque?partie=town */
  readonly partie = input<string>();
  protected readonly fight = computed(() => knownMap(this.partie()));
  protected readonly map = computed(
    () => this.fight() ?? knownMap(this.carte()) ?? "town",
  );
  /** Le revolver en main, face aux cibles : #/casque?carte=entrainement */
  protected readonly range = computed(
    () => !this.fight() && this.carte() === "entrainement",
  );
  protected readonly armed = computed(() => this.range() || !!this.fight());
  protected readonly name = computed(() =>
    this.range() ? "Stand de tir" : MAPS[this.map()].name,
  );
  protected readonly step = signal<Step>("loading");
  /** Le casque a refusé de s'ouvrir */
  protected readonly refused = signal(false);
  protected readonly report = signal<Report | null>(null);
  protected readonly copied = signal(false);
  protected readonly prefs = signal(loadPrefs());
  protected readonly choices = [
    { key: "seated", label: "Position", off: "Debout", on: "Assis" },
    { key: "smooth", label: "Tourner", off: "Par crans", on: "D’un trait" },
    { key: "vignette", label: "Bords sombres", off: "Non", on: "En marchant" },
  ] as const satisfies readonly {
    key: keyof VrPrefs;
    [text: string]: string;
  }[];
  protected readonly crowdName = crowdName;
  protected readonly linesOf = linesOf;
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private runtime: GameRuntime | null = null;
  private left = false;
  /** L'adresse pour laquelle la carte a été chargée */
  private asked: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.left = true;
      this.runtime?.dispose();
    });
    afterNextRender(() => void this.load());
    // (une autre adresse dans le même onglet garde cette page : elle repart de zéro)
    const page = inject(DOCUMENT);
    effect(() => {
      const wish = `${this.carte()} ${this.partie()}`;
      this.asked ??= wish;
      if (wish !== this.asked) {
        page.location.reload();
      }
    });
  }

  private async load() {
    if (!(await hasHeadset())) {
      this.step.set("none");
      return;
    }
    if (this.left) {
      return;
    }
    const canvas = this.canvas().nativeElement;
    const nothing = () => undefined;
    try {
      const runtime = await GameRuntime.start({
        ...{ canvas, surface: canvas, headset: true },
        // (WebGPU dans un casque est encore trop récent)
        ...{ forceWebGL: true, settings: loadSettings() },
        loadout: {
          ...{ ...loadLoadout(), map: this.map() },
          ...(this.range() ? { set: DEFAULT_SET } : {}),
        },
        ...{ visit: this.armed() ? null : this.map(), counts: false },
        rules: this.fight() ? { ...FIRST_RULES, bots: BOTS } : null,
        ...{ trial: null, quest: null, craft: null },
        ...{ free: null, party: null, split: () => false },
        ...{ onStats: nothing, onHud: nothing, onStick: nothing },
        ...{ onRadar: nothing, onWatch: nothing, onPress: nothing },
      });
      if (this.left) {
        runtime.dispose();
        return;
      }
      this.runtime = runtime;
      this.step.set("ready");
    } catch (error) {
      console.error(error);
      this.step.set("failed");
    }
  }

  protected choose(key: keyof VrPrefs, on: boolean) {
    this.prefs.update((prefs) => ({ ...prefs, [key]: on }));
    savePrefs(this.prefs());
  }

  protected async enter() {
    const { runtime } = this;
    if (!runtime || this.step() !== "ready") {
      return;
    }
    this.step.set("inside");
    this.refused.set(false);
    this.copied.set(false);
    let session: XRSession | null = null;
    try {
      // (rien à attendre avant : le navigateur exige que ce soit dans l'appui)
      session = await openSession();
      this.report.set(await runtime.wear(session, this.prefs()));
    } catch (error) {
      console.error(error);
      this.refused.set(true);
      await session?.end().catch(() => undefined);
    }
    this.step.set("ready");
  }

  protected async copy() {
    const report = this.report();
    if (report) {
      const done = navigator.clipboard?.writeText(reportText(report));
      this.copied.set(
        (await done?.then(
          () => true,
          () => false,
        )) ?? false,
      );
    }
  }
}
