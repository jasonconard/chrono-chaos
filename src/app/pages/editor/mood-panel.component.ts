import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from "@angular/core";
import { ERAS, type Mood } from "../../craft/blueprint";
import { MAPS } from "../../sim/maps";
import { IconComponent } from "../../shared/icon.component";
import { EditorState } from "./editor-state";

type Page = "sky" | "sound" | "arms";
interface Row {
  readonly key: keyof Mood;
  readonly name: string;
  /** Le premier est celui d'une carte neuve */
  readonly options: readonly {
    readonly id: string;
    readonly name: string;
  }[];
  readonly page: Page;
  /** Trop de choix pour une seule ligne */
  readonly grid?: true;
}

const PAGES: readonly { readonly id: Page; readonly name: string }[] = [
  { id: "sky", name: "Ciel" },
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
    ...{ page: "sound", key: "tune", name: "Musique", grid: true },
    options: [...MAPS_ROW, { id: "none", name: "Aucune" }],
  },
  {
    ...{ page: "sound", key: "air", name: "Bruits", grid: true },
    options: [...MAPS_ROW, { id: "none", name: "Aucun" }],
  },
  {
    ...{ page: "arms", key: "arms", name: "Set d’armes", grid: true },
    options: [{ id: "", name: "Au choix" }, ...MAPS_ROW],
  },
];

/** Les réglages de toute la carte : le ciel, le son, les armes */
@Component({
  selector: "app-mood-panel",
  imports: [IconComponent],
  template: `
    <h2 class="hidden">Réglages de la carte</h2>
    <header>
      <div class="options" role="group" aria-label="Réglages">
        @for (one of pages; track one.id) {
          <button
            class="slant"
            type="button"
            [attr.aria-pressed]="page() === one.id"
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
        [class.wide]="row.grid"
        [attr.aria-label]="row.name"
      >
        <span>{{ row.name }}</span>
        <div [class]="row.grid ? 'grid' : 'options'">
          @for (one of row.options; track one.id) {
            <button
              [class]="row.grid ? 'cut' : 'slant'"
              type="button"
              [attr.aria-pressed]="row.now === one.id"
              (click)="choose(row, one.id)"
            >
              {{ one.name }}
            </button>
          }
        </div>
      </div>
    }
    @if (page() === "arms") {
      <p>Le set s’applique quand on n’a pas composé le sien.</p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 10px;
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
    .close {
      width: 48px;
      padding: 0;
    }
    .options button {
      min-height: 48px;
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
