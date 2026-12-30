import {
  BufferGeometry,
  Color,
  DataTexture,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from "three/webgpu";
import { createRng } from "../sim/rng";
import { type Stop, dome } from "./dome";

const NIGHT = [
  [-1, "#222c55"],
  [0, "#33406f"],
  [0.14, "#2c3768"],
  [0.45, "#1b2350"],
  [1, "#0e1433"],
] as const;

/** Une pleine lune en gros pixels, avec ses cratères */
function moon(): Mesh {
  const size = 40;
  const data = new Uint8Array(size * size * 4);
  const rng = createRng(6);
  const holes = Array.from({ length: 9 }, () => [
    ...[(rng() - 0.5) * 26, (rng() - 0.5) * 26, 1.5 + rng() * 3.5],
  ]) as [number, number, number][];
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const [x, y] = [i - size / 2 + 0.5, j - size / 2 + 0.5];
      const far = Math.hypot(x, y);
      const hole = holes.some(([a, b, r]) => Math.hypot(x - a, y - b) < r);
      const shade = (hole ? 0.84 : 1) * (far > 17 ? 0.93 : 1);
      const tone = [250, 244, 220].map((v) => v * shade);
      data.set([...tone, far < 19 ? 255 : 0], (j * size + i) * 4);
    }
  }
  const map = new DataTexture(data, size, size);
  map.magFilter = NearestFilter;
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;
  return new Mesh(
    new PlaneGeometry(17, 17),
    new MeshBasicMaterial({ map, alphaTest: 0.5, fog: false }),
  );
}

/** Des étoiles : de petits carrés tournés vers le centre */
function stars(): Mesh {
  const rng = createRng(3);
  const points: number[] = [];
  const colors: number[] = [];
  const tint = new Color();
  const [at, side, up] = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < 260; i++) {
    const turn = rng() * Math.PI * 2;
    const high = 0.08 + rng() * 0.9;
    const flat = Math.sqrt(1 - high * high);
    at.set(Math.cos(turn) * flat, high, Math.sin(turn) * flat);
    side.set(-Math.sin(turn), 0, Math.cos(turn));
    up.crossVectors(at, side);
    const size = 0.16 + rng() ** 4 * 0.5;
    tint
      .set(rng() < 0.2 ? "#ffe2b0" : "#dfe8ff")
      .multiplyScalar(0.5 + rng() / 2);
    for (const [a, b] of [
      ...([
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ] as const),
    ]) {
      points.push(
        at.x * 142 + (side.x * a + up.x * b) * size,
        at.y * 142 + (side.y * a + up.y * b) * size,
        at.z * 142 + (side.z * a + up.z * b) * size,
      );
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return new Mesh(
    geometry,
    new MeshBasicMaterial({ vertexColors: true, fog: false, side: 2 }),
  );
}

/** Le ciel : dégradé, étoiles, et la lune du côté de la lumière */
export function night(from: Vector3, stops: readonly Stop[] = NIGHT): Group {
  const sky = new Group();
  const disc = moon();
  disc.position.copy(from).setLength(138);
  disc.lookAt(0, 0, 0);
  const vault = dome(stops);
  vault.name = "vault";
  disc.name = "moon";
  sky.add(vault, stars(), disc);
  return sky;
}

const PLAIN = new Color(1, 1, 1);
const BLOOD = { moon: new Color("#ff3a24"), vault: new Color("#c05a70") };

/** La lune et le ciel virent au rouge, de 0 à 1 */
export function redden(sky: Group, share: number): void {
  for (const name of ["moon", "vault"] as const) {
    const { material } = sky.getObjectByName(name) as Mesh;
    (material as MeshBasicMaterial).color.lerpColors(PLAIN, BLOOD[name], share);
  }
}

/** Des chauves-souris autour du donjon */
export class Bats {
  readonly mesh: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly turn = new Matrix4();
  private time = 0;

  constructor(count: number) {
    const wing = [
      ...[0, 0, 0.12, 0, 0, -0.12, 0.62, 0.3, -0.02],
      ...[0, 0, -0.12, 0, 0, 0.12, -0.62, 0.3, -0.02],
    ];
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(wing, 3));
    const ink = new MeshBasicMaterial({ color: "#0b0d20", side: 2 });
    this.mesh = new InstancedMesh(geometry, ink, count);
    this.mesh.frustumCulled = false;
  }

  update(dt: number): void {
    this.time += dt;
    for (let i = 0; i < this.mesh.count; i++) {
      const pace = 0.35 + (i % 4) * 0.06;
      const a = this.time * pace + i * 2.4;
      const r = 9 + (i % 5) * 3.2;
      const flap = Math.sin(this.time * (15 + i) + i);
      this.turn.makeRotationY(-a);
      this.matrix
        .makeScale(1, flap * 1.3, 1)
        .premultiply(this.turn)
        .setPosition(
          Math.cos(a) * r,
          15 + Math.sin(a * 2.3 + i) * 2.4 + (i % 3) * 2,
          -16 + Math.sin(a) * r * 0.8,
        );
      this.mesh.setMatrixAt(i, this.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
