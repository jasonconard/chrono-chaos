import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  viewChild,
} from "@angular/core";
import type { Blip } from "../game/radar";
import type { GuardSign, WatchSigns } from "../game/watch-signs";
import { MOOD_COLORS } from "./mood-colors";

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
    for (const { kind, x, y, force, level } of blips) {
      const [px, py] = place(x, y);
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
        diamond(pen, px, py);
      } else {
        dot(pen, px, py, level);
      }
      pen.fill();
    }
    pen.globalAlpha = 1;
  }

  /** L'infiltration : les gardes et leur regard, le bruit qu'on fait, la suite du trajet */
  watch({ guards, ghosts, goal, ring }: WatchSigns): void {
    const pen = (this.pen ??= this.canvas().nativeElement.getContext("2d"));
    if (!pen) {
      return;
    }
    pen.clearRect(0, 0, SIZE, SIZE);
    pen.save();
    pen.beginPath();
    pen.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 3, 0, 2 * Math.PI);
    pen.clip();
    for (const guard of guards) {
      if (!guard.asleep && guard.level === 0) {
        this.cone(pen, guard);
      }
    }
    if (ring > 0) {
      pen.strokeStyle = "#e8f7ff";
      pen.lineWidth = 3;
      pen.setLineDash([9, 8]);
      pen.beginPath();
      pen.arc(SIZE / 2, SIZE / 2, spread(ring) * ring, 0, 2 * Math.PI);
      pen.stroke();
      pen.setLineDash([]);
    }
    pen.restore();
    for (const { x, y } of ghosts) {
      if (Math.hypot(x, y) < 1) {
        const [px, py] = place(x, y);
        pen.strokeStyle = "#35e0ff";
        pen.lineWidth = 4;
        pen.beginPath();
        pen.arc(px, py, DOT + 2, 0, 2 * Math.PI);
        pen.stroke();
      }
    }
    const [gx, gy] = place(goal.x, goal.y);
    pen.fillStyle = COLORS.goal;
    pen.beginPath();
    diamond(pen, gx, gy);
    pen.fill();
    for (const { x, y, level, mood, asleep, camera } of guards) {
      if (Math.hypot(x, y) < 1) {
        // (à un autre étage, ou endormi : il ne vous voit pas)
        pen.globalAlpha = level === 0 && !asleep ? 1 : 0.5;
        pen.fillStyle = asleep ? "#9fb4c4" : MOOD_COLORS[mood];
        pen.beginPath();
        if (camera) {
          square(pen, ...place(x, y));
        } else {
          dot(pen, ...place(x, y), level);
        }
        pen.fill();
      }
    }
    pen.globalAlpha = 1;
    this.empty = false;
  }

  /** Ce qu'il voit, arrêté par les murs */
  private cone(pen: CanvasRenderingContext2D, guard: GuardSign): void {
    const { x, y, edge, mood } = guard;
    pen.fillStyle = MOOD_COLORS[mood];
    pen.globalAlpha = mood === "calm" ? 0.3 : 0.45;
    pen.beginPath();
    pen.moveTo(...place(x, y));
    for (let i = 0; i < edge.length; i += 2) {
      pen.lineTo(...place(edge[i]!, edge[i + 1]!));
    }
    pen.fill();
    pen.globalAlpha = 1;
  }
}

const REACH = SIZE / 2 - DOT - 4;
/** Ce qui est tout près s'écarte : c'est là qu'on a besoin de voir */
const spread = (far: number) => REACH * Math.max(0.02, far) ** (NEAR - 1);

function place(x: number, y: number): [number, number] {
  const wide = spread(Math.hypot(x, y));
  return [SIZE / 2 + x * wide, SIZE / 2 - y * wide];
}

function diamond(pen: CanvasRenderingContext2D, x: number, y: number): void {
  pen.moveTo(x, y - DOT - 3);
  pen.lineTo(x + DOT + 3, y);
  pen.lineTo(x, y + DOT + 3);
  pen.lineTo(x - DOT - 3, y);
}

/** Une caméra */
function square(pen: CanvasRenderingContext2D, x: number, y: number): void {
  pen.rect(x - DOT + 2, y - DOT + 2, 2 * DOT - 4, 2 * DOT - 4);
}

/** Un rond ; une pointe vers le haut ou le bas : à un autre étage */
function dot(
  pen: CanvasRenderingContext2D,
  x: number,
  y: number,
  level: number,
): void {
  if (level === 0) {
    pen.arc(x, y, DOT - 2, 0, 2 * Math.PI);
  } else {
    pen.moveTo(x, y - level * DOT);
    pen.lineTo(x + DOT, y + level * (DOT - 3));
    pen.lineTo(x - DOT, y + level * (DOT - 3));
  }
}
