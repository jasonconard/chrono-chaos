import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
  untracked,
} from "@angular/core";
import type { Era, Part } from "../../craft/blueprint";
import { DRESSES, FINISHES, type Paint } from "../../craft/dresses";
import { eraIn } from "../../craft/sheets";
import { setDress, setFinish } from "../../craft/tune";
import { EditorState } from "./editor-state";
import { EraPickerComponent } from "./era-picker.component";
import { eraOf } from "./era-state";
import { SwatchComponent } from "./swatch.component";

type Tab = "mood" | Part;
const TABS: readonly { readonly id: Tab; readonly name: string }[] = [
  { id: "mood", name: "Ambiance" },
  { id: "walls", name: "Murs" },
  { id: "floor", name: "Sol" },
  { id: "ceiling", name: "Plafond" },
  { id: "facade", name: "Façade" },
];
/** Ce qu'on montre d'un habillage, de haut en bas */
const BANDS = {
  mood: ["high", "low", "floor"],
  walls: ["high", "high", "low"],
  floor: ["floor"],
  ceiling: ["ceiling"],
  facade: ["siding", "siding", "band"],
} as const;

/** Les matières d'une salle : une ambiance toute faite, ou partie par partie */
@Component({
  selector: "app-dress-panel",
  imports: [EraPickerComponent, SwatchComponent],
  template: `
    <div class="options" role="group" aria-label="Ce qu’on habille">
      @for (one of tabs; track one.id) {
        <button
          class="slant"
          type="button"
          [attr.aria-pressed]="tab() === one.id"
          (click)="tab.set(one.id)"
        >
          {{ one.name }}
        </button>
      }
    </div>
    <div class="tiles">
      <app-era-picker [(era)]="era" [(open)]="choosing" />
      @for (one of choices(); track one.id) {
        <button
          class="cut"
          type="button"
          [attr.aria-pressed]="worn() === one.id"
          (click)="wear(one.id)"
        >
          <app-swatch [paints]="one.paints" />
          <span>{{ one.name }}</span>
        </button>
      }
    </div>
  `,
  styleUrls: ["./panel.scss", "./dress-panel.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DressPanelComponent {
  private readonly state = inject(EditorState);
  protected readonly tabs = TABS;
  protected readonly tab = signal<Tab>("mood");
  /** Celui de la salle choisie ; une finition peut venir d'un autre */
  protected readonly era = linkedSignal<number | undefined, Era>({
    source: () => this.state.built()?.at,
    computation: () => {
      const hall = untracked(this.state.hall);
      return hall ? eraOf(hall) : "town";
    },
  });
  protected readonly choosing = signal(false);
  protected readonly choices = computed(() => {
    const [tab, era] = [this.tab(), this.era()];
    if (this.choosing()) {
      return [];
    }
    const bands: readonly (keyof (typeof DRESSES)[string]["paints"])[] =
      BANDS[tab];
    return Object.entries(tab === "mood" ? DRESSES : FINISHES[tab])
      .filter(([id]) => eraIn(id) === era)
      .map(([id, { name, paints }]) => ({
        ...{ id, name },
        paints: bands.flatMap((band): Paint[] => {
          const paint = paints[band];
          return paint ? [paint] : [];
        }),
      }));
  });
  /** Ce que porte la salle ; rien de coché si une partie a été changée depuis */
  protected readonly worn = computed(() => {
    const [hall, tab] = [this.state.hall(), this.tab()];
    return tab === "mood"
      ? hall?.finish
        ? null
        : hall?.dress
      : hall?.finish?.[tab];
  });

  protected wear(id: string) {
    const tab = this.tab();
    this.state.tune((plan, at) =>
      tab === "mood" ? setDress(plan, at, id) : setFinish(plan, at, tab, id),
    );
  }
}
