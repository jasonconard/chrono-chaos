import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from "three/webgpu";
import {
  attribute,
  cameraPosition,
  step,
  time,
  uniform,
  varying,
  vec3,
} from "three/tsl";
import { createRng } from "../sim/rng";

/** x, y, z, lacet, rayon du cadran, longueur du balancier (0 : aucun), rang */
export type ClockSpot = readonly [
  ...[x: number, y: number, z: number, yaw: number],
  ...[r: number, pend: number, i: number],
];
/** x, y, z, lacet, rayon de la pupille */
export type EyeSpot = readonly [
  ...[x: number, y: number, z: number, yaw: number, r: number],
];
/** x, y, z, rayon de la cuve, hauteur du liquide, nombre de bulles */
export type BubbleSpot = readonly [
  ...[x: number, y: number, z: number, r: number, h: number, n: number],
];

const FRONT = new Vector3(0, 0, 1);
const UP = new Vector3(0, 1, 0);

/**
 * Les aiguilles et les balanciers de toutes les horloges : un seul maillage. Aucune
 * n'est d'accord avec sa voisine ; quand le courant saute, elles s'affolent à l'envers.
 */
export class Clocks {
  readonly mesh: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();
  private readonly tilt = new Quaternion();
  private readonly shift = new Vector3();
  private now = 0;
  /** L'heure de la maison (tours de la grande aiguille) */
  private hour = 0;

  constructor(private readonly spots: readonly ClockSpot[]) {
    // (le pivot en bas de l'aiguille)
    const hand = new BoxGeometry(1, 1, 1).translate(0, 0.42, 0);
    const paint = new MeshBasicMaterial({ color: "#ffffff" });
    this.mesh = new InstancedMesh(hand, paint, Math.max(1, spots.length * 3));
    this.mesh.frustumCulled = false;
    const [ink, brass] = [new Color("#140f10"), new Color("#8a6a2c")];
    spots.forEach((_, i) => {
      this.mesh.setColorAt(i * 3, ink);
      this.mesh.setColorAt(i * 3 + 1, ink);
      this.mesh.setColorAt(i * 3 + 2, brass);
    });
  }

