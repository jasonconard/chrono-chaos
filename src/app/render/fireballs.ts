import {
  AdditiveBlending,
  Color,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshBasicNodeMaterial,
  Object3D,
} from "three/webgpu";
import { attribute } from "three/tsl";

/** Explosions visibles en même temps */
const COUNT = 4;
const LIFE = 0.32;
/** Le feu, puis son cœur : taille finale (m), couleur, et à quelle allure il s'éteint */
const LAYERS = [
  { size: 1.7, color: "#ff7a1c", fades: 1 },
  { size: 1, color: "#fff0b8", fades: 1.5 },
] as const;

/** Les boules de feu des explosions : elles gonflent d'un coup, puis s'effacent. Un seul dessin. */
export class Fireballs {
  readonly root: InstancedMesh;
  // (dessinées une fois au chargement, trop petites pour se voir)
  private readonly balls = Array.from({ length: COUNT }, () => ({
    pose: new Object3D(),
    life: 0.01,
  }));
  private readonly glow: InstancedBufferAttribute;
  private readonly pose = new Object3D();
  private next = 0;

  constructor() {
    const count = COUNT * LAYERS.length;
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, blending: AdditiveBlending, depthWrite: false },
    });
    material.opacityNode = attribute<"float">("glow", "float");
    const geometry = new IcosahedronGeometry(1, 1);
    this.glow = new InstancedBufferAttribute(new Float32Array(count), 1);
    geometry.setAttribute("glow", this.glow);
    this.root = new InstancedMesh(geometry, material, count);
    // (n'importe où dans l'arène)
    this.root.frustumCulled = false;
    this.pose.scale.setScalar(0);
    this.pose.updateMatrix();
    for (let i = 0; i < count; i++) {
      this.root.setMatrixAt(i, this.pose.matrix);
      this.root.setColorAt(i, new Color(LAYERS[i % LAYERS.length]!.color));
    }
  }

  burst(x: number, y: number, z: number): void {
    const ball = this.balls[this.next]!;
    this.next = (this.next + 1) % COUNT;
    ball.life = LIFE;
    ball.pose.position.set(x, y, z);
    ball.pose.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    this.root.visible = true;
  }

  update(dt: number): void {
    const { root, glow, balls } = this;
    if (!root.visible) {
      return;
    }
    root.visible = false;
    for (let b = 0; b < COUNT; b++) {
      const ball = balls[b]!;
      ball.life = Math.max(0, ball.life - dt);
      root.visible ||= ball.life > 0;
      const k = 1 - ball.life / LIFE;
      const wide = ball.life > 0 ? 0.25 + 0.75 * (1 - (1 - k) ** 3) : 0;
      for (let l = 0; l < LAYERS.length; l++) {
        const { size, fades } = LAYERS[l]!;
        const at = b * LAYERS.length + l;
        ball.pose.scale.setScalar(size * wide);
        ball.pose.updateMatrix();
        root.setMatrixAt(at, ball.pose.matrix);
        glow.setX(at, Math.max(0, 1 - k * fades) * 0.9);
      }
    }
    root.instanceMatrix.needsUpdate = true;
    glow.needsUpdate = true;
  }
}
