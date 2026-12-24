import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Material,
  Matrix4,
  MeshLambertMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from "three/webgpu";
import { castRay } from "../sim/ray";
import type { Block } from "../sim/room";
import type { Blood } from "./blood";

/** Taches gardées : au-delà, la plus ancienne est reprise */
export const SPLATS = 72;
const DROPS = 96;
const GRAVITY = 9;
/** Projections cherchées à chaque coup, jusqu'à cette distance (m) */
const RAYS = 5;
const REACH = 3.5;
/** Vitesse des projections (m/s) : la tache attend qu'elles arrivent */
const FLIGHT = 7;

const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const FORWARD = new Vector3(0, 0, 1);

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
}

/** Une tache : elle attend, s'étale, puis reste */
export interface Mark extends Spot {
  size: number;
  /** Négatif : pas encore arrivée (s) */
  age: number;
  /** Temps pour s'étaler (s) */
  spread: number;
  turn: number;
  live: boolean;
}

interface Drop {
  readonly at: Vector3;
  readonly speed: Vector3;
  life: number;
  size: number;
}

const spread = (width: number) => (Math.random() - 0.5) * width;

/** Le mode gore : des gouttes qui giclent, et des taches au sol et aux murs */
export class Gore {
  readonly root = new Group();
  private readonly splats = pool(splash(), SPLATS, true);
  private readonly drops = pool(new IcosahedronGeometry(1, 0), DROPS, false);
  private readonly all: Mark[] = Array.from({ length: SPLATS }, () => ({
    ...{ x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0 },
    ...{ size: 0, age: 0, spread: 1, turn: 0, live: false },
  }));
  private readonly bits: Drop[] = Array.from({ length: DROPS }, () => ({
    ...{ at: new Vector3(), speed: new Vector3(), life: 0, size: 0 },
  }));
  private nextMark = 0;
  private nextDrop = 0;
  private readonly dummy = new Object3D();
  private readonly color = new Color();
  private readonly normal = new Vector3();
  private readonly turn = new Quaternion();

  constructor(private readonly blocks: readonly Block[]) {
    this.root.add(this.splats, this.drops);
  }

  get marks(): readonly Mark[] {
    return this.all.filter(({ live, age }) => live && age >= 0);
  }

  /** Gouttes et pièces en l'air */
  get flying(): number {
    return this.bits.filter(({ life }) => life > 0).length;
  }

  /** Un coup au but : ça gicle vers le tireur, et surtout derrière */
  spray({ x, y, z, nx, ny, nz }: Spot, blood: Blood, force = 1): void {
    for (let i = 0; i < 12 * force; i++) {
      const back = i % 3 === 0 ? 1.6 : -2.6;
      this.drip(
        ...([x, y, z] as const),
        nx * back + spread(2.6),
        ny * back + 0.6 + Math.random() * 2,
        nz * back + spread(2.6),
        0.014 + Math.random() * 0.026,
        blood.scraps?.[i % blood.scraps.length] ?? blood.drop,
      );
    }
    if (blood.scraps) {
      return;
    }
    for (let i = 0; i < RAYS; i++) {
      // (la première tombe presque à ses pieds)
      const out = i === 0 ? 0.15 : 0.4 + Math.random() * 0.9;
      const size = 0.1 + Math.random() * 0.13;
      this.throwAt(
        ...([x, y, z] as const),
        -nx * out + spread(0.7),
        -1 + (i % 2) * 0.55,
        -nz * out + spread(0.7),
        ...([size, blood] as const),
      );
    }
  }

  /** Un vaincu : une dernière gerbe, et une flaque qui s'étale sous lui */
  pool(x: number, y: number, z: number, blood: Blood): void {
    this.spray(
      { x, y, z, nx: 0, ny: -1, nz: 0 },
      blood,
      blood.scraps ? 2.5 : 1.5,
    );
    if (blood.scraps) {
      return;
    }
    const floor = castRay(
      { x, y: y + 0.3, z, dx: 0, dy: -1, dz: 0 },
      ...([this.blocks, [], 20] as const),
    );
    if (floor) {
      const at = { x, y: y + 0.3 - floor.t, z, nx: 0, ny: 1, nz: 0 };
      this.mark(at, 0.62 + Math.random() * 0.15, 0.35, 1.8, blood);
    }
  }

  /** La tête qui rebondit laisse une petite tache */
  dab({ x, y, z }: Vector3, blood: Blood): void {
    if (blood.scraps) {
      return;
    }
    const size = 0.07 + Math.random() * 0.06;
    this.throwAt(...([x, y, z, 0, -1, 0] as const), size, blood);
  }

