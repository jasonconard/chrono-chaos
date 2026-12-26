import {
  ChangeDetectionStrategy,
  Component,
  inject,
  output,
} from "@angular/core";
import type { QuestKind } from "../../craft/blueprint";
import { SMASH_TIMES } from "../../craft/quests";
import { QUEST_NAMES } from "../../game/map-quests";
import { clock } from "../../game/hud-state";
import { IconComponent, type IconName } from "../../shared/icon.component";
import { PointsState } from "./points-state";
import { QuestState } from "./quest-state";

const KINDS: readonly {
  readonly id: QuestKind | null;
  readonly name: string;
  readonly icon: IconName;
  readonly about: string;
}[] = [
  {
    ...{ id: null, name: "Aucun", icon: "close" },
    about: "La carte n’a pas de défi",
  },
  {
    ...{ id: "race", name: QUEST_NAMES.race, icon: "flag" },
    about: "Passer les anneaux dans l’ordre, le plus vite possible",
  },
  {
    ...{ id: "range", name: QUEST_NAMES.range, icon: "target" },
    about: "Toucher les cartons depuis son poste, en une minute",
  },
  {
    ...{ id: "smash", name: QUEST_NAMES.smash, icon: "bottle" },
    about: "Casser tout ce qui se casse, avant la fin du temps",
  },
  {
    ...{ id: "siege", name: QUEST_NAMES.siege, icon: "skull" },
    about: "Tenir contre la horde, avec une seule vie",
  },
];

/** Le défi de la carte : lequel, de quoi le régler, et l'essayer */
@Component({
  selector: "app-quest-band",
  imports: [IconComponent],
  template: `
    <div class="how">
      @if (quest.mark(); as name) {
        <button
          class="slant"
          type="button"
          [attr.aria-pressed]="quest.marking()"
          (click)="points.take({ kind: 'mark' })"
        >
          <app-icon name="plus" />{{ name === "anneau" ? "Anneau" : "Carton" }}
        </button>
      }
      @if (quest.kind() === "smash") {
        <div role="group" aria-label="Temps">
          @for (one of times; track one) {
            <button
              class="slant time"
              type="button"
              [attr.aria-pressed]="quest.time() === one"
              (click)="quest.last(one)"
            >
              {{ clock(one) }}
            </button>
          }
        </div>
      }
      <span role="status">{{ quest.line() }}</span>
      @if (quest.kind()) {
        <button
          class="button try"
          type="button"
          [disabled]="!quest.ready()"
          (click)="tried.emit()"
        >
          <app-icon name="play" />Essayer
        </button>
      }
    </div>
    <div class="kinds" role="group" aria-label="Défi">
      @for (one of kinds; track one.name) {
        <button
          class="cut"
          type="button"
          [attr.aria-pressed]="quest.kind() === one.id"
          [attr.aria-description]="one.about"
          [title]="one.about"
          (click)="quest.choose(one.id)"
        >
          <app-icon [name]="one.icon" />
          <span>{{ one.name }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: 7px;
    }
    .how {
      display: flex;
      gap: 12px;
      align-items: center;
      min-height: 48px;

      > div {
        display: flex;
        flex: none;
      }

      > span {
        flex: 1;
        min-width: 0;
        font-size: 0.86rem;
        font-weight: 600;
        line-height: 1.2;
        color: var(--dim);
      }
    }
    .slant {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: 126px;
      min-height: 48px;
      padding: 0 14px;
      font-size: 0.9rem;
      font-weight: 700;

      &.time {
        min-width: 66px;
        padding: 0 10px;
      }
    }
    .try {
      flex: none;
      min-height: 48px;
      padding: 0 16px;
      font-size: 1rem;
    }
    .kinds {
      display: flex;
      gap: 6px;

      button {
        --corner: 9px;
        display: flex;
        flex: 1 0 74px;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        height: 66px;
        padding: 9px 2px 7px;
        font-size: 0.86rem;
        font-weight: 700;

        &[aria-pressed="true"] {
          --edge: #d5f8ff;
          --fill: #0b5a76;
          color: var(--text);
        }
      }

      app-icon {
        font-size: 1.5rem;
        color: var(--accent);
      }
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        gap: 14px;
      }
      .how {
        flex-wrap: wrap;
        order: 1;

        > div {
          flex-wrap: wrap;
        }

        > span {
          flex: 1 0 100%;
          order: -1;
          font-size: 0.95rem;
          line-height: 1.35;
        }
      }
      .kinds {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));

        button {
          height: 76px;
          font-size: 0.95rem;
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestBandComponent {
  protected readonly quest = inject(QuestState);
  protected readonly points = inject(PointsState);
  protected readonly kinds = KINDS;
  protected readonly times = SMASH_TIMES;
  protected readonly clock = clock;
  /** On va le tenter */
  readonly tried = output<void>();
}
