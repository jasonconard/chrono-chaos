import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  viewChild,
} from "@angular/core";
import type { Blip } from "../game/radar";

const COLORS: Readonly<Record<Blip["kind"], string>> = {
  ...{ foe: "#ff5a48", ally: "#35e0ff", goal: "#ffd42a" },
};
/** Côté de l'image, plus fine que le cadran (px) */
const SIZE = 240;
const DOT = 11;
/** 1 : les distances sont justes ; en dessous, le centre s'étale */
const NEAR = 0.65;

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
    pen.clearRect(0, 0, SIZE, SIZE);
    const reach = SIZE / 2 - DOT - 4;
    for (const { kind, x, y, force, level } of blips) {
      // (ce qui est tout près s'écarte : c'est là qu'on a besoin de voir)
      const wide = reach * Math.max(0.02, Math.hypot(x, y)) ** (NEAR - 1);
      const [px, py] = [SIZE / 2 + x * wide, SIZE / 2 - y * wide];
      pen.globalAlpha = force;
      pen.fillStyle = pen.strokeStyle = COLORS[kind];
      if (kind === "foe") {
        // (l'onde du bruit s'élargit pendant que le point s'efface)
        pen.lineWidth = 3;
        pen.beginPath();
        pen.arc(px, py, DOT + (1 - force) * 16, 0, 2 * Math.PI);
        pen.stroke();
      }
      pen.beginPath();
      if (kind === "goal") {
        pen.moveTo(px, py - DOT - 3);
        pen.lineTo(px + DOT + 3, py);
        pen.lineTo(px, py + DOT + 3);
        pen.lineTo(px - DOT - 3, py);
      } else if (level === 0) {
        pen.arc(px, py, DOT - 2, 0, 2 * Math.PI);
      } else {
        // (une pointe vers le haut ou le bas : à un autre étage)
        pen.moveTo(px, py - level * DOT);
        pen.lineTo(px + DOT, py + level * (DOT - 3));
        pen.lineTo(px - DOT, py + level * (DOT - 3));
      }
      pen.fill();
    }
    pen.globalAlpha = 1;
  }
}
