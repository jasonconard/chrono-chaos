import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  type Object3D,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Fighter } from "../sim/fighter";
import type { Guard } from "../sim/guard";
import type { World } from "../sim/world";
import { disposeTree } from "./dispose";

/** De l'os de la tête au bord du casque (m) */
const LIFT = 0.17;
/** Il saute, retombe, et rebondit un peu (m/s, m/s², part gardée) */
const FALL = { up: 2.6, away: 1.5, pull: 9, bounce: 0.35, spin: 9 } as const;
/** Posé sur le côté, le bord touche le sol à cette hauteur (m) */
const RESTS = 0.13;

interface Worn {
  readonly guard: Guard;
  readonly mesh: Mesh;
  readonly speed: Vector3;
  loose: boolean;
  seen: boolean;
}

/** Les casques des gardes : sur leur tête, puis par terre */
export class HelmetsView {
  readonly root = new Group();
  private readonly all: readonly Worn[];
  private readonly turn = new Quaternion();
  private readonly up = new Vector3();

  constructor(
    private readonly world: World,
    private readonly skullOf: (who: Fighter) => Object3D | null,
  ) {
    const { guards, plan } = world.watch!;
    const shape = helmet();
    const matter = new MeshLambertMaterial({ vertexColors: true });
    this.all = (plan.helmets ?? []).flatMap((at) => {
      const guard = guards[at];
      if (!guard) {
        return [];
      }
      const mesh = new Mesh(shape, matter);
      mesh.castShadow = true;
      mesh.visible = false;
      this.root.add(mesh);
      return [{ guard, mesh, speed: new Vector3(), loose: false, seen: false }];
    });
  }

  update(dt: number): void {
    for (const one of this.all) {
      if (one.guard.helmet) {
        this.wear(one);
      } else {
        this.drop(one, dt);
      }
    }
  }

  private wear(one: Worn): void {
    const { mesh, guard } = one;
    const skull = this.skullOf(guard.fighter);
    one.loose = false;
    one.seen = mesh.visible = skull !== null;
    if (skull) {
      skull.getWorldPosition(mesh.position);
      skull.getWorldQuaternion(this.turn);
      mesh.quaternion.copy(this.turn);
      mesh.position.add(this.up.set(0, LIFT, 0).applyQuaternion(this.turn));
    }
  }

  private drop(one: Worn, dt: number): void {
    const { mesh, speed, guard, seen } = one;
    const { body } = guard.fighter;
    const { x, z } = this.world.me.body;
    if (!one.loose) {
      // (il part du côté opposé au tireur)
      one.loose = true;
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

const tinted = (shape: BufferGeometry, color: string): BufferGeometry => {
  const { r, g, b } = new Color(color);
  const plain = shape.index ? shape.toNonIndexed() : shape;
  const { count } = plain.getAttribute("position");
  const colors = Array.from({ length: count }, () => [r, g, b]).flat();
  plain.setAttribute("color", new Float32BufferAttribute(colors, 3));
  plain.deleteAttribute("uv");
  return plain;
};

/** Un casque d'intervention, la visière relevée ; il regarde vers les z positifs */
function helmet(): BufferGeometry {
  const [navy, trim, glass] = ["#22304a", "#141c2b", "#7fb2c9"];
  const box = (
    [w, h, d]: readonly [number, number, number],
    [x, y, z]: readonly [number, number, number],
    color: string,
    tilt = 0,
  ) => tinted(new BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z), color);
  const dome = new SphereGeometry(0.205, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  return mergeGeometries([
    tinted(dome, navy),
    tinted(new CylinderGeometry(0.21, 0.212, 0.05, 14), trim),
    // La bande claire, la nuque, les oreilles, et la visière relevée
    box([0.06, 0.012, 0.3], [0, 0.199, 0], "#e8e4d4"),
    box([0.3, 0.13, 0.03], [0, -0.07, -0.185], navy, 0.15),
    box([0.03, 0.12, 0.13], [0.2, -0.06, -0.02], navy),
    box([0.03, 0.12, 0.13], [-0.2, -0.06, -0.02], navy),
    box([0.31, 0.12, 0.015], [0, 0.12, 0.2], glass, -0.55),
    box([0.33, 0.02, 0.03], [0, 0.07, 0.225], trim, -0.55),
  ]);
}
