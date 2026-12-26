import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import { allows, crowdOf, eraOf, lackOf } from "../../game/craft-modes";
import { loadCreations, portraitOf } from "../../game/creations";
import { Loadout, fitSet, loadLoadout, saveLoadout } from "../../game/loadout";
import { SHELF, type SavedMap } from "../../game/map-shelf";
import {
  MAX_BOTS,
  MODE_NAMES,
  MatchRules,
  ONLINE_MODES,
  inMode,
  isAdvised,
  loadRules,
  onlineRules,
  saveRules,
  summary,
} from "../../game/match-rules";
import { creditOf } from "../../game/parcel";
import { Settings, loadSettings, saveSettings } from "../../game/settings";
import { OnlineService } from "../../net/online.service";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent, IconName } from "../../shared/icon.component";
import { goImmersive } from "../../shared/immersive";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { PortalComponent } from "../../shared/portal.component";
import { CAST } from "../../sim/cast";
import { BODIES } from "../../sim/look";
import { HORDE_MAPS, MAPS, MAP_IDS, MapId, mostBots } from "../../sim/maps";
import type { GameMode } from "../../sim/world";
import { ArmsStepComponent } from "./arms-step.component";
import { ComposeStepComponent } from "./compose-step.component";
import { ModeDialComponent } from "./mode-dial.component";
import { RulesStepComponent } from "./rules-step.component";
import { TroopStepComponent } from "./troop-step.component";
import { WhoStepComponent } from "./who-step.component";

type StepId =
  "mode" | "carte" | "regles" | "troupe" | "composer" | "armes" | "perso";
/** Une carte inventée est de l'Ouest : ses armes et sa troupe conseillées */
const WEST: MapId = "town";
/** Ouverts depuis les règles */
const INSIDE: readonly StepId[] = ["troupe", "composer", "armes"];

interface Step {
  readonly id: StepId;
  readonly name: string;
  readonly icon: IconName;
  /** La réponse déjà donnée */
  readonly value: string;
}

/** Les modes qui se jouent vraiment. Un mode de plus : une ligne ici. */
const MODES = [
  { id: "solo", about: "Tous contre tous. Le premier au score gagne." },
  { id: "teams", about: "Deux camps, un score commun." },
  { id: "survival", about: "Des vies comptées. Le dernier debout gagne." },
  {
    id: "countdown",
    about: "Votre temps s’écoule. Chaque victime en rend.",
  },
  {
    id: "hourglass",
    about: "Gardez le sablier. Il ralentit, et tous le veulent.",
  },
  { id: "zones", about: "Deux camps, trois lieux à prendre et à tenir." },
  { id: "virus", about: "Un contaminé, et ça s’attrape. Restez sain." },
  { id: "heist", about: "Volez leur butin, et gardez le vôtre." },
  { id: "colossus", about: "Un géant contre tous. Abattez-le, et c’est vous." },
  { id: "escort", about: "Gardez votre protégé en vie plus longtemps qu’eux." },
  { id: "horde", about: "Des morts-vivants par vagues. Tenez bon." },
] as const satisfies readonly { id: GameMode; about: string }[];

/**
 * Une partie en quatre questions, une par écran, chacune déjà remplie par la partie
 * d'avant : on peut jouer tout de suite, ou ne changer qu'une réponse. Tout est
 * enregistré à chaque appui.
 */
