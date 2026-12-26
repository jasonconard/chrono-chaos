import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import type { FrameStats } from "../../game/frame-stats";
import { type Craft, knownSample, openCraft } from "../../game/craft";
import type { Pose } from "../../game/walker";
import { INVENTOR } from "../../game/inventor";
import { SHELF, newMapId } from "../../game/map-shelf";
import { GameRuntime } from "../../game/game-runtime";
import type { HudState } from "../../game/hud-state";
import { isOpen } from "../../game/ligue";
import { loadLoadout } from "../../game/loadout";
import { loadRules } from "../../game/match-rules";
import { Settings, loadSettings, saveSettings } from "../../game/settings";
import { findTrial } from "../../game/trials";
import { SAMPLES } from "../../craft/samples";
import { CameraViewComponent } from "../../hud/camera-view.component";
import { CraftPanelComponent } from "../../hud/craft-panel.component";
import { CrosshairComponent } from "../../hud/crosshair.component";
import { DebugPanelComponent } from "../../hud/debug-panel.component";
import { FinaleComponent } from "../../hud/finale.component";
import { MatchOverComponent } from "../../hud/match-over.component";
import { PauseMenuComponent } from "../../hud/pause-menu.component";
import { KeeperService } from "../../net/keeper.service";
import type { LinkInfo } from "../../net/link";
import { OnlineService } from "../../net/online.service";
import type { Party } from "../../net/play";
import { SpectatorComponent } from "../../hud/spectator.component";
import { ARMS } from "../../sim/armory";
import { knownMap } from "../../sim/maps";
import { TouchPadComponent } from "../../hud/touch-pad.component";
import { TrialOverComponent } from "../../hud/trial-over.component";
import { WeaponHudComponent } from "../../hud/weapon-hud.component";

/** Une carte ouverte, et où l'on s'y tient */
export interface Free {
  readonly craft: Craft;
  readonly pose: Pose;
}

