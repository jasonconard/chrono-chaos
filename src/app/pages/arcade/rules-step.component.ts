import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from "@angular/core";
import { clock } from "../../game/hud-state";
import {
  BAGS,
  BONUSES,
  CLOCKS,
  GOALS,
  LIVES,
  MatchRules,
  POINTS,
  ROUNDS,
  TIMES,
  advised,
  isAdvised,
  sidesOf,
} from "../../game/match-rules";
import type { Creation } from "../../game/creations";
import { Loadout, isAdvisedSet } from "../../game/loadout";
import type { Settings } from "../../game/settings";
import { troopView } from "../../game/troops";
import { IconComponent } from "../../shared/icon.component";
import { sided, timely } from "../../sim/quests";
import type { VipRule } from "../../sim/escort";
import type { Level } from "../../sim/level";
import { TroopFacesComponent } from "./troop-faces.component";

type Options = readonly (readonly [value: number | boolean, label: string])[];

const NO_YES: Options = [
  [false, "Non"],
  [true, "Oui"],
];

/** Ce qu'on met dans la partie, ou pas : chaque bouton s'allume seul */
const EXTRAS: readonly (readonly [
  key: "kits" | "boosts" | "radar",
  name: string,
])[] = [
  ["kits", "Soins"],
  ["boosts", "Bonus"],
  ["radar", "Radar"],
];

const VIP_NAMES: readonly (readonly [VipRule, string])[] = [
  ["draw", "Au sort"],
  ["me", "Moi"],
  ["bot", "Un bot"],
];
/** À plusieurs, « moi » voudrait dire quelqu'un d'autre sur chaque appareil */
const VIPS_ONLINE: typeof VIP_NAMES = [
  ["draw", "Au sort"],
  ["me", "Joueur"],
  ["bot", "Bot"],
];

interface Gauge {
  readonly key:
    "goal" | "points" | "bags" | "round" | "lives" | "time" | "clock" | "bonus";
  readonly name: string;
  readonly stops: readonly number[];
  /** Le cran choisi, et ce qu'il vaut */
  readonly at: number;
  readonly value: string;
  readonly unit: string;
}

const LEVELS: readonly (readonly [Level, string])[] = [
  ["easy", "Facile"],
  ["normal", "Normal"],
  ["hard", "Difficile"],
];

