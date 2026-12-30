import {
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicNodeMaterial,
  type Object3D,
} from "three/webgpu";
import {
  atan,
  color,
  float,
  length,
  mix,
  positionLocal,
  sin,
  smoothstep,
  uniform,
} from "three/tsl";
import type { Fighter } from "../sim/fighter";
import { SINK, poolOf } from "../sim/grudge";
import { disposeTree } from "./dispose";

/** Au-dessus du sol, pour ne pas s'y mêler (m) */
const LIFT = 0.025;
/** Les mèches dépassent de la flaque (part du rayon) */
const REACH = 1.45;

/** Une flaque de cheveux noirs, qui s'étale en mèches et rougeoie au bord */
class Pool {
  readonly mesh: Mesh;
  private readonly grown = uniform(0);
  private readonly time = uniform(0);

  constructor() {
    const { grown, time } = this;
    const at = positionLocal.xz.div(SINK.size);
    const far = length(at);
    const turn = atan(at.y, at.x);
    // (elles s'enroulent un peu, et rampent)
    const twist = turn.add(far.mul(0.9)).add(sin(time.mul(1.7)).mul(0.05));
    const locks = sin(twist.mul(11))
      .mul(0.5)
      .add(sin(twist.mul(23).add(time.mul(2.1))).mul(0.3))
      .add(sin(twist.mul(5).sub(time)).mul(0.35));
    const edge = grown.mul(float(0.95).add(locks.mul(0.38)));
    const body = smoothstep(edge, edge.sub(0.07), far);
    const rim = smoothstep(edge.sub(0.24), edge, far);
    const shine = smoothstep(0.72, 1, sin(twist.mul(34).add(far.mul(7))));
    const hair = mix(color("#06040a"), color("#3b3450"), shine.mul(0.55));
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthWrite: false },
      ...{ polygonOffset: true, polygonOffsetFactor: -2 },
    });
    material.colorNode = mix(hair, color("#c3142b"), rim.mul(0.85));
    material.opacityNode = body.mul(0.97);
    const disc = new CircleGeometry(SINK.size * REACH, 40);
    this.mesh = new Mesh(disc.rotateX(-Math.PI / 2), material);
    this.mesh.renderOrder = 2;
  }

  show(who: Fighter, dt: number, warm: boolean): void {
    const pool = who.alive ? poolOf(who) : null;
    this.time.value += dt;
    // (surgie, sa flaque se rétracte sous elle)
    const goal = pool ? 0.25 + 0.75 * Math.min(1, pool.grown * 1.15) : 0;
    const now = this.grown.value;
    this.grown.value = pool ? goal : Math.max(0, now - dt * 3);
    this.mesh.visible = warm || this.grown.value > 0.02;
    if (pool) {
      this.mesh.position.set(pool.x, pool.y + LIFT, pool.z);
    }
  }
}

/** Les flaques d'où Dame Rancune va surgir : une par corps */
export class HairPools {
  readonly root: Object3D = new Group();
  private readonly pools: readonly (readonly [Fighter, Pool])[];
  /** (dessinées au départ, sans rien montrer : la première ne fait pas saccader) */
  private warm = 3;

  static of(fighters: readonly Fighter[]): HairPools | null {
    const all = fighters.filter(({ stunt }) => stunt?.perk === "sink");
    return all.length > 0 ? new HairPools(all) : null;
  }

  private constructor(all: readonly Fighter[]) {
    this.pools = all.map((who) => [who, new Pool()] as const);
    this.pools.forEach(([, { mesh }]) => {
      mesh.frustumCulled = false;
      this.root.add(mesh);
    });
  }

  update(dt: number): void {
    this.warm = Math.max(0, this.warm - 1);
    for (const [who, pool] of this.pools) {
      pool.show(who, dt, this.warm > 0);
      pool.mesh.frustumCulled = this.warm > 0 ? false : true;
    }
  }

  dispose(): void {
    disposeTree(this.root);
  }
}
