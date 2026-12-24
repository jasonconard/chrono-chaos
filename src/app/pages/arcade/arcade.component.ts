import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import {
  MOST_CREATIONS,
  loadCreations,
  portraitOf,
} from "../../game/creations";
import { Loadout, fitSet, loadLoadout, saveLoadout } from "../../game/loadout";
import {
  MODE_NAMES,
  MatchRules,
  inMode,
  isAdvised,
  loadRules,
  saveRules,
} from "../../game/match-rules";
import { Settings, loadSettings, saveSettings } from "../../game/settings";
import { OnlineService } from "../../net/online.service";
import { BackdropComponent } from "../../shared/backdrop.component";
import { FaceComponent } from "../../shared/face.component";
import { IconComponent } from "../../shared/icon.component";
import { goImmersive } from "../../shared/immersive";
import { LiveCastComponent } from "../../shared/live-cast.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { PortalComponent } from "../../shared/portal.component";
import { CAST, CASTS, CastId } from "../../sim/cast";
import { BODIES } from "../../sim/look";
import { MAPS, MAP_IDS, MapId, mostBots } from "../../sim/maps";
import type { GameMode } from "../../sim/world";
import { ArmsStepComponent } from "./arms-step.component";
import { RulesStepComponent } from "./rules-step.component";

type StepId = "mode" | "carte" | "regles" | "armes" | "perso";

interface Step {
  readonly id: StepId;
  readonly name: string;
  /** La réponse déjà donnée */
  readonly value: string;
}

/** Les modes qui se jouent vraiment. Un mode de plus : une ligne ici. */
const MODES = [
  {
    ...{ id: "solo", cast: ["goro", "cowboy", "nyx"] },
    about: "Tous contre tous. Le premier au score gagne.",
  },
  {
    ...{ id: "teams", cast: ["rosa", "lenny", "hana"] },
    about: "Deux camps, un score commun.",
  },
  {
    ...{ id: "survival", cast: ["rascasse"] },
    about: "Des vies comptées. Le dernier debout gagne.",
  },
  {
    ...{ id: "countdown", cast: ["roxy", "gontran"] },
    about: "Votre temps s'écoule. Chaque victime vous en rend.",
  },
] as const satisfies readonly {
  id: GameMode;
  about: string;
  cast: readonly CastId[];
}[];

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
    FaceComponent,
    IconComponent,
    LiveCastComponent,
    PadMenuDirective,
    PortalComponent,
    RouterLink,
    RulesStepComponent,
  ],
  templateUrl: "./arcade.component.html",
  styleUrl: "./arcade.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArcadeComponent {
  /** #/arcade?etape=carte */
  readonly etape = input<string>();
  /** #/arcade?retour=en-ligne : venu du salon, pour son personnage et ses armes */
  readonly retour = input<string>();

  private readonly salon = inject(OnlineService);
  protected readonly loadout = signal(loadLoadout());
  protected readonly rules = signal(loadRules());
  protected readonly settings = signal(loadSettings());
  protected readonly modes = MODES;
  protected readonly names = MODE_NAMES;
  protected readonly casts = CASTS;
  protected readonly roles = CAST;
  protected readonly maps = MAPS;
  /** Les cartes, puis le hasard */
  protected readonly places: readonly (MapId | null)[] = [...MAP_IDS, null];

  protected readonly most = computed(() => mostBots(this.loadout().map));
  protected readonly online = computed(() => this.retour() === "en-ligne");
  protected readonly creations = signal(loadCreations()).asReadonly();
  /** En ligne, c'est l'hôte du salon qui choisit les bots */
  protected readonly invites = computed(() => {
    const lobby = this.salon.lobby();
    return !this.online() || (lobby.step === "lobby" && lobby.host);
  });
  protected readonly made = computed(
    () => this.creations().find(({ id }) => id === this.loadout().made) ?? null,
  );
  protected readonly full = computed(
    () => this.creations().length >= MOST_CREATIONS,
  );
  protected readonly role = computed(() => {
    const { cast } = this.loadout();
    const made = this.made();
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
  protected readonly bodies = BODIES;
  protected readonly steps = computed<readonly Step[]>(() => {
    const { map } = this.loadout();
    const advised =
      isAdvised(this.rules()) && this.settings().level === "normal";
    const who: Step = {
      ...{ id: "perso", name: "Perso" },
      value: this.role()?.name ?? "Au hasard",
    };
    if (this.online()) {
      return [who, { id: "armes", name: "Armes", value: "Pour la carte" }];
    }
    return [
      { id: "mode", name: "Mode", value: MODE_NAMES[this.rules().mode] },
      {
        ...{ id: "carte", name: "Carte" },
        value: map ? MAPS[map].name : "Au hasard",
      },
      {
        ...{ id: "regles", name: "Règles" },
        value: advised ? "Conseillées" : "À la carte",
      },
      who,
    ];
  });
  protected readonly step = computed<StepId>(() => {
    const steps = [...this.steps().map(({ id }) => id), "armes" as const];
    return steps.find((id) => id === this.etape()) ?? steps[0]!;
  });
  /** L'étape allumée en haut : les armes font partie des règles */
  protected readonly lit = computed<StepId>(() =>
    this.step() === "armes" && !this.online() ? "regles" : this.step(),
  );
  private readonly router = inject(Router);

  constructor() {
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
    // (le personnage choisi peut être tout en bas de la liste)
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    effect(() => {
      if (this.step() === "perso") {
        setTimeout(() =>
          page
            .querySelector(".cast [aria-pressed=true]")
            ?.scrollIntoView?.({ block: "center" }),
        );
      }
    });
  }

  protected open(etape: StepId) {
    void this.router.navigate(["/arcade"], {
      queryParams: { etape },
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
    this.open("carte");
  }

  protected pickMap(map: MapId | null) {
    const { set } = this.loadout();
    this.save({ ...this.loadout(), map, set: fitSet(set, map) });
    const { bots } = this.rules();
    if (bots > mostBots(map)) {
      this.rule({ ...this.rules(), bots: mostBots(map) });
    }
    this.open("regles");
  }

  protected pickCast(cast: CastId | null) {
    this.save({ ...this.loadout(), cast, made: null });
  }

  protected pickMade(made: string) {
    this.save({ ...this.loadout(), made });
  }

  /** L'invite parmi les bots, ou le renvoie */
  protected invite(id: string) {
    const { guests } = this.loadout();
    this.save({
      ...this.loadout(),
      guests: guests.includes(id)
        ? guests.filter((one) => one !== id)
        : [...guests, id],
    });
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
    if (this.step() === "armes" && !this.online()) {
      this.open("regles");
    } else {
      void this.router.navigate([this.online() ? "/en-ligne" : "/"]);
    }
  }
}
