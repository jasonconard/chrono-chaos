import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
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
const SIZES = [20, 40, 60, 80] as const;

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
              <span class="photo"><app-icon name="land" /></span>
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
            <span id="size">Taille</span>
            <div class="options" role="group" aria-labelledby="size">
              @for (one of sizes; track one) {
                <button
                  class="slant"
                  type="button"
                  [attr.aria-pressed]="size() === one"
                  (click)="size.set(one)"
                >
                  {{ one }} m
                </button>
              }
            </div>
          }
        </footer>
      </div>
    </main>
  `,
  styleUrl: "./page.scss",
  styles: `
    footer {
      display: flex;
      align-items: center;
      gap: 22px;
      min-height: 50px;
      font-weight: 600;
    }
    .options {
      flex: 1;

      button {
        min-height: 50px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewMapComponent {
  protected readonly models = MODELS;
  protected readonly samples = SAMPLES;
  protected readonly sizes = SIZES;
  protected readonly model = signal<SampleId | null>(null);
  protected readonly size = signal<number>(40);
  private readonly shelf = inject(SHELF);
  private readonly router = inject(Router);

  protected async create() {
    const [model, size] = [this.model(), this.size()];
    const from: Omit<Blueprint, "name"> & { name?: string } = model
      ? SAMPLES[model]
      : {
          ...{ version: 1, halls: [], spawns: [], arms: [] },
          ground: { x: 0, z: 0, w: size, d: size },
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
