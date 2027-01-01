import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  viewChild,
} from "@angular/core";
import type { Blip } from "../game/radar";
import type { WatchSigns } from "../game/watch-signs";
import { SIZE, paintBlips, paintWatch } from "./radar-paint";

/** Le cadran, en haut à gauche : on y est au centre, et devant est en haut */
@Component({
  selector: "app-radar",
  template: `<canvas
    #canvas
    [attr.width]="SIZE"
    [attr.height]="SIZE"
  ></canvas>`,
  styleUrl: "./radar.component.scss",
  host: { role: "img", "aria-label": "Radar" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadarComponent {
  protected readonly SIZE = SIZE;
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private pen: CanvasRenderingContext2D | null = null;
  private empty = true;

  /** Dessiné tout de suite : change trop souvent pour un signal */
  draw(blips: readonly Blip[]): void {
    if (blips.length === 0 && this.empty) {
      return;
    }
    this.empty = blips.length === 0;
    const pen = (this.pen ??= this.canvas().nativeElement.getContext("2d"));
    if (!pen) {
      return;
    }
    paintBlips(pen, blips);
  }

  /** L'infiltration : les gardes et leur regard, le bruit qu'on fait, la suite du trajet */
  watch(signs: WatchSigns): void {
    const pen = (this.pen ??= this.canvas().nativeElement.getContext("2d"));
    if (!pen) {
      return;
    }
    paintWatch(pen, signs);
    this.empty = false;
  }
}
