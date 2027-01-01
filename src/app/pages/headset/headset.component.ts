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
import { loadLoadout, saveLoadout } from "../../game/loadout";
import { SHELF } from "../../game/map-shelf";
import { OnlineService } from "../../net/online.service";
import { MenuMusic } from "../../shared/menu-music";
import { UiFeel } from "../../shared/ui-feel";
import { MAPS, knownMap } from "../../sim/maps";
import { type Report, crowdName, linesOf, reportText } from "../../vr/measures";
import type { Launch } from "../../vr/menu/menu";
import { Shell } from "../../vr/shell";
import { hasHeadset, openSession } from "../../vr/support";

type Step = "loading" | "ready" | "inside" | "none" | "failed";

/** L'entrée du casque : tout le reste se choisit dedans ; en sortant, ce qu'on y a mesuré */
@Component({
  selector: "app-headset",
  imports: [RouterLink],
  templateUrl: "./headset.component.html",
  styleUrl: "./headset.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeadsetComponent {
  /** #/casque?carte=town : visiter cette carte ; entrainement : le stand de tir */
  readonly carte = input<string>();
  /** #/casque?partie=town : contre des bots, tout de suite */
  readonly partie = input<string>();
  /** Ce qui s'ouvre en entrant ; nul : les menus */
  private readonly first = computed((): Launch | null => {
    const visit = knownMap(this.carte());
    return knownMap(this.partie())
      ? { kind: "solo" }
      : this.carte() === "entrainement"
        ? { kind: "range" }
        : visit && { kind: "visit", map: visit };
  });
  protected readonly name = computed(() => {
    const first = this.first();
    const map = knownMap(this.partie());
    return first === null
      ? "En VR"
      : first.kind === "range"
        ? "Stand de tir"
        : MAPS[first.kind === "visit" ? first.map : map!].name;
  });
  protected readonly step = signal<Step>("loading");
  /** Le casque a refusé de s'ouvrir */
  protected readonly refused = signal(false);
  protected readonly report = signal<Report | null>(null);
  protected readonly copied = signal(false);
  protected readonly crowdName = crowdName;
  protected readonly linesOf = linesOf;
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly online = inject(OnlineService);
  private readonly shelf = inject(SHELF);
  private readonly music = inject(MenuMusic);
  private readonly feel = inject(UiFeel);
  private shell: Shell | null = null;
  private left = false;
  /** L'adresse pour laquelle la page a été ouverte */
  private asked: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.left = true;
      this.shell?.dispose();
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
    try {
      const shell = await Shell.create({
        canvas: this.canvas().nativeElement,
        online: this.online,
        shelf: this.shelf,
        music: (on) => this.music.wear(on),
        cue: (name) => this.feel.play(name),
        report: (report) => this.report.set(report),
      });
      if (this.left) {
        shell.dispose();
        return;
      }
      this.shell = shell;
      this.step.set("ready");
    } catch (error) {
      console.error(error);
      this.step.set("failed");
    }
  }

  protected async enter() {
    const { shell } = this;
    if (!shell || this.step() !== "ready") {
      return;
    }
    this.step.set("inside");
    this.refused.set(false);
    this.copied.set(false);
    const map = knownMap(this.partie());
    if (map) {
      saveLoadout({ ...loadLoadout(), map });
    }
    // (revenu au salon, on y retourne)
    const grouped = this.online.lobby().step === "lobby";
    let session: XRSession | null = null;
    try {
      // (rien à attendre avant : le navigateur exige que ce soit dans l'appui)
      session = await openSession();
      await shell.enter(session, grouped ? null : this.first());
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