/** Les règles de la partie, et ses adversaires */
@Component({
  selector: "app-rules-step",
  imports: [IconComponent, TroopFacesComponent],
  template: `
    <section class="card">
      <header>
        <h2>La partie</h2>
        <button
          class="advised"
          type="button"
          [disabled]="advised()"
          (click)="reset()"
        >
          <app-icon name="undo" />Conseillées
        </button>
      </header>
      @for (gauge of gauges(); track gauge.key) {
        <label class="row gauge">
          {{ gauge.name }}
          <input
            type="range"
            min="0"
            [max]="gauge.stops.length - 1"
            step="1"
            class="notched"
            [style.--steps]="gauge.stops.length - 1"
            [value]="gauge.at"
            [style.--at]="(gauge.at / (gauge.stops.length - 1)) * 100 + '%'"
            [attr.aria-label]="gauge.name"
            [attr.aria-valuetext]="gauge.value + ' ' + gauge.unit"
            (input)="slide(gauge, $event)"
          />
          <output>
            {{ gauge.value }} <small>{{ gauge.unit }}</small>
          </output>
        </label>
      }
      @if (rules().mode === "escort") {
        <div class="row" role="group" aria-label="Protégé">
          Protégé
          <div class="options">
            @for (option of vips(); track option[0]) {
              <button
                class="slant"
                type="button"
                [attr.aria-pressed]="rules().vip === option[0]"
                (click)="change('vip', option[0])"
              >
                {{ option[1] }}
              </button>
            }
          </div>
        </div>
      }
      <div class="row" role="group" aria-label="Un tir tue">
        Un tir tue
        <div class="options">
          @for (option of choice; track option[0]) {
            <button
              class="slant"
              type="button"
              [attr.aria-pressed]="rules().lethal === option[0]"
              (click)="change('lethal', option[0])"
            >
              {{ option[1] }}
            </button>
          }
        </div>
      </div>
      <div class="row" role="group" aria-label="Avec">
        Avec
        <div class="options">
          @for (extra of extras; track extra[0]) {
            <button
              class="slant"
              type="button"
              [attr.aria-pressed]="rules()[extra[0]]"
              (click)="change(extra[0], !rules()[extra[0]])"
            >
              {{ extra[1] }}
            </button>
          }
        </div>
      </div>
    </section>
    <section class="card">
      <header>
        <h2>{{ horde() ? "À la fois" : "Les bots" }}</h2>
        @if (!online() || horde()) {
          <div class="count" role="group" aria-label="Nombre">
            <button
              class="button"
              type="button"
              aria-label="Un bot de moins"
              [disabled]="rules().bots === 1"
              (click)="change('bots', rules().bots - 1)"
            >
              <app-icon name="minus" />
            </button>
            <output>
              {{ rules().bots }}
              @if (camps()) {
                <small>{{ sides() }}</small>
              }
            </output>
            <button
              class="button"
              type="button"
              aria-label="Un bot de plus"
              [disabled]="rules().bots >= most()"
              (click)="change('bots', rules().bots + 1)"
            >
              <app-icon name="plus" />
            </button>
          </div>
        }
      </header>
      <div class="row" role="group" aria-label="Niveau">
        Niveau
        <div class="options">
          @for (level of levels; track level[0]) {
            <button
              class="slant"
              type="button"
              [attr.aria-pressed]="settings().level === level[0]"
              (click)="tuned.emit({ ...settings(), level: level[0] })"
            >
              {{ level[1] }}
            </button>
          }
        </div>
      </div>
      @if (camps()) {
        <div class="row" role="group" aria-label="Tir allié">
          Tir allié
          <div class="options">
            @for (option of choice; track option[0]) {
              <button
                class="slant"
                type="button"
                [attr.aria-pressed]="rules().friendly === option[0]"
                (click)="change('friendly', option[0])"
              >
                {{ option[1] }}
              </button>
            }
          </div>
        </div>
      }
      @if (!horde()) {
        <div class="row">
          Troupe
          <button
            class="button more"
            type="button"
            aria-label="Choisir la troupe des bots"
            (click)="opened.emit('troupe')"
          >
            <app-troop-faces
              [members]="troop().members"
              [creations]="creations()"
              [most]="3"
            />
            <span>
              {{ troop().name }} <small>{{ troop().about }}</small>
            </span>
            <app-icon name="next" />
          </button>
        </div>
      }
      <div class="row">
        Armes
        <button
          class="button more arms"
          type="button"
          aria-label="Choisir les armes"
          (click)="opened.emit('armes')"
        >
          <span>
            <small>{{ usual() ? "Conseillées" : "À la carte" }}</small>
            @for (id of loadout().set; track id) {
              <img [src]="'assets/menu/arms/' + id + '.webp'" alt="" />
            }
          </span>
          <app-icon name="next" />
        </button>
      </div>
    </section>
  `,
  styleUrl: "../../shared/gauge.scss",
  styles: `
    :host {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      // (trop haut, il défile au lieu de monter sur les étapes)
      align-content: safe center;
      overflow-y: auto;
      scrollbar-width: none;
    }
    .card {
      gap: 4px;
      padding: 8px 18px 10px;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 48px;
    }
    .advised {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 48px;
      padding: 0 8px;
      border: 0;
      color: var(--accent);
      background: none;
      font: inherit;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;

      &:disabled {
        visibility: hidden;
      }

      &:focus-visible {
        outline: 2px solid #fff;
        outline-offset: -8px;
      }
    }
    .row {
      display: grid;
      grid-template-columns: 5.6rem minmax(0, 1fr);
      align-items: center;
      gap: 8px;
      min-height: 48px;
      font-size: 0.98rem;
      font-weight: 600;
    }
    .row.gauge {
      grid-template-columns: 5.6rem minmax(0, 1fr) 4.1rem;

      output {
        text-align: right;
        white-space: nowrap;
      }

      small {
        display: inline;
      }
    }
    .count {
      display: flex;
      align-items: center;
      gap: 6px;

      output {
        min-width: 76px;
      }
    }
    .count .button {
      width: 56px;
      padding: 0;
    }
    output {
      font-size: 1.5rem;
      font-weight: 700;
      line-height: 1;
      text-align: center;

      small {
        display: block;
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--dim);
      }
    }
    .more {
      min-width: 0;
      height: 48px;
      padding: 0 10px;

      app-troop-faces {
        flex: 0 0 96px;
        height: 42px;
        justify-content: flex-start;
      }

      span {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        font-size: 0.85rem;
        line-height: 1.15;
      }

      small {
        display: block;
        color: var(--accent);
        font-size: 0.8rem;
        font-weight: 500;
      }

      img {
        width: 20%;
        height: 26px;
        object-fit: contain;
      }
    }
    // (étroit : le nom de la troupe sur deux lignes, sans rien dessous)
    @media (max-width: 860px) {
      .card + .card .row {
        grid-template-columns: 4.3rem minmax(0, 1fr);
      }
      .more app-troop-faces {
        flex-basis: 78px;
      }
      app-troop-faces + span small {
        display: none;
      }
    }
    @media (min-height: 560px) {
      .card {
        gap: 18px;
        padding: 24px 28px 28px;
      }
      .row.gauge {
        grid-template-columns: 7rem minmax(0, 1fr) 4.4rem;
      }
      .row {
        grid-template-columns: 7rem minmax(0, 1fr);
        font-size: 1.1rem;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RulesStepComponent {
  readonly rules = input.required<MatchRules>();
  /** Le niveau des bots est un réglage : il se change aussi en pleine partie */
  readonly settings = input.required<Settings>();
  readonly loadout = input.required<Loadout>();
  readonly creations = input.required<readonly Creation[]>();
  /** En ligne, les bots prennent les places libres : leur nombre ne se choisit pas */
  readonly online = input(false);
  readonly ruled = output<MatchRules>();
  readonly tuned = output<Settings>();
  readonly opened = output<"troupe" | "armes">();
  protected readonly troop = computed(() =>
    troopView(this.loadout().troop, this.loadout().map),
  );
  protected readonly usual = computed(() => isAdvisedSet(this.loadout().set));
  protected readonly extras = EXTRAS;
  protected readonly vips = computed(() =>
    this.online() ? VIPS_ONLINE : VIP_NAMES,
  );
  /** Des crans de plus en plus écartés, selon ce que compte le mode */
  protected readonly gauges = computed((): readonly Gauge[] => {
    const { mode, goal, lives, time, bonus, points } = this.rules();
    const { clock: start, bags } = this.rules();
    if (mode === "countdown") {
      return [
        {
          ...{ key: "clock", name: "Au départ", stops: CLOCKS, unit: "" },
          ...{ at: CLOCKS.findIndex((n) => n === start), value: clock(start) },
        },
        {
          ...{ key: "bonus", name: "Par victime", stops: BONUSES, unit: "s" },
          ...{ at: BONUSES.findIndex((n) => n === bonus), value: `+${bonus}` },
        },
      ];
    }
    if (mode === "escort") {
      const { round } = this.rules();
      const at = ROUNDS.findIndex((n) => n === round);
      return [
        {
          ...{ key: "round", name: "Manche", stops: ROUNDS, unit: "" },
          ...{ at, value: clock(round) },
        },
      ];
    }
    const long = time === Infinity;
    const hours = time >= 3600;
    const score: Gauge =
      mode === "survival" || mode === "horde"
        ? {
            ...{ key: "lives", name: "Vies", stops: LIVES, unit: "" },
            ...{ at: LIVES.findIndex((n) => n === lives), value: `${lives}` },
          }
        : mode === "heist"
          ? {
              ...{ key: "bags", name: "Butins", stops: BAGS, unit: "" },
              ...{ at: BAGS.findIndex((n) => n === bags), value: `${bags}` },
            }
          : timely(mode)
            ? {
                ...{ key: "points", stops: POINTS },
                at: POINTS.findIndex((n) => n === points),
                value: `${points}`,
                ...(mode === "zones" || mode === "colossus"
                  ? { name: "Points", unit: "" }
                  : { name: "À tenir", unit: "s" }),
              }
            : {
                ...{ key: "goal", name: "Victimes", stops: GOALS, unit: "" },
                ...{ at: GOALS.findIndex((n) => n === goal), value: `${goal}` },
              };
    if (mode === "horde") {
      return [score];
    }
    return [
      // (au virus, seul le temps compte)
      ...(mode === "virus" ? [] : [score]),
      {
        ...{ key: "time", name: "Durée", stops: TIMES },
        at: TIMES.findIndex((n) => n === time),
        value: long ? "" : `${time / (hours ? 3600 : 60)}`,
        unit: long ? "illimitée" : hours ? "h" : "min",
      },
    ];
  });
  protected readonly choice = NO_YES;
  protected readonly horde = computed(() => this.rules().mode === "horde");
  protected readonly camps = computed(() => sided(this.rules().mode));
  protected readonly sides = computed(() => sidesOf(this.rules()));
  protected readonly levels = LEVELS;
  /** Combien de bots tiennent sur la carte choisie */
  readonly most = input(7);
  protected readonly advised = computed(
    () => isAdvised(this.rules()) && this.settings().level === "normal",
  );

  protected slide({ key, stops }: Gauge, event: Event) {
    const at = (event.target as HTMLInputElement).valueAsNumber;
    this.change(key, stops[at]!);
  }

  protected change(key: keyof MatchRules, value: MatchRules[keyof MatchRules]) {
    this.ruled.emit({ ...this.rules(), [key]: value });
  }

  protected reset() {
    this.ruled.emit(advised(this.rules().mode));
    this.tuned.emit({ ...this.settings(), level: "normal" });
  }
}
