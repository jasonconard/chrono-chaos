import {
  DataTexture,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three/webgpu";
import { attribute, color, mix, texture, uv } from "three/tsl";
import { CLOUD, Cloud } from "../sim/hazards";
import { createRng } from "../sim/rng";

/** Voiles par nuage */
const VEILS = 14;
/** Ce que chacun cache au plus : à travers tous, on devine encore les silhouettes */
const THICK = 0.3;
/** Temps pour se répandre, et pour se dissiper (s) */
const SPREAD = 0.9;
const FADE = 2.2;
/** Un voile s'efface en arrivant sur l'œil : jamais d'écran tout blanc (m) */
const NEAR = [0.4, 2.2] as const;
/** Angle d'or : des points répartis sans se superposer */
const TURN = 2.39996;
const SIDE = 64;

/** De la fumée aux bords flous : opaque au milieu, trouée par endroits */
function smokeTexture(): DataTexture {
  const rng = createRng(33);
  const blobs = Array.from({ length: 26 }, () => {
    const a = rng() * Math.PI * 2;
    const far = Math.sqrt(rng()) * 0.3;
    return {
      x: 0.5 + Math.cos(a) * far,
      y: 0.5 + Math.sin(a) * far,
      r: 0.08 + rng() * 0.13,
    };
  });
  const data = new Uint8Array(SIDE * SIDE * 4);
  for (let j = 0; j < SIDE; j++) {
    for (let i = 0; i < SIDE; i++) {
      const [x, y] = [(i + 0.5) / SIDE, (j + 0.5) / SIDE];
      let sum = 0;
      for (const blob of blobs) {
        const k = Math.max(0, 1 - Math.hypot(x - blob.x, y - blob.y) / blob.r);
        sum += k * k * (3 - 2 * k) * 0.5;
      }
      const edge = Math.max(0, 1 - Math.hypot(x - 0.5, y - 0.5) * 2);
      const soft = Math.min(1, edge * 2.2);
      const tone = 255 * Math.min(1, sum) * soft;
      data.set([tone, tone, tone, 255], (j * SIDE + i) * 4);
    }
  }
  const map = new DataTexture(data, SIDE, SIDE);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** Entre 0 et 1, sans à-coup aux deux bouts */
const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

/** Ce que montre un voile (0 à 1), selon l'âge du nuage et la distance à l'œil */
export function veilOf(left: number, far: number): number {
  if (left <= 0) {
    return 0;
  }
  const age = CLOUD.last - left;
  const [close, clear] = NEAR;
  return (
    ease(age / 0.25) * ease(left / FADE) * ease((far - close) / (clear - close))
  );
}

/** Les nuages de l'extincteur : des voiles translucides face à l'œil, un seul draw call */
export class FogView {
  readonly mesh: InstancedMesh;
  private readonly fade: InstancedBufferAttribute;
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();
  private readonly spin = new Quaternion();
  private readonly ahead = new Vector3(0, 0, 1);
  private readonly eye = new Vector3();
  private time = 0;

  constructor(private readonly clouds: readonly Cloud[]) {
    const count = clouds.length * VEILS;
    const plane = new PlaneGeometry(1, 1);
    this.fade = new InstancedBufferAttribute(new Float32Array(count), 1);
    plane.setAttribute("fade", this.fade);
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthWrite: false },
    });
    const smoke = texture(smokeTexture(), uv()).r;
    material.opacityNode = smoke.mul(attribute<"float">("fade", "float"));
    // (un peu plus sombre en bas : du volume, sans lumière à calculer)
    material.colorNode = mix(color("#b9c4cb"), color("#f2f6f8"), uv().y);
    this.mesh = new InstancedMesh(plane, material, count);
    this.mesh.frustumCulled = false;
    // (devant les vitres et les autres effets transparents)
    this.mesh.renderOrder = 3;
    this.matrix.makeScale(0, 0, 0);
    for (let i = 0; i < count; i++) {
      this.mesh.setMatrixAt(i, this.matrix);
    }
  }

  update(dt: number, camera: Object3D): void {
    this.time += dt;
    const { matrix, spot, size, turn, spin, ahead, eye, time } = this;
    camera.getWorldPosition(eye);
    camera.getWorldQuaternion(turn);
    this.clouds.forEach(({ left, x, y, z, radius }, c) => {
      const age = CLOUD.last - left;
      // (il jaillit, puis s'étale de plus en plus lentement)
      const wide = 0.25 + 0.75 * (1 - (1 - Math.min(1, age / SPREAD)) ** 3);
      for (let i = 0; i < VEILS; i++) {
        const at = c * VEILS + i;
        const a = i * TURN + time * (i % 2 ? 0.12 : -0.09);
        const out = Math.sqrt((i + 0.5) / VEILS) * radius * 0.7 * wide;
        const high = (((i * 5) % VEILS) / VEILS - 0.5) * 1.7 * wide;
        spot.set(
          x + Math.cos(a) * out,
          y + high + age * 0.05,
          z + Math.sin(a) * out,
        );
        const veil = THICK * veilOf(left, spot.distanceTo(eye));
        this.fade.setX(at, veil);
        const beat = 1 + 0.06 * Math.sin(time * 0.9 + i * 1.7);
        size.setScalar(veil > 0 ? radius * 1.25 * wide * beat : 0);
        spin.setFromAxisAngle(ahead, i * 1.3 + time * (i % 2 ? 0.1 : -0.14));
        matrix.compose(spot, spin.premultiply(turn), size);
        this.mesh.setMatrixAt(at, matrix);
      }
    });
    this.fade.needsUpdate = true;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
