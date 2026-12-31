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
import { Router, RouterLink } from "@angular/router";
import type { FrameStats } from "../../game/frame-stats";
import { type Craft, knownSample, openCraft } from "../../game/craft";
import type { Pose } from "../../game/walker";
import { INVENTOR } from "../../game/inventor";
import { type MapQuest, isDone, questOf } from "../../game/map-quests";
import { type Score, noted, scoresOf } from "../../game/map-scores";
import { SHELF, newMapId } from "../../game/map-shelf";
import { type FieldNote, FieldNotes, whereOf } from "../../game/field-notes";
import { GameRuntime } from "../../game/game-runtime";
import type { HudState } from "../../game/hud-state";
import { isOpen } from "../../game/ligue";
import { loadLoadout } from "../../game/loadout";
import { loadRules } from "../../game/match-rules";
import type { Outcome } from "../../game/medals";
import { Settings, loadSettings, saveSettings } from "../../game/settings";
import { findTrial } from "../../game/trials";
import { SAMPLES } from "../../craft/samples";
import { CameraViewComponent } from "../../hud/camera-view.component";
import { CraftPanelComponent } from "../../hud/craft-panel.component";
import { CrosshairComponent } from "../../hud/crosshair.component";
import { DeathViewComponent } from "../../hud/death-view.component";
import { DebugPanelComponent } from "../../hud/debug-panel.component";
import { FieldNoteComponent } from "../../hud/field-note.component";
import { FinaleComponent } from "../../hud/finale.component";
import { IconComponent } from "../../shared/icon.component";
import { MatchOverComponent } from "../../hud/match-over.component";
import { PauseMenuComponent } from "../../hud/pause-menu.component";
import { KeeperService } from "../../net/keeper.service";
import type { LinkInfo } from "../../net/link";
import { OnlineService } from "../../net/online.service";
import type { Party } from "../../net/play";
import { QuestOverComponent } from "../../hud/quest-over.component";
import { RadarComponent } from "../../hud/radar.component";
import { SpectatorComponent } from "../../hud/spectator.component";
import { StealthHudComponent } from "../../hud/stealth-hud.component";
import { WaryComponent } from "../../hud/wary.component";
import { SideBySide } from "../../shared/side-by-side";
import { ARMS } from "../../sim/armory";
import { knownMap } from "../../sim/maps";
import { TouchPadComponent } from "../../hud/touch-pad.component";
import { TrialOverComponent } from "../../hud/trial-over.component";
import { WeaponHudComponent } from "../../hud/weapon-hud.component";

/** Le score d'un défi, gardé avec la carte */
interface Noted {
  readonly outcome: Outcome;
  readonly record: boolean;
  readonly best: number | null;
  readonly kept: boolean;
}

/** Une carte ouverte, et où l'on s'y tient */
export interface Free {
  readonly craft: Craft;
  readonly pose: Pose;
}

