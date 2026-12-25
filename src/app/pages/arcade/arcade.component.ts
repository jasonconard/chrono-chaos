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
import { loadCreations, portraitOf } from "../../game/creations";
import { Loadout, fitSet, loadLoadout, saveLoadout } from "../../game/loadout";
import {
  MODE_NAMES,
  MatchRules,
  inMode,
  isAdvised,
  loadRules,
  saveRules,
  summary,
} from "../../game/match-rules";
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
  protected readonly rules = signal(loadRules());
  protected readonly settings = signal(loadSettings());
  protected readonly modes = MODES;
  protected readonly names = MODE_NAMES;
  protected readonly maps = MAPS;
  /** Les cartes, puis le hasard ; la horde n'est pas partout */
  protected readonly places = computed((): readonly (MapId | null)[] =>
    this.horde() ? HORDE_MAPS : [...MAP_IDS, null],
  );

  protected readonly most = computed(() => mostBots(this.loadout().map));
  protected readonly online = computed(() => this.retour() === "en-ligne");
  /** Venu d'une épreuve : on n'y choisit que son personnage */
  protected readonly league = computed(() => this.retour() === "ligue");
  /** (en ligne, le mode est toujours le même) */
  private readonly horde = computed(
    () => this.rules().mode === "horde" && !this.online(),
  );
  protected readonly creations = signal(loadCreations());
  protected readonly place = computed(() => {
    const { map } = this.loadout();
    return map && MAPS[map];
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
    const { map } = this.loadout();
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
      // (à plusieurs, un seul mode pour l'instant)
      ...(this.online() ? [] : [mode]),
      {
        ...{ id: "carte", name: "Carte", icon: "map" },
        value: map ? MAPS[map].name : "Au hasard",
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

  constructor() {
    // (la bande des modes s'ouvre sur celui qui est choisi)
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      if (this.step() === "mode") {
        page
          .querySelector(".modes [aria-pressed='true']")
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
    const { map, set } = this.loadout();
    if (this.horde() && !(map && HORDE_MAPS.includes(map))) {
      const only = HORDE_MAPS[0]!;
      this.save({ ...this.loadout(), map: only, set: fitSet(set, only) });
    }
    this.open("carte");
  }

  protected pickMap(map: MapId | null) {
    const { set } = this.loadout();
    this.save({ ...this.loadout(), map, set: fitSet(set, map) });
    const { bots } = this.rules();
    if (bots > mostBots(map)) {
      this.rule({ ...this.rules(), bots: mostBots(map) });
    }
    if (this.online()) {
      this.leave();
    } else {
      this.open("regles");
    }
  }

  /** Ce que serait la partie dans ce mode */
  protected summed(mode: GameMode) {
    return summary(inMode(this.rules(), mode));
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
    this.rules.set(rules);
    saveRules(rules);
  }

  protected tune(settings: Settings) {
    this.settings.set(settings);
    saveSettings(settings);
  }

  protected play() {
    void goImmersive();
    void this.router.navigate(["/jeu"]);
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
