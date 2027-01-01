import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { findCreation } from "../../game/creations";
import { isOpen, isWon, loadProgress, missing } from "../../game/ligue";
import { loadLoadout } from "../../game/loadout";
import { clock } from "../../game/hud-state";
import { WEAPON_NAMES } from "../../game/weapon-names";
import { MODE_NAMES, summary } from "../../game/match-rules";
import {
  MEDAL_NAMES,
  Medal,
  goalOf,
  rankOf,
  sayScore,
} from "../../game/medals";
import { loadSettings } from "../../game/settings";
import {
  FAMILIES,
  FAMILY_NAMES,
  Family,
  LEAGUES,
  Trial,
  findTrial,
  isLeague,
  trialsOf,
} from "../../game/trials";
import { BackdropComponent } from "../../shared/backdrop.component";
import { FaceComponent } from "../../shared/face.component";
import { IconComponent } from "../../shared/icon.component";
import { goImmersive } from "../../shared/immersive";
import { MedalComponent } from "../../shared/medal.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { RewardComponent } from "../../shared/reward.component";
import { CAST } from "../../sim/cast";
import { BODIES } from "../../sim/look";
import { MAPS } from "../../sim/maps";

/** Celles qu'on annonce : le reste est une affaire entre le jeu et le joueur */
const SHOWN = ["bronze", "silver", "gold"] as const satisfies readonly Medal[];

const several = (n: number) => `${n} médaille${n > 1 ? "s" : ""}`;

/** Les ligues et les défis, l'épreuve choisie, et de quoi la jouer */
@Component({
  selector: "app-ligue",
  imports: [
    BackdropComponent,
    FaceComponent,
    IconComponent,
    MedalComponent,
    PadMenuDirective,
    RewardComponent,
    RouterLink,
  ],
  templateUrl: "./ligue.component.html",
  styleUrl: "./ligue.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LigueComponent {
  /** #/ligue?epreuve=bienvenue */
  readonly epreuve = input<string>();
  /** #/ligue?famille=pro */
  readonly famille = input<string>();

  private readonly progress = loadProgress();
  private readonly settings = loadSettings();
  protected readonly maps = MAPS;
  protected readonly medals = SHOWN;
  protected readonly names = MEDAL_NAMES;
  protected readonly who = this.player();

  protected readonly tabs = FAMILIES.map((id) => {
    const all = trialsOf(id);
    const lacking = missing(id, this.progress, this.settings);
    const done = all.filter((trial) => this.medalOf(trial)).length;
    return {
      ...{ id, name: FAMILY_NAMES[id], locked: lacking > 0 },
      league: isLeague(id),
      about: lacking
        ? `Encore ${several(lacking)}`
        : `${isLeague(id) ? several(done) : done} sur ${all.length}`,
    };
  });
  protected readonly leagues = this.tabs.filter(({ league }) => league);
  protected readonly dares = this.tabs.filter(({ league }) => !league);

  protected readonly family = computed<Family>(
    () =>
      this.known(findTrial(this.epreuve())?.family) ??
      this.known(this.famille()) ??
      this.current(),
  );
  /** Une famille qui a son onglet ici */
  private known(family: string | undefined) {
    return FAMILIES.find((id) => id === family);
  }
  protected readonly tiles = computed(() =>
    trialsOf(this.family()).map((trial) => ({
      ...{ trial, id: trial.id, name: trial.name, medal: this.medalOf(trial) },
      place: MAPS[trial.map].name,
      image: `assets/menu/maps/${trial.map}.webp`,
      open: isOpen(trial, this.progress, this.settings),
    })),
  );
  /** Celle de la fiche : la choisie, sinon la première ouverte encore sans médaille */
  protected readonly chosen = computed(() => {
    const tiles = this.tiles();
    return (
      tiles.find(({ id }) => id === this.epreuve()) ??
      tiles.find(({ open, medal }) => open && !medal) ??
      tiles[0]!
    );
  });
  protected readonly sheet = computed(() => {
    const { trial, open, medal } = this.chosen();
    const best = this.progress[trial.id]?.best;
    return {
      ...{ trial, open, won: isWon(trial, this.progress) },
      about: this.aboutOf(trial),
      best: best === undefined ? null : sayScore(trial.measure, best),
      // (tout est atteint : la médaille qu'on a prend la place de l'or)
      goals: SHOWN.map((one) => ({
        medal: one === "gold" && rankOf(medal) > rankOf(one) ? medal! : one,
        line: goalOf(trial, one),
        done: rankOf(medal) >= rankOf(one),
      })),
      why: open ? null : this.whyShut(trial),
    };
  });
  private readonly router = inject(Router);

  protected choose(epreuve: string) {
    this.show({ epreuve });
  }

  protected open(famille: Family) {
    this.show({ famille });
  }

  /** L1 et R1 : la famille d'à côté */
  protected turn(by: 1 | -1) {
    const next =
      FAMILIES[FAMILIES.findIndex((id) => id === this.family()) + by];
    if (next) {
      this.open(next);
    }
  }

  protected play(epreuve: string) {
    this.launch({ epreuve });
  }

  protected train() {
    this.launch({ mode: "cibles" });
  }

  protected back() {
    void this.router.navigate(["/"]);
  }

  private launch(queryParams: Record<string, string>) {
    void goImmersive();
    void this.router.navigate(["/jeu"], { queryParams });
  }

  private show(queryParams: { epreuve: string } | { famille: Family }) {
    void this.router.navigate(["/ligue"], { queryParams, replaceUrl: true });
  }

  private medalOf({ id }: Trial): Medal | null {
    return this.progress[id]?.medal ?? null;
  }

  /** La ligue où l'on en est : la dernière ouverte */
  private current(): Family {
    const open = LEAGUES.filter(
      (id) => !missing(id, this.progress, { ...this.settings, unlock: false }),
    );
    return open.at(-1)!;
  }

  private aboutOf({ rules, map, drill, set }: Trial): string {
    if (rules.time === Infinity) {
      return `${MAPS[map].name}. Seul contre ${rules.bots} gardes, à mains nues`;
    }
    if (drill) {
      const arm = WEAPON_NAMES[set[0]!];
      return `${MAPS[map].name}. Seul, ${clock(rules.time)} au plus. ${arm}`;
    }
    return `${MAPS[map].name}. ${MODE_NAMES[rules.mode]} : ${summary(rules)}`;
  }

  private whyShut(trial: Trial): string {
    if (isLeague(trial.family)) {
      const lacking = missing(trial.family, this.progress, this.settings);
      const before = LEAGUES[LEAGUES.indexOf(trial.family as "pro") - 1]!;
      return `Encore ${several(lacking)} en ligue ${FAMILY_NAMES[before]}`;
    }
    const all = trialsOf(trial.family);
    const before = all[all.indexOf(trial) - 1]!;
    return `D’abord une médaille dans «\u00a0${before.name}\u00a0»`;
  }

  private player() {
    const { cast, made } = loadLoadout();
    const own = findCreation(made);
    return own
      ? { name: own.name, cast: BODIES[own.look.body].cast, made: own.id }
      : cast && { name: CAST[cast].name, cast, made: null };
  }
}
