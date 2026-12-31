import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  viewChild,
} from "@angular/core";
import type { WatchSigns } from "../game/watch-signs";
import { MOOD_COLORS } from "./mood-colors";

/** Côté de l'image (px), deux fois plus fine que l'écran */
const SIZE = 360;
/** Rayon de l'arc, son épaisseur, et la moitié de son ouverture (rad) */
const ARC = { radius: 128, wide: 13, half: 0.42 } as const;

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
  draw({ guards }: WatchSigns): void {
    const some = guards.some((g) => !g.asleep && g.gauge > 0.02);
    if (!some && this.empty) {
      return;
    }
    this.empty = !some;
    const pen = (this.pen ??= this.canvas().nativeElement.getContext("2d"));
    if (!pen) {
      return;
    }
    pen.clearRect(0, 0, SIZE, SIZE);
    pen.lineCap = "round";
    for (const { asleep, gauge, angle, mood, sees } of guards) {
      if (asleep || gauge <= 0.02) {
        continue;
      }
      // (le haut de l'image est droit devant)
      const at = angle - Math.PI / 2;
      const arc = (half: number, color: string, wide: number) => {
        pen.strokeStyle = color;
        pen.lineWidth = wide;
        pen.beginPath();
        pen.arc(SIZE / 2, SIZE / 2, ARC.radius, at - half, at + half);
        pen.stroke();
      };
      // (il ne vous voit plus : l'arc pâlit pendant qu'elle redescend)
      pen.globalAlpha = sees || mood === "alert" ? 1 : 0.55;
      arc(ARC.half, "#04101ca6", ARC.wide + 6);
      arc(ARC.half * gauge, MOOD_COLORS[mood], ARC.wide);
    }
    pen.globalAlpha = 1;
  }
}
