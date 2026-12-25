import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { CELLS, SHEET } from "../../craft/cells";
import type { Paint } from "../../craft/dresses";
import { KIT } from "../../render/kit-files";

/** Agrandissement de la planche : une matière couvre tout l'échantillon */
const ZOOM = 2;

/** Des matières du kit, l'une au-dessus de l'autre, teintées comme dans le jeu */
@Component({
  selector: "app-swatch",
  template: `
    @for (band of bands(); track $index) {
      <i
        [style.background-image]="sheet"
        [style.background-color]="band.tint"
        [style.background-position]="band.from"
      ></i>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    i {
      flex: 1;
      background-size: ${SHEET * ZOOM}px;
      background-blend-mode: multiply;
      image-rendering: pixelated;
    }
  `,
  host: { "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwatchComponent {
  readonly paints = input.required<readonly Paint[]>();
  protected readonly sheet = `url(${KIT}.webp)`;
  protected readonly bands = computed(() =>
    this.paints().map(([cell, tint]) => {
      const [x, y] = CELLS[cell] ?? [0, 0];
      return { tint, from: `${-x * ZOOM}px ${-y * ZOOM}px` };
    }),
  );
}
