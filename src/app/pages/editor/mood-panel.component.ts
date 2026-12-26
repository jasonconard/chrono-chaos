import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { ERAS, type Mood } from "../../craft/blueprint";
import { MAPS } from "../../sim/maps";
import { IconComponent } from "../../shared/icon.component";
import { EdgesPanelComponent } from "./edges-panel.component";
import { EdgesState } from "./edges-state";
import { EditorState } from "./editor-state";
import { ReelComponent } from "./reel.component";

type Page = "sky" | "edges" | "sound" | "arms";
interface Row {
  readonly key: keyof Mood;
  readonly name: string;
  /** Le premier est celui d'une carte neuve */
  readonly options: readonly {
    readonly id: string;
    readonly name: string;
  }[];
  readonly page: Page;
  /** Trop de choix pour une seule ligne : trois par ligne, ou une ligne qui défile */
  readonly many?: "grid" | "reel";
}

const PAGES: readonly { readonly id: Page; readonly name: string }[] = [
  { id: "sky", name: "Ciel" },
  { id: "edges", name: "Bords" },
  { id: "sound", name: "Son" },
  { id: "arms", name: "Armes" },
];
const MAPS_ROW = ERAS.map((id) => ({ id, name: MAPS[id].name }));
const ROWS: readonly Row[] = [
  {
    ...{ page: "sky", key: "hour", name: "Moment" },
    options: [
      { id: "dusk", name: "Soir" },
      { id: "day", name: "Jour" },
      { id: "night", name: "Nuit" },
    ],
  },
  {
    ...{ page: "sky", key: "horizon", name: "Horizon", many: "reel" },
    options: [
      ...[
        { id: "town", name: "Désert" },
        { id: "castle", name: "Montagnes" },
        { id: "tower", name: "Gratte-ciel" },
        // (la même ville, vue de la rue)
        { id: "avenue", name: "Avenue" },
      ],
      ...[
        { id: "alley", name: "Vieux quartier" },
        { id: "planet", name: "Canyons" },
        { id: "manor", name: "Forêt" },
      ],
    ],
  },
  {
    ...{ page: "sky", key: "weather", name: "Météo" },
    options: [
      { id: "clear", name: "Clair" },
      { id: "rain", name: "Pluie" },
      { id: "sand", name: "Sable" },
    ],
  },
  {
    ...{ page: "sky", key: "gravity", name: "Gravité" },
    options: [
      { id: "normal", name: "Normale" },
      { id: "low", name: "Faible" },
    ],
  },
  {
    ...{ page: "sound", key: "tune", name: "Musique", many: "grid" },
    options: [...MAPS_ROW, { id: "none", name: "Aucune" }],
  },
  {
    ...{ page: "sound", key: "air", name: "Bruits", many: "grid" },
    options: [...MAPS_ROW, { id: "none", name: "Aucun" }],
  },
  {
    ...{ page: "arms", key: "arms", name: "Set d’armes", many: "grid" },
    options: [{ id: "", name: "Au choix" }, ...MAPS_ROW],
  },
];

/** Les réglages de toute la carte : le ciel, les bords, le son, les armes */
@Component({
  selector: "app-mood-panel",
  imports: [
    EdgesPanelComponent,
    IconComponent,
    NgTemplateOutlet,
    ReelComponent,
  ],
  template: `
    <h2 class="hidden">Réglages de la carte</h2>
    <header>
      <div class="options" role="group" aria-label="Réglages">
        @for (one of pages; track one.id) {
          <button
            class="slant"
            type="button"
            [attr.aria-pressed]="page() === one.id"
            [class.off]="one.id === 'edges' && edges.off()"
            (click)="page.set(one.id)"
          >
            {{ one.name }}
          </button>
        }
      </div>
      <button
        class="button close"
        type="button"
        aria-label="Fermer"
        (click)="closed.emit()"
      >
        <app-icon name="close" />
      </button>
    </header>
    @for (row of rows(); track row.key) {
      <div
        class="row"
        role="group"
        [class.wide]="row.many === 'grid'"
        [attr.aria-label]="row.name"
      >
        <span>{{ row.name }}</span>
        @if (row.many === "reel") {
          <app-reel>
            <ng-container [ngTemplateOutlet]="choices" />
          </app-reel>
        } @else {
          <div [class]="row.many ? 'grid' : 'options'">
            <ng-container [ngTemplateOutlet]="choices" />
          </div>
        }
        <ng-template #choices>
          @for (one of row.options; track one.id) {
            <button
              [class]="row.many === 'grid' ? 'cut' : 'slant'"
              type="button"
              [attr.aria-pressed]="row.now === one.id"
              (click)="choose(row, one.id)"
            >
              {{ one.name }}
            </button>
          }
        </ng-template>
      </div>
    }
    @if (page() === "edges") {
      <app-edges-panel />
    }
    @if (page() === "arms") {
      <p>Le set s’applique quand on n’a pas composé le sien.</p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    header {
      display: flex;
      gap: 10px;

      .options {
        flex: 1;
      }
    }
    // (panneau étroit : à chaque onglet la largeur de son nom)
    @media (min-width: 1100px) and (min-height: 560px) {
      header {
        gap: 4px;

        button:not(.close) {
          flex: 1 1 auto;
          padding: 0 10px;
          font-size: 0.88rem;
        }
      }
    }
    .close {
      width: 48px;
      padding: 0;
    }
    .options button,
    app-reel button {
      min-height: 48px;
    }
    // (chacun la largeur de son nom : la ligne défile)
    app-reel button {
      flex: 0 0 auto;
      padding: 0 20px;
    }
    .off:not([aria-pressed="true"]) {
      color: #a3cadd80;
    }
    .row {
      display: grid;
      grid-template-columns: 4.6rem 1fr;
      gap: 4px;
      align-items: center;
      font-weight: 600;

      &.wide {
        grid-template-columns: 1fr;
      }
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;

      button {
        --corner: 8px;
        min-height: 48px;
        padding: 2px 4px;
        font-size: 0.85rem;
        font-weight: 700;
        line-height: 1.1;
      }
    }
    p {
      margin: 0;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--dim);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MoodPanelComponent {
  private readonly state = inject(EditorState);
  protected readonly edges = inject(EdgesState);
  readonly closed = output<void>();
  protected readonly pages = PAGES;
  protected readonly page = signal<Page>("sky");
  protected readonly rows = computed(() => {
    const mood = this.state.plan().mood ?? {};
    return ROWS.filter(({ page }) => page === this.page()).map((row) => ({
      ...{ ...row, now: mood[row.key] ?? row.options[0]!.id },
    }));
  });

  protected choose({ key, options }: Row, id: string) {
    this.state.change((plan) => {
      if ((plan.mood?.[key] ?? options[0]!.id) === id) {
        return plan;
      }
      const mood: Partial<Record<keyof Mood, string>> = { ...plan.mood };
      // (le réglage d'une carte neuve ne s'écrit pas)
      if (id === options[0]!.id) {
        delete mood[key];
      } else {
        mood[key] = id;
      }
      const some = Object.keys(mood).length > 0;
      return { ...plan, mood: some ? (mood as Mood) : undefined };
    });
  }
}
