import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  type WritableSignal,
} from "@angular/core";
import { Router } from "@angular/router";
import type { Blueprint } from "../../craft/blueprint";
import { SAMPLES, type SampleId } from "../../craft/samples";
import { SHELF, newMapId, unusedName } from "../../game/map-shelf";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";

const MODELS: readonly { readonly id: SampleId; readonly about: string }[] = [
  { id: "petite", about: "Un bar et une grange" },
  { id: "moyenne", about: "Un relais, étage et cave" },
  { id: "grande", about: "Une ville et sa mine" },
];
/** Le côté du terrain (m) */
const [LEAST, MOST] = [20, 80];

/** D'où part une nouvelle carte : un terrain vide, ou une carte toute faite à changer */
@Component({
  selector: "app-new-map",
  imports: [BackdropComponent, IconComponent, PadMenuDirective],
  template: `
    <main class="scene" appPadMenu (back)="back()">
      <app-backdrop />
      <div class="page">
        <header>
          <button
            class="button square"
            type="button"
            aria-label="Mes cartes"
            data-cue="back"
            (click)="back()"
          >
            <app-icon name="back" />
          </button>
          <h1>Nouvelle carte <small>Tout pourra changer ensuite</small></h1>
          <button class="button button-main" type="button" (click)="create()">
            <app-icon name="check" />Créer
          </button>
        </header>
        <ul>
          <li>
            <button
              class="cut map"
              type="button"
              [attr.aria-pressed]="!model()"
              (click)="model.set(null)"
            >
              <span class="photo">
                <span class="plot">
                  <span
                    class="field"
                    [style.width.%]="(100 * wide()) / limit"
                    [style.height.%]="(100 * long()) / limit"
                  ></span>
                </span>
              </span>
              <b>Terrain vide</b>
              <small>On part de zéro</small>
            </button>
          </li>
          @for (one of models; track one.id) {
            <li>
              <button
                class="cut map"
                type="button"
                [attr.aria-pressed]="model() === one.id"
                (click)="model.set(one.id)"
              >
                <span class="photo">
                  <img
                    [src]="'assets/editor/' + one.id + '-carte.webp'"
                    alt=""
                    width="320"
                    height="200"
                  />
                </span>
                <b>{{ samples[one.id].name }}</b>
                <small>{{ one.about }}</small>
              </button>
            </li>
          }
        </ul>
        <footer>
          @if (!model()) {
            @for (gauge of gauges; track gauge.name) {
              <label>
                {{ gauge.name }}
                <input
                  type="range"
                  step="1"
                  [min]="least"
                  [max]="limit"
                  [value]="gauge.at()"
                  [style.--at]="
                    ((gauge.at() - least) / (limit - least)) * 100 + '%'
                  "
                  [attr.aria-label]="gauge.name"
                  [attr.aria-valuetext]="gauge.at() + ' m'"
                  (input)="slide(gauge.at, $event)"
                />
                <output>{{ gauge.at() }} m</output>
              </label>
            }
          }
        </footer>
      </div>
    </main>
  `,
  styleUrls: ["./page.scss", "../../shared/gauge.scss"],
  styles: `
    footer {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 34px;
      min-height: 50px;
      font-weight: 600;
    }
    label {
      display: grid;
      grid-template-columns: auto 1fr 46px;
      align-items: center;
      gap: 14px;
    }
    input {
      height: 50px;
    }
    output {
      color: var(--accent);
      font-weight: 700;
      text-align: right;
    }
    /* Un carré du plus grand terrain possible, et le nôtre au milieu */
    .plot {
      display: grid;
      place-items: center;
      height: 92px;
      aspect-ratio: 1;
      background: repeating-conic-gradient(#0a2436 0 25%, #04101c 0 50%) 0 0 /
        25% 25%;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      .plot {
        height: 160px;
      }
    }
    .field {
      border: 2px solid var(--accent);
      background: #0b5a76;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewMapComponent {
  protected readonly models = MODELS;
  protected readonly samples = SAMPLES;
  protected readonly least = LEAST;
  protected readonly limit = MOST;
  protected readonly model = signal<SampleId | null>(null);
  protected readonly wide = signal(40);
  protected readonly long = signal(40);
  protected readonly gauges = [
    { name: "Largeur", at: this.wide },
    { name: "Longueur", at: this.long },
  ];
  private readonly shelf = inject(SHELF);
  private readonly router = inject(Router);

  protected slide(at: WritableSignal<number>, { target }: Event) {
    at.set((target as HTMLInputElement).valueAsNumber);
  }

  protected async create() {
    const model = this.model();
    const from: Omit<Blueprint, "name"> & { name?: string } = model
      ? SAMPLES[model]
      : {
          ...{ version: 1, halls: [], spawns: [], arms: [] },
          ground: { x: 0, z: 0, w: this.wide(), d: this.long() },
        };
    const name = unusedName(from.name ?? "Ma carte", await this.shelf.all());
    const id = newMapId();
    // (si l'appareil refuse, la carte dure le temps de la page : l'éditeur le dira)
    await this.shelf.put({
      ...{ id, name, plan: { ...from, name }, photo: "" },
      ...{ touched: Date.now(), before: null },
    });
    const queryParams = { id };
    void this.router.navigate(["/editeur"], { queryParams, replaceUrl: true });
  }

  protected back() {
    void this.router.navigate(["/cartes"]);
  }
}
