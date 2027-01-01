import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  viewChild,
} from "@angular/core";
import type { WatchSigns } from "../game/watch-signs";
import { SIZE, isWatched, paintWary } from "./wary-paint";

/** Autour du viseur : de quel côté on vous regarde, et à quel point on est sûr */
@Component({
  selector: "app-wary",
  template: `<canvas
    #canvas
    [attr.width]="SIZE"
    [attr.height]="SIZE"
  ></canvas>`,
  styles: `
    :host {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 180px;
      height: 180px;
      translate: -50% -50%;
      pointer-events: none;

      &.away {
        visibility: hidden;
      }
    }

    canvas {
      width: 100%;
      height: 100%;
    }
  `,
  host: { "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WaryComponent {
  protected readonly SIZE = SIZE;
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private pen: CanvasRenderingContext2D | null = null;
  private empty = true;

  /** Dessiné tout de suite : change trop souvent pour un signal */
  draw(signs: WatchSigns): void {
    const some = isWatched(signs);
    if (!some && this.empty) {
      return;
    }
    this.empty = !some;
    const pen = (this.pen ??= this.canvas().nativeElement.getContext("2d"));
    if (!pen) {
      return;
    }
    paintWary(pen, signs);
  }
}
