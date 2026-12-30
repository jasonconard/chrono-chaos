import type { Spot } from "./camera-arm";

/** Une image prise d'ailleurs que de ses yeux */
export interface Filmed {
  readonly eye: Readonly<Spot>;
  readonly aim: Readonly<Spot>;
  /** L'image penche (rad) */
  readonly roll?: number;
}

interface View extends Readonly<Spot> {
  readonly yaw: number;
  readonly pitch: number;
  readonly roll: number;
}

interface Lens {
  look(
    ...at: readonly [
      ...where: readonly [x: number, y: number, z: number],
      ...turned: readonly [yaw: number, pitch: number, roll: number],
    ]
  ): void;
  watch(eye: Readonly<Spot>, aim: Readonly<Spot>, roll?: number): void;
}

/**
 * Pose la caméra avant tout le reste de l'image : le décor ne dessine que ce qui se voit
 * d'elle. Restée sur le corps d'un éliminé, elle effaçait les murs autour du survivant suivi.
 */
export function aimCamera(
  lens: Lens,
  { x, y, z, yaw, pitch, roll }: View,
  followed: Filmed | null,
  dying: (Filmed & { readonly camera: "player" | "watch" }) | null,
): void {
  const shot = followed ?? (dying?.camera === "watch" ? dying : null);
  if (shot) {
    lens.watch(shot.eye, shot.aim, shot.roll);
  } else {
    lens.look(x, y, z, yaw, pitch, roll);
  }
}
