import { BODY, moveBody } from "../sim/collide";
import type { Player } from "../sim/player";
import { type Ray, castRay } from "../sim/ray";
import type { Block } from "../sim/room";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Plus loin que cela en une image, la tête n'a pas marché : le casque s'est recentré (m) */
const LEAP = 0.5;
/** Ce que le corps rattrape au plus en une image : moins que l'épaisseur d'un mur (m) */
const STRIDE = 0.3;
/** La tête sous cette hauteur, il s'est accroupi pour de vrai (m) */
const LOW = 1.15;
/** Si près d'un mur, on en verrait l'intérieur (m) */
const NOSE = 0.12;
/** Entre ces hauteurs au-dessus des pieds, le regard part du corps (m) */
const NECK = [0.3, 1.5] as const;

/** Où regarde une tête ainsi tournée ; à la verticale, c'est son sommet qui dit le cap */
export function headingOf(q: {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}): { yaw: number; pitch: number } {
  const { x, y, z, w } = q;
  // Devant (0, 0, -1), puis le dessus (0, 1, 0), une fois tournés
  let fx = -2 * (x * z + w * y);
  const fy = -2 * (y * z - w * x);
  let fz = -(1 - 2 * (x * x + y * y));
  if (Math.abs(fy) > 0.95) {
    const side = -Math.sign(fy);
    fx = side * 2 * (x * y - w * z);
    fz = side * 2 * (y * z + w * x);
  }
  const pitch = Math.asin(Math.max(-1, Math.min(1, fy)));
  return { yaw: Math.atan2(-fx, -fz), pitch };
}

/**
 * Où poser la pièce du joueur dans la carte. Le casque dit où est sa tête dans sa pièce, le jeu
 * où est son corps : le support porte la pièce, pour que l'une tombe sur l'autre.
 */
export class Footing {
  /** De combien la pièce est tournée (rad) : les crans du stick s'y ajoutent */
  yaw = 0;
  /** Assis, de combien remonter les yeux (m) */
  private lift = 0;
  private readonly head = { x: 0, y: BODY.eye, z: 0 };
  private known = false;
  /** De combien la tête a dépassé le corps, resté derrière un mur (m) */
  private readonly ahead = { x: 0, z: 0 };
  private readonly out = { x: 0, y: 0, z: 0 };

  constructor(private seated: boolean) {}

  /** Assis ou debout : ses yeux sont remesurés */
  sit(seated: boolean): void {
    this.seated = seated;
    this.recenter();
  }

  /** Accroupi ou penché pour de vrai */
  get low(): boolean {
    return this.known && this.head.y + this.lift < LOW;
  }

  get away(): number {
    return Math.hypot(this.ahead.x, this.ahead.z);
  }

  /** La tête, dans la pièce : ce qu'elle a parcouru reste à marcher */
  track({ x, y, z }: Point): void {
    const { head, ahead } = this;
    if (!this.known) {
      this.known = true;
      this.lift = this.seated ? BODY.eye - y : 0;
    } else if (Math.hypot(x - head.x, z - head.z) < LEAP) {
      const [dx, dz] = this.turned(x - head.x, z - head.z);
      ahead.x += dx;
      ahead.z += dz;
    }
    Object.assign(head, { x, y, z });
  }

  /** Le casque a changé d'origine : la prochaine place de la tête n'est pas un pas */
  recenter(): void {
    this.known = false;
  }

  /** On revient, ou l'on arrive ailleurs : la tête est sur le corps */
  gather(): void {
    this.ahead.x = this.ahead.z = 0;
  }

  /** Le corps suit la tête autant que les murs le permettent */
  walk(body: Player, blocks: readonly Block[]): void {
    const { ahead, away } = this;
    if (away < 1e-4 || !body.grounded || body.stance.mode === "vault") {
      return;
    }
    const k = Math.min(1, STRIDE / away);
    const { x, y, z, height } = body;
    // (un pas d'une seconde : sa vitesse est la distance)
    const step = {
      ...{ x, y, z, grounded: true, height: height ?? BODY.height },
      ...{ vx: ahead.x * k, vy: 0, vz: ahead.z * k },
    };
    const climbed = moveBody(step, blocks, 1);
    if (!step.grounded) {
      // (au bord du vide, le corps attend : on ne tombe pas de sa chaise)
      return;
    }
    ahead.x -= step.x - x;
    ahead.z -= step.z - z;
    Object.assign(body, { x: step.x, y: step.y, z: step.z });
    // (la vue rejoint la marche en douceur, comme au stick)
    body.eyeLag += climbed;
  }

  /**
   * Où poser le support, pour ces yeux du jeu. `sunk` : ce que sa vraie tête a déjà fait de
   * la posture, à ne pas baisser deux fois (m). L'objet rendu est réutilisé.
   */
  place(eye: Point, sunk = 0): Point {
    const { head, ahead, out } = this;
    const [hx, hz] = this.turned(head.x, head.z);
    out.x = eye.x + ahead.x - hx;
    out.y = eye.y + sunk - BODY.eye + this.lift;
    out.z = eye.z + ahead.z - hz;
    return out;
  }

  private turned(x: number, z: number): readonly [number, number] {
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    return [x * c + z * s, z * c - x * s];
  }
}

const ray: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

/** Entre ce corps et cette tête, il y a un mur : elle est dedans, ou derrière */
export function blinded(
  feet: Point,
  head: Point,
  blocks: readonly Block[],
): boolean {
  const y = Math.max(feet.y + NECK[0], Math.min(feet.y + NECK[1], head.y));
  const [dx, dy, dz] = [head.x - feet.x, head.y - y, head.z - feet.z];
  const far = Math.hypot(dx, dy, dz);
  if (far < 0.02) {
    return false;
  }
  Object.assign(ray, { x: feet.x, y, z: feet.z });
  Object.assign(ray, { dx: dx / far, dy: dy / far, dz: dz / far });
  return castRay(ray, blocks, [], far + NOSE) !== null;
}