@Component({
  selector: "app-arcade",
  imports: [
    ArmsStepComponent,
    BackdropComponent,
    ComposeStepComponent,
    IconComponent,
    ModeDialComponent,
    PadMenuDirective,
    PortalComponent,
    RulesStepComponent,
    TroopStepComponent,
    WhoStepComponent,
  ],
  templateUrl: "./arcade.component.html",
  styleUrl: "./arcade.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArcadeComponent {
  /** #/arcade?etape=carte */
  readonly etape = input<string>();
  /** #/arcade?retour=en-ligne, ou ligue : venu de là, pour y revenir */
  readonly retour = input<string>();
  /** L'épreuve à retrouver en revenant à la ligue */
  readonly epreuve = input<string>();
  /** #/arcade?etape=composer&troupe=… : la troupe à modifier ; vide, une nouvelle */
  readonly troupe = input<string>();

  private readonly salon = inject(OnlineService);
  protected readonly loadout = signal(loadLoadout());
  private readonly saved = signal(loadRules());
  /** En ligne, un mode qui s'y joue, et toutes les places prises */
  protected readonly rules = computed(() =>
    this.online() ? onlineRules(this.saved()) : this.saved(),
  );
  protected readonly settings = signal(loadSettings());
  protected readonly modes = computed(() =>
    MODES.filter(({ id }) => !this.online() || ONLINE_MODES.includes(id)),
  );
  protected readonly names = MODE_NAMES;
  protected readonly maps = MAPS;
  /** Les cartes, puis le hasard ; la horde n'est pas partout */
  protected readonly places = computed((): readonly (MapId | null)[] =>
    this.horde() ? HORDE_MAPS : [...MAP_IDS, null],
  );

  /** Les cartes de l'appareil ; nulles tant qu'on ne les a pas lues */
  private readonly shelf = signal<readonly SavedMap[] | null>(null);
  /** Et pourquoi certaines ne se jouent pas */
  protected readonly created = computed(() =>
    (this.shelf() ?? []).map((map) => ({
      ...map,
      lack: map.plan ? lackOf(map.plan, this.mode()) : "Illisible ici",
      from: creditOf(map) || "Créée par vous",
    })),
  );
  /** Une carte neuve à chaque partie ; en ligne, c'est la carte officielle */
  protected readonly invented = computed(
    () => this.loadout().invented && !this.online(),
  );
  /** Celle où l'on jouera ; supprimée ou sans ce mode, c'est la carte officielle */
  protected readonly mine = computed(() => {
    const map = this.created().find(({ id }) => id === this.loadout().mine);
    return allows(map, this.mode()) ? map : null;
  });
  /** La carte officielle dont on prend les armes et la troupe conseillées */
  private readonly era = computed(() => {
    const mine = this.mine();
    return mine
      ? eraOf(mine.plan)
      : this.invented()
        ? WEST
        : this.loadout().map;
  });
  protected readonly there = computed((): Loadout => ({
    ...this.loadout(),
    map: this.era(),
  }));

  protected readonly most = computed(() => {
    const mine = this.mine();
    return mine
      ? crowdOf(mine.plan)
      : this.invented()
        ? MAX_BOTS
        : mostBots(this.loadout().map);
  });
  protected readonly online = computed(() => this.retour() === "en-ligne");
  /** Venu d'une épreuve : on n'y choisit que son personnage */
  protected readonly league = computed(() => this.retour() === "ligue");
  private readonly mode = computed((): GameMode => this.rules().mode);
  private readonly horde = computed(() => this.mode() === "horde");
  protected readonly creations = signal(loadCreations());
  /** Le nom de la carte ; vide, le temps de retrouver la sienne */
  private readonly place = computed(() => {
    const { map, mine } = this.loadout();
    if (this.invented()) {
      return "Carte inventée";
    }
    return mine && !this.shelf()
      ? "…"
      : (this.mine()?.name ?? (map ? MAPS[map].name : "Au hasard"));
  });
  protected readonly about = computed(() => {
    const { map } = this.loadout();
    const mine = this.mine();
    if (this.invented()) {
      return "Jamais deux fois la même. À la fin, vous pourrez la garder.";
    }
    return mine
      ? mine.origin
        ? `${creditOf(mine)}, gardée sur cet appareil.`
        : "Votre carte, faite dans l’éditeur."
      : map
        ? MAPS[map].about
        : "Une carte tirée au sort à chaque partie.";
  });
  /** En ligne, c'est l'hôte du salon qui choisit la partie */
  private readonly leads = computed(() => {
    const lobby = this.salon.lobby();
    return (
      !this.league() &&
      (!this.online() || (lobby.step === "lobby" && lobby.host))
    );
  });
  protected readonly role = computed(() => {
    const { cast, made: id } = this.loadout();
    const made = this.creations().find((one) => one.id === id);
    return made
      ? {
          ...{ name: made.name, era: "Créé par vous", look: made.look },
          cast: BODIES[made.look.body].cast,
          image: portraitOf(BODIES[made.look.body].cast, made.id),
        }
      : cast && {
          ...CAST[cast],
          ...{ cast, look: null, image: portraitOf(cast, null) },
        };
  });
  protected readonly steps = computed<readonly Step[]>(() => {
    const advised =
      isAdvised(this.rules()) && this.settings().level === "normal";
    const who: Step = {
      ...{ id: "perso", name: "Perso", icon: "person" },
      value: this.role()?.name ?? "Au hasard",
    };
    if (!this.leads()) {
      return [who];
    }
    const mode: Step = {
      ...{ id: "mode", name: "Mode", icon: "swords" },
      value: MODE_NAMES[this.rules().mode],
    };
    return [
      mode,
      {
        ...{ id: "carte", name: "Carte", icon: "map" },
        value: this.place(),
      },
      {
        ...{ id: "regles", name: "Règles", icon: "sliders" },
        value: advised ? "Conseillées" : "À la carte",
      },
      who,
    ];
  });
  protected readonly step = computed<StepId>(() => {
    const steps = [
      ...this.steps().map(({ id }) => id),
      ...(this.leads() ? INSIDE : []),
    ];
    return steps.find((id) => id === this.etape()) ?? steps[0]!;
  });
  /** L'étape allumée en haut : la troupe et les armes font partie des règles */
  protected readonly lit = computed<StepId>(() =>
    INSIDE.includes(this.step()) ? "regles" : this.step(),
  );
  private readonly router = inject(Router);
  private readonly reading = this.readShelf();

  constructor() {
    // (la bande des modes, ou des cartes, s'ouvre sur ce qui est choisi)
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      // (les cartes de l'appareil arrivent un peu après la page)
      this.created();
      if (["mode", "carte"].includes(this.step())) {
        page
          .querySelector(":is(.modes, .maps) [aria-pressed='true']")
          ?.scrollIntoView?.({ block: "nearest", inline: "center" });
      }
    });
    // (venu du salon : les autres voient le choix, et la partie peut démarrer)
    const online = this.salon;
    online.choose(true);
    inject(DestroyRef).onDestroy(() => online.choose(false));
    effect(() => {
      if (online.lobby().step === "ready") {
        const queryParams = { mode: "en-ligne" };
        void this.router.navigate(["/jeu"], { queryParams });
      }
    });
  }

  protected open(etape: StepId, troupe: string | null = null) {
    void this.router.navigate(["/arcade"], {
      queryParams: { etape, troupe },
      queryParamsHandling: "merge",
      // (le retour du téléphone quitte les étapes, sans les remonter une à une)
      replaceUrl: true,
    });
  }

  protected turn(by: 1 | -1) {
    const steps = this.steps();
    const at = steps.findIndex(({ id }) => id === this.lit());
    const next = steps[at + by];
    if (next) {
      this.open(next.id);
    }
  }

  protected pickMode(mode: GameMode) {
    this.rule(inMode(this.rules(), mode));
    const { map } = this.loadout();
    if (this.horde() && !(map && HORDE_MAPS.includes(map))) {
      this.save({ ...this.loadout(), map: HORDE_MAPS[0]! });
    }
    this.settle();
    // (au salon, la carte est déjà choisie)
    this.open(this.online() ? "regles" : "carte");
  }

  protected pickMine(mine: string) {
    this.save({ ...this.loadout(), mine, invented: false });
    this.settle();
    this.goOn();
  }

  /** Une carte neuve à chaque partie ; `map` attend, pour le jeu en ligne */
  protected pickInvented() {
    this.save({ ...this.loadout(), mine: null, invented: true });
    this.settle();
    this.goOn();
  }

  protected pickMap(map: MapId | null) {
    this.save({ ...this.loadout(), map, mine: null, invented: false });
    this.settle();
    this.goOn();
  }

  /** La carte choisie : le salon attend, ou les règles */
  private goOn() {
    if (this.online()) {
      this.leave();
    } else {
      this.open("regles");
    }
  }

  /** La carte a changé : le set conseillé la suit, et les bots y tiennent */
  private settle() {
    const { set } = this.loadout();
    this.save({ ...this.loadout(), set: fitSet(set, this.era()) });
    if (this.rules().bots > this.most()) {
      this.rule({ ...this.rules(), bots: this.most() });
    }
  }

  private async readShelf() {
    const page = inject(DestroyRef);
    this.shelf.set(await inject(SHELF).all());
    // (elle a pu changer dans l'éditeur, ou disparaître)
    if (this.loadout().mine && !page.destroyed) {
      this.settle();
    }
  }

  /** Ce que serait la partie dans ce mode */
  protected summed(mode: GameMode) {
    return summary(inMode(this.rules(), mode));
  }

  protected pickTroop({ troop }: Loadout) {
    this.save({ ...this.loadout(), troop });
  }

  protected keepTroop(troop: string) {
    this.save({ ...this.loadout(), troop });
    this.open("troupe");
  }

  protected create() {
    const queryParams = { retour: this.retour() };
    void this.router.navigate(["/creation"], { queryParams });
  }

  protected reload() {
    this.creations.set(loadCreations());
  }

  protected save(loadout: Loadout) {
    this.loadout.set(loadout);
    saveLoadout(loadout);
  }

  protected rule(rules: MatchRules) {
    // (le nombre de bots n'est réglé que pour jouer seul)
    const own = !this.online() || rules.mode === "horde";
    const { bots } = own ? rules : this.saved();
    this.saved.set({ ...rules, bots });
    saveRules(this.saved());
  }

  protected tune(settings: Settings) {
    this.settings.set(settings);
    saveSettings(settings);
  }

  protected async play() {
    void goImmersive();
    if (this.loadout().mine) {
      await this.reading;
    }
    const mine = this.mine();
    if (mine || this.invented()) {
      const queryParams = mine ? { carte: mine.id } : { inventee: "oui" };
      void this.router.navigate(["/jeu"], { queryParams });
    } else {
      void this.router.navigate(["/jeu"]);
    }
  }

  protected back() {
    const step = this.step();
    if (INSIDE.includes(step)) {
      this.open(step === "composer" ? "troupe" : "regles");
    } else {
      this.leave();
    }
  }

  private leave() {
    if (this.league()) {
      const queryParams = { epreuve: this.epreuve() };
      void this.router.navigate(["/ligue"], { queryParams });
      return;
    }
    void this.router.navigate([this.online() ? "/en-ligne" : "/"]);
  }
}
