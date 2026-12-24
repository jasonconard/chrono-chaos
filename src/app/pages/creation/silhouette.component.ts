import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
} from "@angular/core";
import { FIGURES } from "../../game/look-figures";
import { MEASURES, type Measure, NOTCH, type Shape } from "../../sim/look";

const NAMES: Readonly<Record<Measure, string>> = {
  ...{ taille: "Taille", corpulence: "Corpulence", tete: "Tête" },
  ...{ epaules: "Épaules", poitrine: "Poitrine", ventre: "Ventre" },
  ...{ hanches: "Hanches", bras: "Bras", cuisses: "Cuisses" },
  mollets: "Mollets",
};
const same = (a: Shape, b: Shape): boolean =>
  MEASURES.every((one) => (a[one] ?? 0) === (b[one] ?? 0));

/** Où tombe un cran sur la barre */
const spot = (notch: number): string =>
  `${((notch + NOTCH) / (2 * NOTCH)) * 100}%`;

/** Le corps : une silhouette toute prête, puis chaque mesure à sa jauge */
@Component({
  selector: "app-silhouette",
  template: `
    <div class="figures" role="group" aria-label="Silhouettes toutes prêtes">
      @for (one of figures; track one.name) {
        <button
          class="slant"
          type="button"
          [attr.aria-pressed]="one.name === current()"
          (click)="shaped.emit(one.shape)"
        >
          {{ one.name }}
        </button>
      }
    </div>
    @if (locked()) {
      <p>Cette tenue garde la poitrine d’origine.</p>
    }
    <div class="gauges">
      @for (gauge of gauges(); track gauge.id) {
        <label>
          <span>{{ gauge.name }}</span>
          <input
            class="notched"
            type="range"
            step="1"
            [min]="-most"
            [max]="most"
            [value]="gauge.notch"
            [disabled]="gauge.locked"
            [style.--from]="gauge.from"
            [style.--to]="gauge.to"
            [style.--steps]="2 * most"
            [attr.aria-valuetext]="gauge.text"
            (input)="slide(gauge.id, $event)"
          />
          <output>{{ gauge.text }}</output>
        </label>
      }
    </div>
  `,
  styleUrls: ["../../shared/gauge.scss", "./silhouette.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SilhouetteComponent {
  readonly shape = input.required<Shape>();
  /** Un uniforme d'école : la poitrine ne se règle pas */
  readonly locked = input(false);
  readonly shaped = output<Shape>();
  /** Une jauge qui glisse, et laquelle */
  readonly slid = output<readonly [Shape, Measure]>();
  protected readonly most = NOTCH;
  protected readonly figures = FIGURES;
  protected readonly current = computed(
    () => FIGURES.find(({ shape }) => same(shape, this.shape()))?.name,
  );
  protected readonly gauges = computed(() =>
    MEASURES.map((id) => {
      const locked = this.locked() && id === "poitrine";
      const notch = locked ? 0 : (this.shape()[id] ?? 0);
      return {
        ...{ id, notch, locked, name: NAMES[id] },
        text: notch > 0 ? `+${notch}` : `${notch}`.replace("-", "−"),
        // (la barre part du milieu)
        ...{ from: spot(Math.min(0, notch)), to: spot(Math.max(0, notch)) },
      };
    }),
  );

  constructor() {
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // (la rangée défile de côté : la silhouette portée peut être au bout)
    afterNextRender(() =>
      page
        .querySelector("[aria-pressed=true]")
        ?.scrollIntoView?.({ block: "nearest", inline: "center" }),
    );
  }

  protected slide(id: Measure, event: Event) {
    const notch = (event.target as HTMLInputElement).valueAsNumber;
    this.slid.emit([{ ...this.shape(), [id]: notch }, id]);
  }
}