@Component({
  selector: "app-play",
  imports: [
    CameraViewComponent,
    CraftPanelComponent,
    CrosshairComponent,
    DebugPanelComponent,
    FinaleComponent,
    MatchOverComponent,
    PauseMenuComponent,
    RouterLink,
    SpectatorComponent,
    TouchPadComponent,
    TrialOverComponent,
    WeaponHudComponent,
  ],
  templateUrl: "./play.component.html",
  styleUrl: "./play.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlayComponent {
  /** #/jeu?rendu=webgl2 : force le rendu de secours, pour comparer */
  readonly rendu = input<string>();

  /** #/jeu?mode=cibles : l'entraînement ; en-ligne : la partie du salon */
  readonly mode = input<string>();

  /** #/jeu?epreuve=bienvenue : un match ou un défi de la ligue */
  readonly epreuve = input<string>();
  protected readonly trial = computed(() => findTrial(this.epreuve()));

  /** #/jeu?balade=tower : seul dans cette carte, sans partie */
  readonly balade = input<string>();
  protected readonly visit = computed(() => knownMap(this.balade()));

  /** #/jeu?essai=moyenne : une carte d'essai faite de modules, contre des bots */
  readonly essai = input<string>();

  /** #/jeu?carte=… : une carte enregistrée sur l'appareil, contre des bots */
  readonly carte = input<string>();
  /** #/jeu?carte=…&retour=editeur : venu de l'éditeur, pour y revenir */
  readonly retour = input<string>();
  protected readonly built = computed(() =>
    this.retour() === "editeur" ? (this.carte() ?? null) : null,
  );

  /** #/jeu?inventee=oui : une carte neuve à chaque partie, contre des bots */
  readonly inventee = input<string>();
  protected readonly invented = computed(() => this.inventee() === "oui");
  /** Chaque carte inventée a sa toile : on ne redonne pas celle d'un moteur arrêté */
  protected readonly round = signal(0);

  /** Avec des bots, au milieu de la visite de l'éditeur : ni score, ni fin */
  readonly free = input<Free | null>(null);
  /** On revient à la visite */
  readonly quitted = output<void>();
  protected readonly craft = signal<Craft | null>(null);

  protected readonly state = signal<"loading" | "ready" | "failed">("loading");
  protected readonly stats = signal<FrameStats | null>(null);
  protected readonly link = signal<LinkInfo | null>(null);
  protected readonly hud = signal<HudState | null>(null);
  protected readonly pausedHud = computed(() => {
    const hud = this.hud();
    return hud?.paused ? hud : null;
  });
  /** L'arme en main a une lunette */
  protected readonly scoped = computed(() => {
    const id = this.hud()?.weapon;
    return id !== undefined && ARMS[id].scope !== undefined;
  });
  /** Banc d'essai : personnages ajoutés */
  protected readonly crowd = signal(0);
  /** Peut relancer une partie et régler les bots */
  protected readonly host = signal(true);
  private readonly rules = loadRules();
  protected readonly settings = signal(loadSettings());
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly surface =
    viewChild.required<ElementRef<HTMLElement>>("surface");
  private readonly touchPad = viewChild.required(TouchPadComponent);
  private runtime: GameRuntime | null = null;
  private left = false;
  private readonly keeper = inject(KeeperService);
  private readonly inventor = inject(INVENTOR);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  constructor() {
    const online = inject(OnlineService);
    const shelf = inject(SHELF);
    const { keeper, router } = this;
    inject(DestroyRef).onDestroy(() => {
      this.left = true;
      this.runtime?.dispose();
    });
    afterNextRender(async () => {
      const party = online.take();
      if (this.mode() === "en-ligne" && !party) {
        // (page rechargée : la partie n'existe plus)
        void router.navigate(["/en-ligne"]);
        return;
      }
      const trial = this.trial();
      if (this.epreuve() !== undefined && !(trial && isOpen(trial))) {
        void router.navigate(["/ligue"]);
        return;
      }
      this.host.set(party?.host ?? true);
      const parcel = party?.parcel;
      // (la carte de l'hôte est déjà dans les siennes)
      void keeper.look((!party?.host && parcel) || null);
      if (this.invented()) {
        await this.start(() => this.invent());
        return;
      }
      const sample = knownSample(this.essai());
      const id = this.carte();
      const plan = id === undefined ? null : (await shelf.find(id))?.plan;
      await this.start(
        () =>
          this.free()?.craft ??
          (parcel
            ? openCraft(parcel.key, parcel.plan)
            : plan
              ? openCraft(id!, plan)
              : sample && openCraft(sample, SAMPLES[sample])),
        party,
      );
    });
  }

  /** Une carte neuve, qu'on pourra garder à la fin : elle est à soi */
  private async invent(): Promise<Craft> {
    // (le hasard s'arrête ici : la carte ne dépend que de sa graine)
    const plan = await this.inventor(Math.floor(Math.random() * 1e9));
    const key = newMapId();
    if (!this.left) {
      void this.keeper.look({ key, by: "", plan, photo: "" });
    }
    return openCraft(key, plan);
  }

  /** Ouvre la carte, nulle pour une officielle, et y commence la partie */
  private async start(
    open: () => Craft | null | Promise<Craft>,
    party: Party | null = null,
  ) {
    if (this.left) {
      return;
    }
    try {
      const craft = await open();
      if (this.left) {
        return;
      }
      if (this.carte() !== undefined && !craft?.plan.spawns.length) {
        // (carte inconnue, illisible, ou sans aucun sol)
        void this.router.navigate(["/cartes"]);
        return;
      }
      const runtime = await GameRuntime.start({
        canvas: this.canvas().nativeElement,
        surface: this.surface().nativeElement,
        forceWebGL: this.rendu() === "webgl2",
        settings: this.settings(),
        loadout: loadLoadout(),
        rules: this.mode() === "cibles" ? null : this.rules,
        trial: this.trial(),
        visit: this.visit(),
        craft,
        free: this.free()?.pose ?? null,
        party,
        onStats: (stats, link) => {
          this.stats.set(stats);
          this.link.set(link);
        },
        onHud: (hud) => this.hud.set(hud),
        onStick: (view) => this.touchPad().moveStick(view),
        onPress: (button, on) => this.touchPad().press(button, on),
      });
      // (la page a pu être quittée pendant le chargement)
      if (this.left) {
        runtime.dispose();
        return;
      }
      this.runtime = runtime;
      this.craft.set(craft);
      this.state.set("ready");
    } catch (error) {
      console.error(error);
      this.state.set("failed");
    }
  }

  /** Où l'on est dans la partie ; nul tant qu'elle n'a pas commencé */
  pose(): Pose | null {
    return this.runtime?.pose() ?? null;
  }

  protected resume() {
    this.runtime?.resume();
  }

  protected change(settings: Settings) {
    this.settings.set(settings);
    saveSettings(settings);
    this.runtime?.apply(settings);
  }

  protected skip() {
    this.runtime?.skip();
  }

  protected watchNext() {
    this.runtime?.watchNext();
  }

  protected concede() {
    this.runtime?.concede();
  }

  protected again() {
    if (!this.invented()) {
      this.runtime?.restart();
      return;
    }
    this.runtime?.dispose();
    this.runtime = null;
    this.hud.set(null);
    this.craft.set(null);
    this.state.set("loading");
    this.round.update((count) => count + 1);
    afterNextRender(() => void this.start(() => this.invent()), {
      injector: this.injector,
    });
  }

  protected addCrowd() {
    this.crowd.set(this.runtime?.addCrowd(10) ?? 0);
  }
}
