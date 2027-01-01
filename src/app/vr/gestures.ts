import { type Weapon, handOf } from "../sim/weapon";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Au bout du poing, puis pour chaque mètre de lame : la vitesse d'un vrai coup (m/s) */
const BLOW = { fist: 1.7, blade: 2.1 } as const;
/** Sous cette part, le geste est fini : le suivant peut frapper */
const REST = 0.45;
/** Plus vite, ce n'est pas un bras : la manette vient de se recaler (m/s) */
const JUMP = 40;

const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Une vraie frappe : le bout de l'arme va vite, une seule fois par geste */
export class Swing {
  private last: Point | null = null;
  private speed = 0;
  private spent = false;

  reset(): void {
    this.last = null;
    this.speed = 0;
    this.spent = false;
  }

  /** `length` : de la main au bout de l'arme (m) ; vrai quand le coup part */
  step(dt: number, { x, y, z }: Point, length: number): boolean {
    const { last } = this;
    this.last = { x, y, z };
    if (!last || dt <= 0) {
      return false;
    }
    const now = gap(last, this.last) / dt;
    if (now > JUMP) {
      return false;
    }
    this.speed += (now - this.speed) * 0.5;
    const enough = BLOW.fist + BLOW.blade * length;
    if (this.spent) {
      this.spent = this.speed > enough * REST;
      return false;
    }
    this.spent = this.speed > enough;
    return this.spent;
  }
}

/** Entre les deux mains, corde au repos puis tendue à fond (m) */
const STRING = { bow: [0.14, 0.52], sling: [0.1, 0.36] } as const;

/** À quel point la corde est tendue (0 à 1), les mains à cette distance */
export function stretchOf(kind: keyof typeof STRING, apart: number): number {
  const [rest, full] = STRING[kind];
  return Math.min(1, Math.max(0, (apart - rest) / (full - rest)));
}

/** Celle des deux armes qui tire : sa gâchette, ou chacune son tour si l'on tient les deux */
export function turnOf(
  left: boolean,
  right: boolean,
  { def, ammo }: Pick<Weapon, "def" | "ammo">,
): "R" | "L" {
  return left && right
    ? // (la balle partie sera déjà décomptée)
      handOf({ def, ammo: ammo - 1 } as Weapon)
    : left
      ? "L"
      : "R";
}