  update(dt: number): void {
    const { dummy } = this;
    this.bits.forEach((bit, i) => {
      if (bit.life <= 0) {
        return;
      }
      bit.life -= dt;
      bit.speed.y -= GRAVITY * dt;
      bit.at.addScaledVector(bit.speed, dt);
      if (bit.life <= 0) {
        this.drops.setMatrixAt(i, HIDDEN);
      } else {
        // (étirée dans le sens de sa course)
        dummy.position.copy(bit.at);
        dummy.lookAt(this.normal.copy(bit.at).add(bit.speed));
        const long = 1 + Math.min(2.5, bit.speed.length() * 0.35);
        const size = bit.size * Math.min(1, bit.life * 8);
        dummy.scale.set(size, size, size * long);
        dummy.updateMatrix();
        this.drops.setMatrixAt(i, dummy.matrix);
      }
      this.drops.instanceMatrix.needsUpdate = true;
    });
    this.all.forEach((mark, i) => {
      const before = mark.age;
      if (!mark.live || before >= mark.spread) {
        return;
      }
      mark.age += dt;
      if (mark.age >= 0) {
        this.lay(mark, i);
      }
    });
  }

  clear(): void {
    this.all.forEach((mark, i) => {
      mark.live = false;
      this.splats.setMatrixAt(i, HIDDEN);
    });
    this.bits.forEach((bit, i) => {
      bit.life = 0;
      this.drops.setMatrixAt(i, HIDDEN);
    });
    this.splats.instanceMatrix.needsUpdate = true;
    this.drops.instanceMatrix.needsUpdate = true;
  }

  /** Pose une tache là où cette projection arrive */
  private throwAt(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    size: number,
    blood: Blood,
  ): void {
    const far = Math.hypot(dx, dy, dz);
    const ray = { x, y, z, dx: dx / far, dy: dy / far, dz: dz / far };
    const hit = castRay(ray, this.blocks, [], REACH);
    if (hit) {
      const { t, nx, ny, nz } = hit;
      const at = { x: x + ray.dx * t, y: y + ray.dy * t, z: z + ray.dz * t };
      this.mark({ ...at, nx, ny, nz }, size, t / FLIGHT, 0.12, blood);
    }
  }

  private mark(
    at: Spot,
    size: number,
    wait: number,
    time: number,
    blood: Blood,
  ): void {
    const i = this.nextMark;
    this.nextMark = (i + 1) % SPLATS;
    Object.assign(this.all[i]!, at, {
      ...{ size, age: -wait, spread: time, live: true },
      turn: Math.random() * Math.PI * 2,
    });
    this.splats.setMatrixAt(i, HIDDEN);
    this.splats.instanceMatrix.needsUpdate = true;
    this.splats.setColorAt(i, this.color.set(blood.pool));
    this.splats.instanceColor!.needsUpdate = true;
  }

  private lay(mark: Mark, i: number): void {
    const { dummy, normal, turn } = this;
    const { x, y, z, nx, ny, nz, size, age, spread: time } = mark;
    const k = Math.min(1, age / time);
    // (chacune un peu au-dessus de la précédente : elles ne scintillent pas)
    const lift = 0.004 + i * 0.00008;
    dummy.position.set(x + nx * lift, y + ny * lift, z + nz * lift);
    turn.setFromUnitVectors(FORWARD, normal.set(nx, ny, nz));
    dummy.quaternion.copy(turn);
    dummy.rotateZ(mark.turn);
    dummy.scale.setScalar(size * (1 - (1 - k) ** 3));
    dummy.updateMatrix();
    this.splats.setMatrixAt(i, dummy.matrix);
    this.splats.instanceMatrix.needsUpdate = true;
  }

  private drip(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    size: number,
    color: string,
  ): void {
    const i = this.nextDrop;
    this.nextDrop = (i + 1) % DROPS;
    const bit = this.bits[i]!;
    bit.at.set(x, y, z);
    bit.speed.set(vx, vy, vz);
    bit.life = 0.4 + Math.random() * 0.3;
    bit.size = size;
    this.drops.setColorAt(i, this.color.set(color));
    this.drops.instanceColor!.needsUpdate = true;
  }
}

function pool(
  geometry: BufferGeometry,
  count: number,
  flat: boolean,
): InstancedMesh {
  const material: Material = new MeshLambertMaterial(
    flat
      ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }
      : {},
  );
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;
  mesh.receiveShadow = flat;
  const white = new Color("#ffffff");
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, HIDDEN);
    mesh.setColorAt(i, white);
  }
  return mesh;
}

/** Une éclaboussure de rayon 1 : un bord irrégulier, et quelques gouttes autour */
function splash(): BufferGeometry {
  const points: number[] = [];
  const blob = (cx: number, cy: number, r: number, sides: number) => {
    const edge = (i: number) => {
      const a = ((i % sides) / sides) * Math.PI * 2;
      const wave = Math.sin(a * 3 + 1) * 0.12 + Math.sin(a * 7) * 0.13;
      const k = r * (sides > 8 ? 0.72 + wave : 1);
      return [cx + Math.cos(a) * k, cy + Math.sin(a) * k, 0];
    };
    for (let i = 0; i < sides; i++) {
      points.push(cx, cy, 0, ...edge(i), ...edge(i + 1));
    }
  };
  blob(0, 0, 1, 26);
  blob(0.98, 0.3, 0.1, 6);
  blob(-0.62, 0.86, 0.13, 6);
  blob(-0.9, -0.55, 0.08, 6);
  blob(0.4, -1.02, 0.11, 6);
  const geometry = new BufferGeometry();
  const at = new Float32Array(points);
  geometry.setAttribute("position", new BufferAttribute(at, 3));
  geometry.computeVertexNormals();
  return geometry;
}
