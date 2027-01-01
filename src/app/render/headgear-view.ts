import { Group, Mesh, type Object3D, Vector3 } from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { CastId } from "../sim/cast";
import type { Fighter } from "../sim/fighter";
import type { Guard } from "../sim/guard";
import type { World } from "../sim/world";
import { disposeTree } from "./dispose";

/** Il saute, retombe, et rebondit un peu (m/s, m/s², part gardée) */
const FALL = { up: 2.6, away: 1.5, pull: 9, bounce: 0.35, spin: 9 } as const;
/** Posé sur le côté, son milieu est à cette hauteur (m) */
const RESTS = 0.13;

/** Les nœuds de coiffes.glb (design/roster/coiffes.py) */
export type Headgear = "casquette" | "casque" | "casque-chef";

/** Ce qu'il porte : un casque pour ceux qui en ont un, la casquette pour les autres */
export const gearOf = (cast: CastId, helmeted: boolean): Headgear =>
  !helmeted ? "casquette" : cast === "ronfle" ? "casque-chef" : "casque";

interface Worn {
  readonly guard: Guard;
  readonly helmeted: boolean;
  readonly mesh: Mesh;
  /** Le milieu de la coiffe, dans le repère de l'os de la tête */
  readonly seat: Vector3;
  readonly speed: Vector3;
  loose: boolean;
  seen: boolean;
}

/** Les casquettes et les casques des gardes : sur leur tête ; touché, un casque finit par terre */
export class HeadgearView {
  readonly root = new Group();
  private readonly all: readonly Worn[];

  constructor(
    private readonly world: World,
    private readonly skullOf: (who: Fighter) => Object3D | null,
    models: Object3D,
  ) {
    const { guards, plan } = world.watch!;
    this.all = guards.flatMap((guard, at) => {
      const helmeted = plan.helmets?.includes(at) ?? false;
      const name = gearOf(guard.fighter.cast, helmeted);
      const model = models.getObjectByName(name);
      if (!(model instanceof Mesh)) {
        return [];
      }
      const mesh = new Mesh(model.geometry, model.material);
      mesh.name = name;
      mesh.visible = false;
      this.root.add(mesh);
      return [
        {
          ...{ guard, helmeted, mesh, seat: model.position.clone() },
          ...{ speed: new Vector3(), loose: false, seen: false },
        },
      ];
    });
  }

  static async load(
    world: World,
    skullOf: (who: Fighter) => Object3D | null,
  ): Promise<HeadgearView> {
    const url = "assets/props/coiffes.glb";
    const { scene } = await new GLTFLoader().loadAsync(url);
    return new HeadgearView(world, skullOf, scene);
  }

  update(dt: number): void {
    for (const one of this.all) {
      if (one.guard.helmet || !one.helmeted) {
        this.wear(one);
      } else {
        this.drop(one, dt);
      }
    }
  }

  private wear(one: Worn): void {
    const { mesh, guard, seat } = one;
    const skull = this.skullOf(guard.fighter);
    one.loose = mesh.castShadow = false;
    one.seen = mesh.visible = skull !== null;
    if (skull) {
      skull.updateWorldMatrix(true, false);
      skull.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
      mesh.position.copy(seat).applyMatrix4(skull.matrixWorld);
    }
  }

  private drop(one: Worn, dt: number): void {
    const { mesh, speed, guard, seen } = one;
    const { body } = guard.fighter;
    const { x, z } = this.world.me.body;
    if (!one.loose) {
      // (il part du côté opposé au tireur ; par terre, il a son ombre à lui)
      one.loose = mesh.castShadow = true;
      const [dx, dz] = [mesh.position.x - x, mesh.position.z - z];
      const far = Math.hypot(dx, dz) || 1;
      speed.set((dx / far) * FALL.away, FALL.up, (dz / far) * FALL.away);
    }
    mesh.visible = seen;
    if (speed.lengthSq() === 0) {
      return;
    }
    speed.y -= FALL.pull * dt;
    mesh.position.addScaledVector(speed, dt);
    mesh.rotateX(-FALL.spin * dt);
    const floor = body.y + RESTS;
    if (mesh.position.y <= floor && speed.y < 0) {
      mesh.position.y = floor;
      speed.y *= -FALL.bounce;
      speed.x *= 0.5;
      speed.z *= 0.5;
      if (speed.y < 0.5) {
        speed.set(0, 0, 0);
        mesh.rotation.set(1.9, mesh.rotation.y, 0.2);
      }
    }
  }

  dispose(): void {
    disposeTree(this.root);
  }
}
