import type { Ray } from "./ray";
import type { Fighter } from "./fighter";
import type { World, WorldEvent } from "./world";

/** Ce qui se casse : décide de la forme, du bruit et des débris */
export type PropKind =
  | ("screen" | "neon" | "plant" | "bottle")
  | ("lamp" | "vase" | "frame" | "bauble")
  | ("jug" | "melon" | "mug" | "carafe");

/** Un petit objet : son centre, sa taille le long de x, y et z (m), et son sens */
export interface PropSpot {
  readonly kind: PropKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly size: readonly [x: number, y: number, z: number];
  /** Vers où il regarde (rad) ; 0 : vers -z */
  readonly turn?: number;
}

/**
 * Un objet ne change rien à la partie : il n'arrête ni balle ni corps. Chaque appareil
 * casse les siens, comme les vitres ; ils ne reviennent qu'à la partie suivante.
 */
export interface Prop extends PropSpot {
  broken: boolean;
}

type Emit = (event: WorldEvent) => void;

export const createProps = (spots: readonly PropSpot[] = []): Prop[] =>
  spots.map((spot) => ({ ...spot, broken: false }));

export const mendProps = (props: readonly Prop[]): void =>
  props.forEach((prop) => (prop.broken = false));

/** Distance où le rayon entre dans la boîte de l'objet ; infinie s'il la manque */
function enters(ray: Ray, { x, y, z, size }: PropSpot): number {
  let near = 0;
  let far = Infinity;
  for (const [from, along, middle, wide] of [
    [ray.x, ray.dx, x, size[0]],
    [ray.y, ray.dy, y, size[1]],
    [ray.z, ray.dz, z, size[2]],
  ] as const) {
    const a = (middle - wide / 2 - from) / (along || 1e-9);
    const b = (middle + wide / 2 - from) / (along || 1e-9);
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far ? near : Infinity;
}

/** Un tir est passé par là, avant de s'arrêter à `far` mètres */
export function shootProps(
  { props }: World,
  by: Fighter,
  ray: Ray,
  far: number,
  emit: Emit,
): void {
  props.forEach((prop, at) => {
    // (posé contre un mur ou sur une table : la balle s'arrête juste derrière)
    if (!prop.broken && enters(ray, prop) <= far + 0.1) {
      prop.broken = true;
      emit({ type: "smash", at, dx: ray.dx, dz: ray.dz, by });
    }
  });
}

/** Une explosion casse ce qui l'entoure */
export function blastProps(
  { props }: World,
  by: Fighter,
  { x, y, z }: { x: number; y: number; z: number },
  reach: number,
  emit: Emit,
): void {
  props.forEach((prop, at) => {
    const [dx, dy, dz] = [prop.x - x, prop.y - y, prop.z - z];
    const far = Math.hypot(dx, dy, dz);
    if (!prop.broken && far <= reach) {
      prop.broken = true;
      const wide = far || 1;
      emit({ type: "smash", at, dx: dx / wide, dz: dz / wide, by });
    }
  });
}
