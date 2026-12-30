import { Group, type Mesh, Vector3 } from "three/webgpu";
import type { Rng } from "../sim/rng";

/** Les lots de la pince : aussi ce que tire le lance-peluches */
export const PRIZES = ["P_pieuvre", "P_onigiri", "P_radis", "P_lapin"] as const;

/** Lots en l'air à la fois, et ce que crache une machine */
const COUNT = 12;
const BURST = 4;
const GRAVITY = 9.5;
/** Ils restent par terre un moment, puis se dégonflent (s) */
const STAY = 5;
const SHRINK = 0.5;
/** Du centre d'une peluche au sol (m) */
const BELLY = 0.13;
/** Plus grosses que nature : on les voit rouler de loin */
const BIG = 1.5;

interface Prize {
  readonly mesh: Mesh;
  /** L'échelle du modèle : un fichier compressé n'est pas à 1 */
  readonly size: number;
  readonly speed: Vector3;
  readonly spin: Vector3;
  floor: number;
  left: number;
}

/** Les peluches qui sautent d'une machine touchée. Rien que du décor. */
export class PrizesView {
  readonly root = new Group();
  private readonly prizes: Prize[] = [];
  private next = 0;

  constructor(
    private readonly make: (name: string) => Mesh,
    private readonly rng: Rng,
    private readonly names: readonly string[] = PRIZES,
  ) {}

  /** `nx`, `nz` : vers où regarde la vitre ; `floor` : le sol devant elle */
  burst(
    at: { readonly x: number; readonly y: number; readonly z: number },
    nx: number,
    nz: number,
    floor: number,
  ): void {
    const { rng } = this;
    for (let i = 0; i < BURST; i++) {
      const { mesh, speed, spin } = this.take(floor);
      mesh.position.set(at.x, Math.max(at.y, floor + 0.7), at.z);
      const side = (rng() - 0.5) * 2.4;
      const out = 1.2 + rng() * 1.8;
      speed.set(nx * out - nz * side, 2 + rng() * 1.8, nz * out + nx * side);
      spin.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(16);
    }
  }

  /** La plus ancienne ressert ; un modèle n'est créé qu'au premier besoin */
  private take(floor: number): Prize {
    const i = this.next;
    this.next = (i + 1) % COUNT;
    const prize = (this.prizes[i] ??= this.fresh(i));
    this.root.add(prize.mesh);
    prize.floor = floor;
    prize.left = STAY - (i % BURST) * 0.3;
    return prize;
  }

  private fresh(i: number): Prize {
    const mesh = this.make(this.names[i % this.names.length]!);
    return {
      ...{ mesh, size: mesh.scale.x, floor: 0, left: 0 },
      ...{ speed: new Vector3(), spin: new Vector3() },
    };
  }

  clear(): void {
    for (const prize of this.prizes) {
      prize.left = 0;
      prize.mesh.visible = false;
    }
  }

  update(dt: number): void {
    for (const prize of this.prizes) {
      const { mesh, speed, spin, floor } = prize;
      prize.left -= dt;
      mesh.visible = prize.left > 0;
      if (!mesh.visible) {
        continue;
      }
      speed.y -= GRAVITY * dt;
      mesh.position.addScaledVector(speed, dt);
      mesh.rotation.x += spin.x * dt;
      mesh.rotation.y += spin.y * dt;
      mesh.rotation.z += spin.z * dt;
      if (mesh.position.y < floor + BELLY && speed.y < 0) {
        mesh.position.y = floor + BELLY;
        const alive = speed.y < -1;
        speed.set(speed.x * 0.55, alive ? speed.y * -0.45 : 0, speed.z * 0.55);
        spin.multiplyScalar(alive ? 0.6 : 0);
      }
      mesh.scale.setScalar(prize.size * BIG * Math.min(1, prize.left / SHRINK));
    }
  }
}
