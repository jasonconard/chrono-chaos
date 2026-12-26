import {
  Group,
  InstancedBufferAttribute,
  MeshBasicNodeMaterial,
  PlaneGeometry,
} from "three/webgpu";
import { attribute, texture, uv, varying } from "three/tsl";
import { type Reactive, outOf, within } from "../../craft/reactions";
import { CRACK, crackTexture } from "./crack";
import { Pool } from "./pool";
import type { Hurt, Reaction } from "./reaction";

/** Devant l'image de l'écran, qui reste soudée au décor (m) */
const LIFT = 0.012;

/**
 * Les écrans cassés : une dalle noire, étoilée là où la balle est entrée, posée devant
 * l'image. Rien à ressouder dans la carte ; un seul dessin pour tous.
 */
export class DeadScreens implements Reaction {
  readonly root = new Group();
  private readonly pool: Pool;
  /** L'impact depuis le coin de la dalle, puis la taille de la dalle (m) */
  private readonly shots: InstancedBufferAttribute;
  private readonly broken = new Set<number>();

  constructor(private readonly all: readonly Reactive[]) {
    const count = Math.max(
      ...[1, all.filter(({ kind }) => kind === "screen").length],
    );
    this.shots = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    const geometry = new PlaneGeometry();
    geometry.setAttribute("shot", this.shots);
    const material = new MeshBasicNodeMaterial({
      ...{ polygonOffset: true, polygonOffsetFactor: -2 },
      polygonOffsetUnits: -2,
    });
    const shot = varying(attribute<"vec4">("shot", "vec4"));
    const from = uv().mul(shot.zw).sub(shot.xy).div(CRACK).add(0.5);
    const cracks = crackTexture();
    material.colorNode = texture(cracks, from);
    // (`disposeTree` ne voit pas une image rangée dans un nœud)
    material.addEventListener("dispose", () => cracks.dispose());
    this.pool = new Pool(geometry, material, count);
    this.root.add(this.pool.mesh);
  }

  start(at: number, hurt: Hurt): boolean {
    const one = this.all[at]!;
    if (this.broken.has(at) || this.broken.size === this.pool.mesh.count) {
      return false;
    }
    const slot = this.broken.size;
    this.broken.add(at);
    const { pose } = this.pool;
    const { turn, scale } = one;
    const [x0, y0, , x1, y1, z1] = one.boxes[0]!;
    const [x, y, z] = [(x0 + x1) / 2, (y0 + y1) / 2, z1 + LIFT / scale];
    const middle = outOf(one, [x, y, z]);
    const [wide, high] = [(x1 - x0) * scale, (y1 - y0) * scale];
    pose.position.set(middle.x, middle.y, middle.z);
    pose.rotation.set(0, (turn * Math.PI) / 180, 0);
    pose.scale.set(wide, high, 1);
    this.pool.put(slot);
    const [hx, hy] = within(one, hurt);
    this.shots.setXYZW(
      ...([slot, (hx - x0) * scale, (hy - y0) * scale, wide, high] as const),
    );
    this.shots.needsUpdate = true;
    return true;
  }

  update(): void {
    this.pool.show(this.broken.size > 0);
  }

  clear(): void {
    for (let i = 0; i < this.broken.size; i++) {
      this.pool.hide(i);
    }
    this.broken.clear();
  }
}