  update(dt: number, dark: number): void {
    this.now += dt;
    this.hour += dt * (dark > 0.5 ? -0.9 : 1 / 60);
    const { mesh, now, hour, size } = this;
    this.spots.forEach((clock, n) => {
      const [, , , , r, pend, i] = clock;
      const at = hour * (1 + (i % 5) * 0.12) + i * 0.377;
      // (la trotteuse avance par à-coups : la grande aiguille fait pareil)
      const jump = Math.floor(at * 60) / 60;
      size.set(r * 0.07, r * 0.78, 0.012);
      this.put(n * 3, clock, -jump * Math.PI * 2, 0.004, 0);
      size.set(r * 0.1, r * 0.52, 0.012);
      this.put(n * 3 + 1, clock, (-at * Math.PI) / 6 - i, 0.012, 0);
      const swing = Math.sin(now * (pend > 0.6 ? 3.1 : 5.2) + i) * 0.24;
      size.set(pend > 0 ? 0.03 : 0, pend, 0.012);
      this.put(n * 3 + 2, clock, Math.PI + swing, -0.01, -r * 0.9);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  private put(
    k: number,
    [x, y, z, yaw]: ClockSpot,
    lean: number,
    out: number,
    down: number,
  ): void {
    const { matrix, spot, turn, tilt, shift } = this;
    turn.setFromAxisAngle(UP, yaw);
    shift.copy(FRONT).multiplyScalar(out).applyQuaternion(turn);
    spot.set(x, y + down, z).add(shift);
    turn.multiply(tilt.setFromAxisAngle(FRONT, lean));
    this.mesh.setMatrixAt(k, matrix.compose(spot, turn, this.size));
  }
}

/** Les pupilles des portraits : elles suivent celui qui passe */
export class Gazes {
  readonly mesh: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();

  constructor(private readonly spots: readonly EyeSpot[]) {
    const pupil = new CircleGeometry(1, 8);
    const ink = new MeshBasicMaterial({ color: "#0c0809" });
    this.mesh = new InstancedMesh(pupil, ink, Math.max(1, spots.length));
    this.mesh.frustumCulled = false;
  }

  update({ position: eye }: Object3D): void {
    const { matrix, spot, size, turn, mesh } = this;
    this.spots.forEach(([x, y, z, yaw, r], i) => {
      const [dx, dy, dz] = [eye.x - x, eye.y - y, eye.z - z];
      const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
      // (de côté, en hauteur et devant le tableau)
      const [side, front] = [dx * c - dz * s, dx * s + dz * c];
      const far = Math.hypot(side, dy, front) || 1;
      const [a, b] = [(side / far) * r * 0.75, (dy / far) * r * 0.55];
      spot.set(x + a * c + s * 0.004, y + b, z - a * s + c * 0.004);
      size.setScalar(front > 0 ? r * 0.62 : r * 0.5);
      mesh.setMatrixAt(
        i,
        matrix.compose(spot, turn.setFromAxisAngle(UP, yaw), size),
      );
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Ce qui monte dans les cuves et les alambics */
export class Bubbles {
  readonly mesh: InstancedMesh;
  private readonly each: readonly { from: BubbleSpot; k: number }[];
  private readonly matrix = new Matrix4();
  private now = 0;

  constructor(spots: readonly BubbleSpot[]) {
    this.each = spots.flatMap((from) =>
      Array.from({ length: from[5] }, (_, k) => ({ from, k })),
    );
    const ball = new IcosahedronGeometry(1, 0);
    const glow = new MeshBasicMaterial({ color: "#d8ffc0" });
    this.mesh = new InstancedMesh(ball, glow, Math.max(1, this.each.length));
    this.mesh.frustumCulled = false;
  }

  update(dt: number): void {
    this.now += dt;
    this.each.forEach(({ from: [x, y, z, r, h], k }, i) => {
      const age = (this.now * (0.28 + (k % 3) * 0.09) + k * 0.37 + i) % 1;
      const turn = k * 2.4 + this.now * 0.3;
      const size = Math.min(0.055, r * 0.16) * (0.5 + age * 0.7);
      this.matrix.makeScale(size, size, size);
      this.matrix.setPosition(
        x + Math.cos(turn) * r * 0.7,
        y + age * h,
        z + Math.sin(turn) * r * 0.7,
      );
      this.mesh.setMatrixAt(i, this.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** La pluie : des traits dans une boîte autour de l'œil (m), jamais sous un toit */
const DROPS = 520;
const [WIDE, HIGH] = [26, 13];
/** Ce qui est couvert : x0, x1, z0, z1 et la hauteur du toit */
const ROOFS = [
  [-26.4, 26.4, -22.4, 4.4, 9.5],
  [-28.5, -17, 9.4, 20.6, 4.2],
  [18.6, 26.6, 12.4, 23.6, 4.6],
] as const;

export class Rain {
  readonly mesh: Mesh;
  /** Un éclair la rend toute blanche */
  private readonly flash = uniform(0);

  constructor() {
    const rng = createRng(41);
    const [points, seeds]: [number[], number[]] = [[], []];
    for (let i = 0; i < DROPS; i++) {
      const seed = [rng() * WIDE, rng() * HIGH, rng() * WIDE, 0.8 + rng() / 2];
      const turn = rng() * Math.PI;
      const [a, b] = [Math.cos(turn) * 0.007, Math.sin(turn) * 0.007];
      const long = 0.35 + rng() * 0.3;
      for (const [s, up] of [
        ...([
          [-1, 0],
          [1, 0],
          [0, 1],
        ] as const),
      ]) {
        points.push(s * a + up * 0.05, up * long, s * b + up * 0.02);
        seeds.push(...seed);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
    geometry.setAttribute("seed", new Float32BufferAttribute(seeds, 4));
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthWrite: false, side: 2, fog: false },
    });
    const seed = attribute<"vec4">("seed", "vec4");
    const size = vec3(WIDE, HIGH, WIDE);
    const fall = vec3(-0.9, -15, -0.4).mul(time.mul(seed.w));
    const corner = cameraPosition.sub(size.mul(0.5));
    // (chaque goutte tourne en rond dans la boîte, qui suit l'œil)
    const at = seed.xyz.add(fall).sub(corner).mod(size).add(corner).toVar();
    let dry = step(at.y, 0);
    for (const [x0, x1, z0, z1, top] of ROOFS) {
      dry = dry.max(
        step(x0, at.x)
          .mul(step(at.x, x1))
          .mul(step(z0, at.z))
          .mul(step(at.z, z1))
          .mul(step(at.y, top)),
      );
    }
    const near = at
      .sub(cameraPosition)
      .length()
      .div(WIDE / 2);
    const local = attribute<"vec3">("position", "vec3");
    material.positionNode = at.add(local.mul(dry.oneMinus()));
    material.colorNode = vec3(0.62, 0.72, 0.9).mul(
      this.flash.mul(1.5).add(0.6),
    );
    material.opacityNode = varying(
      near.oneMinus().clamp(0, 1).mul(0.5).mul(dry.oneMinus()),
    );
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  update(flash: number, eye: Object3D): void {
    this.flash.value = flash;
    // (sous terre, plus de pluie)
    this.mesh.visible = eye.position.y > -0.5;
  }
}
