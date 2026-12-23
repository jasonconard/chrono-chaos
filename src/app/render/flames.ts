import {
  AdditiveBlending,
  DataTexture,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicNodeMaterial,
  NearestFilter,
  Object3D,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three/webgpu";
import { float, instanceIndex, texture, time, uv, vec2 } from "three/tsl";
import { createRng } from "../sim/rng";

/** Images de la flamme, côte à côte */
const FRAMES = 4;
const [WIDE, TALL] = [10, 16];
/** Du bord au cœur */
const TONES = [
  [0, 0, 0],
  [150, 34, 8],
  [240, 104, 24],
  [255, 190, 64],
  [255, 244, 190],
] as const;

export interface Fire {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly size: number;
}

/** Des flammes en gros pixels, dessinées ici ; le noir ne se voit pas (addition) */
function flameTexture(): DataTexture {
  const rng = createRng(21);
  const data = new Uint8Array(FRAMES * WIDE * TALL * 4);
  for (let f = 0; f < FRAMES; f++) {
    const lean = (rng() - 0.5) * 3;
    const high = 0.86 + rng() * 0.14;
    const phase = rng() * 6;
    for (let j = 0; j < TALL; j++) {
      const up = j / (TALL * high);
      const half = up < 0.25 ? 0.6 + up * 1.6 : Math.max(0, 1.33 * (1 - up));
      const middle = WIDE / 2 - 0.5 + (lean + Math.sin(up * 7 + phase)) * up;
      for (let i = 0; i < WIDE; i++) {
        const off = Math.abs(i - middle) / (half * WIDE * 0.42 + 0.01);
        const heat = (1 - off) * (1.25 - up * 0.6) + (rng() - 0.5) * 0.22;
        const tone = heat <= 0 ? 0 : Math.min(4, 1 + Math.floor(heat * 4));
        const at = (j * FRAMES * WIDE + f * WIDE + i) * 4;
        data.set([...TONES[tone]!, 255], at);
      }
    }
  }
  const map = new DataTexture(data, FRAMES * WIDE, TALL);
  map.magFilter = map.minFilter = NearestFilter;
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** Toutes les flammes et leurs halos, face à la caméra : deux draw calls */
export class Flames {
  readonly root = new Group();
  private readonly fires: InstancedMesh;
  private readonly halos: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();
  private readonly gaze = new Vector3();

  constructor(private readonly places: readonly Fire[]) {
    const shared = {
      ...{ blending: AdditiveBlending, transparent: true },
      ...{ depthWrite: false, fog: false },
    } as const;
    const flame = new MeshBasicNodeMaterial(shared);
    const beat = time.mul(9).add(float(instanceIndex).mul(1.7)).floor();
    const at = uv();
    flame.colorNode = texture(
      flameTexture(),
      vec2(at.x.add(beat.mod(FRAMES)).div(FRAMES), at.y),
    );
    const halo = new MeshBasicNodeMaterial({ ...shared, color: "#ff8a34" });
    const far = at.sub(0.5).length().mul(2).oneMinus().max(0);
    const quiver = time.mul(7).add(float(instanceIndex).mul(2.3)).sin();
    halo.opacityNode = far.mul(far).mul(quiver.mul(0.04).add(0.3));
    const flat = new PlaneGeometry(1, 1);
    // (le pied de la flamme reste sur la torche)
    const tall = new PlaneGeometry(0.34, 0.54).translate(0, 0.2, 0);
    this.fires = new InstancedMesh(tall, flame, places.length);
    this.halos = new InstancedMesh(flat, halo, places.length);
    this.fires.frustumCulled = this.halos.frustumCulled = false;
    this.root.add(this.halos, this.fires);
  }

  /** `lift(i)` : décalage en hauteur de cette flamme ; nul si elle est éteinte */
  update(eye: Object3D, lift: (i: number) => number | null): void {
    const { matrix, spot, size, turn, gaze } = this;
    eye.getWorldDirection(gaze);
    turn.setFromAxisAngle(spot.set(0, 1, 0), Math.atan2(-gaze.x, -gaze.z));
    this.places.forEach((fire, i) => {
      const up = lift(i);
      const k = up === null ? 0 : fire.size;
      spot.set(fire.x, fire.y + (up ?? 0), fire.z);
      matrix.compose(spot, turn, size.setScalar(k));
      this.fires.setMatrixAt(i, matrix);
      spot.y += 0.15 * k;
      matrix.compose(spot, turn, size.setScalar(k * 2.1));
      this.halos.setMatrixAt(i, matrix);
    });
    this.fires.instanceMatrix.needsUpdate = true;
    this.halos.instanceMatrix.needsUpdate = true;
  }
}