@Component({
  selector: "app-play",
  imports: [
    CameraViewComponent,
    DeathViewComponent,
    CraftPanelComponent,
    CrosshairComponent,
    DebugPanelComponent,
    FieldNoteComponent,
    FinaleComponent,
    IconComponent,
    MatchOverComponent,
    PauseMenuComponent,
    QuestOverComponent,
    RadarComponent,
    RouterLink,
    SpectatorComponent,
    StealthHudComponent,
    TouchPadComponent,
    TrialOverComponent,
    WaryComponent,
    WeaponHudComponent,
  ],
  templateUrl: "./play.component.html",
  styleUrl: "./play.component.scss",
  host: { "(window:keydown)": "keyDown($event)" },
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

  /** #/jeu?carte=…&defi=oui : le défi de cette carte */
  readonly defi = input<string>();
  protected readonly quest = signal<MapQuest | null>(null);
  /** Le défi est fini : ce qu'on y a fait */
  private readonly tried = computed(() => this.hud()?.tried ?? null);
  /** Son score, une fois comparé aux siens */
  protected readonly noted = signal<Noted | null>(null);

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
  /** Sa mort en cours, seule ou rien */
  protected readonly deaths = computed(() => {
    const death = this.hud()?.death;
    return death ? [death] : [];
  });
  protected readonly pausedHud = computed(() => {
    const hud = this.hud();
    return hud?.paused ? hud : null;
  });
  /** L'arme en main a une lunette */
  protected readonly scoped = computed(() => {
    const id = this.hud()?.weapon;
    return id !== undefined && ARMS[id].scope !== undefined;
  });
  /** En balade, un serveur d'essai attend des captures commentées */
  protected readonly noting = signal(false);
  /** La capture qu'on commente */
  protected readonly taken = signal<Omit<FieldNote, "comment"> | null>(null);
  /** La dernière est partie */
  protected readonly thanked = signal(false);
  /** Banc d'essai : personnages ajoutés */
  protected readonly crowd = signal(0);
  /** Le groupe en ligne avec qui l'on joue ; nul en solo, ou s'il s'est terminé */
  protected readonly group = computed(() => {
    const lobby = this.online.lobby();
    return this.mode() === "en-ligne" && lobby.step === "lobby" ? lobby : null;
  });
  /** Ma place dans la partie en ligne */
  private party: Party | null = null;
  /** Change à chaque partie ouverte ici : un chargement dépassé s'arrête */
  private opening = 0;
  private readonly online = inject(OnlineService);
  /** Peut relancer une partie et régler les bots */
  protected readonly host = signal(true);
  private readonly rules = loadRules();
  protected readonly settings = signal(loadSettings());
  /** Une image par œil, pour une télé 3D */
  protected readonly split = inject(SideBySide).on;
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly surface =
    viewChild.required<ElementRef<HTMLElement>>("surface");
  private readonly touchPad = viewChild.required(TouchPadComponent);
  private readonly radar = viewChild(RadarComponent);
  private readonly wary = viewChild(WaryComponent);
  private runtime: GameRuntime | null = null;
  private left = false;
  private readonly keeper = inject(KeeperService);
  private readonly shelf = inject(SHELF);
  private readonly inventor = inject(INVENTOR);
  private readonly router = inject(Router);
  private readonly notes = inject(FieldNotes);
  private readonly injector = inject(Injector);

  constructor() {
    const { online, router, shelf } = this;
    /** La première partie est prise : les suivantes arrivent toutes seules */
    const begun = signal(false);
    effect(() => {
      const outcome = this.tried();
      this.noted.set(null);
      if (outcome) {
        void this.note(outcome);
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.left = true;
      this.runtime?.dispose();
      this.party?.leave();
    });
    effect(() => {
      if (begun() && online.ready()) {
        untracked(() => this.next());
      } else if (this.group() && this.hud()?.online === "lost") {
        // (l'hôte ramène tout le monde, ou a cessé de nous attendre)
        untracked(() => this.regroup());
      }
    });
    afterNextRender(async () => {
      if (this.mode() === "en-ligne") {
        const party = online.take();
        if (party) {
          begun.set(true);
          await this.join(party);
        } else {
          // (page rechargée : la partie n'existe plus)
          this.regroup();
        }
        return;
      }
      const trial = this.trial();
      if (this.epreuve() !== undefined && !(trial && isOpen(trial))) {
        void router.navigate(["/ligue"]);
        return;
      }
      void this.keeper.look(null);
      if (this.invented()) {
        await this.start(() => this.invent());
        return;
      }
      const sample = knownSample(this.essai());
      const id = this.carte();
      const map = id === undefined ? null : await shelf.find(id);
      const plan = map?.plan;
      await this.start(
        () =>
          this.free()?.craft ??
          (plan
            ? openCraft(id!, plan)
            : sample && openCraft(sample, SAMPLES[sample])),
        null,
        map && this.defi() === "oui"
          ? (scoresOf(map)?.rival ?? null)
          : undefined,
      );
    });
  }

  /** Ouvre une partie du groupe */
  private join(party: Party) {
    const { parcel, host } = party;
    this.party = party;
    this.host.set(host);
    // (la carte de l'hôte est déjà dans les siennes)
    void this.keeper.look(host ? null : parcel);
    return this.start(
      () => parcel && openCraft(parcel.key, parcel.plan),
      party,
    );
  }

  /** La suivante : le même groupe, un autre monde */
  private next() {
    const party = this.online.take()!;
    this.party?.leave();
    this.clear(() => void this.join(party));
  }

  /** Au salon ; quand l'hôte y va, la partie s'arrête pour tous */
  protected regroup() {
    void this.router.navigate(["/en-ligne"], { replaceUrl: true });
  }

  protected part() {
    this.online.leave();
    void this.router.navigate(["/"]);
  }

  /** Garde ce score avec la carte, s'il est le meilleur qu'on y ait fait */
  private async note(outcome: Outcome) {
    const id = this.carte()!;
    const quest = this.quest()!;
    // (relue : elle a pu changer dans un autre onglet)
    const map = await this.shelf.find(id);
    const { map: next, record } =
      map && isDone(quest, outcome)
        ? noted(map, outcome.score)
        : { map, record: false };
    const kept = !record || (await this.shelf.put(next!));
    if (outcome === this.tried()) {
      const best = (next && scoresOf(next)?.mine) ?? null;
      this.noted.set({ outcome, record, best, kept });
    }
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

  /**
   * Ouvre la carte, nulle pour une officielle, et y commence la partie ; ou son défi,
   * contre ce score (nul : personne à battre)
   */
  private async start(
    open: () => Craft | null | Promise<Craft>,
    party: Party | null = null,
    rival?: Score | null,
  ) {
    if (this.left) {
      return;
    }
    const opening = ++this.opening;
    // (la page a pu être quittée pendant le chargement, ou une autre partie l'ouvrir)
    const late = () => this.left || opening !== this.opening;
    try {
      const craft = await open();
      if (late()) {
        return;
      }
      if (this.carte() !== undefined && !craft?.plan.spawns.length) {
        // (carte inconnue, illisible, ou sans aucun sol)
        void this.router.navigate(["/cartes"]);
        return;
      }
      const quest = craft && rival !== undefined ? questOf(craft, rival) : null;
      if (rival !== undefined && !quest) {
        // (défi retiré, ou pas encore prêt)
        void this.router.navigate(["/cartes"]);
        return;
      }
      this.quest.set(quest);
      const runtime = await GameRuntime.start({
        canvas: this.canvas().nativeElement,
        surface: this.surface().nativeElement,
        forceWebGL: this.rendu() === "webgl2",
        settings: this.settings(),
        loadout: loadLoadout(),
        rules: this.mode() === "cibles" ? null : this.rules,
        trial: this.trial(),
        quest,
        visit: this.visit(),
        craft,
        free: this.free()?.pose ?? null,
        counts:
          !(this.free() ?? this.visit() ?? this.built()) &&
          this.mode() !== "cibles",
        party,
        split: this.split,
        onStats: (stats, link) => {
          this.stats.set(stats);
          this.link.set(link);
        },
        onHud: (hud) => {
          if (!late()) {
            this.hud.set(hud);
          }
        },
        onStick: (view) => this.touchPad().moveStick(view),
        onRadar: (blips) => this.radar()?.draw(blips),
        onWatch: (signs) => {
          this.radar()?.watch(signs);
          this.wary()?.draw(signs);
        },
        onPress: (button, on) => this.touchPad().press(button, on),
      });
      if (late()) {
        runtime.dispose();
        return;
      }
      this.runtime = runtime;
      this.craft.set(craft);
      this.state.set("ready");
      if (this.visit() && this.settings().debug) {
        this.noting.set(await this.notes.open());
      }
    } catch (error) {
      console.error(error);
      if (!late()) {
        this.state.set("failed");
      }
    }
  }

  /** Où l'on est dans la partie ; nul tant qu'elle n'a pas commencé */
  pose(): Pose | null {
    return this.runtime?.pose() ?? null;
  }

  /** T : la souris est prise par le jeu, un bouton ne se clique pas */
  protected keyDown(event: KeyboardEvent) {
    if (event.code === "KeyT" && !event.repeat && !this.hud()?.paused) {
      // (la lettre n'arrive pas dans le commentaire)
      event.preventDefault();
      this.capture();
    }
  }

  protected capture() {
    const { runtime } = this;
    const map = this.visit();
    if (!runtime || !map || !this.noting() || this.taken()) {
      return;
    }
    const where = whereOf(map, runtime.pose());
    this.thanked.set(false);
    this.taken.set({ image: runtime.photo(), where, stats: this.stats() });
    runtime.pause();
  }

  protected noteClosed(sent: boolean) {
    this.taken.set(null);
    this.thanked.set(sent);
    if (sent) {
      setTimeout(() => this.thanked.set(false), 2500);
    }
    this.resume();
  }

  protected resume() {
    this.runtime?.resume();
  }

  protected retune(step: 1 | -1) {
    this.runtime?.retune(step);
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
    if (this.invented()) {
      this.clear(() => void this.start(() => this.invent()));
    } else if (!this.party || this.online.replay()) {
      this.runtime?.restart();
    }
  }

  /** Range la partie finie, et ouvre la suivante sur une toile neuve */
  private clear(then: () => void) {
    this.opening++;
    this.runtime?.dispose();
    this.runtime = null;
    this.hud.set(null);
    this.craft.set(null);
    this.state.set("loading");
    this.round.update((count) => count + 1);
    afterNextRender(then, { injector: this.injector });
  }

  protected addCrowd() {
    this.crowd.set(this.runtime?.addCrowd(10) ?? 0);
  }
}
