import type { WatchSigns } from "../game/watch-signs";
import { MOOD_COLORS } from "./mood-colors";

/** Côté de l'image (px), deux fois plus fine que l'écran */
export const SIZE = 360;
/** Rayon de l'arc, son épaisseur, et la moitié de son ouverture (rad) */
const ARC = { radius: 128, wide: 13, half: 0.42 } as const;

/** Quelqu'un se doute de quelque chose */
export const isWatched = ({ guards }: WatchSigns): boolean =>
  guards.some((g) => !g.asleep && g.gauge > 0.02);

/** Un arc par garde, de son côté, aussi long qu'il est sûr */
export function paintWary(
  pen: CanvasRenderingContext2D,
  { guards }: WatchSigns,
): void {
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
