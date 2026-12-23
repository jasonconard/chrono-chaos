import {
  AdditiveBlending,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
} from "three/webgpu";

/** Explosions visibles en même temps */
const COUNT = 4;
const LIFE = 0.32;
/** Taille finale (m) : le feu, puis son cœur */
const SIZES = [1.7, 1] as const;

/** Les boules de feu des explosions : elles gonflent d'un coup, puis s'effacent */
export class Fireballs {
  readonly root = new Group();
  private readonly balls: readonly { mesh: Group; life: number }[];
  private next = 0;

  constructor() {
    const geometry = new IcosahedronGeometry(1, 1);
    this.balls = Array.from({ length: COUNT }, () => {
      const mesh = new Group();
      SIZES.forEach((size, i) => {
        const layer = new Mesh(
          geometry,
          new MeshBasicMaterial({
            ...{ color: i ? "#fff0b8" : "#ff7a1c", transparent: true },
            ...{ blending: AdditiveBlending, depthWrite: false },
          }),
        );
        layer.scale.setScalar(size);
        mesh.add(layer);
      });
      // (dessinées une fois au chargement, trop petites pour se voir)
      mesh.scale.setScalar(0.001);
      this.root.add(mesh);
      return { mesh, life: 0.01 };
    });
  }

  burst(x: number, y: number, z: number): void {
    const ball = this.balls[this.next]!;
    this.next = (this.next + 1) % COUNT;
    ball.life = LIFE;
    ball.mesh.position.set(x, y, z);
    ball.mesh.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    ball.mesh.visible = true;
  }

  update(dt: number): void {
    for (const ball of this.balls) {
      if (ball.life <= 0) {
        continue;
      }
      ball.life -= dt;
      const k = Math.min(1, 1 - ball.life / LIFE);
      ball.mesh.visible = ball.life > 0;
      ball.mesh.scale.setScalar(0.25 + 0.75 * (1 - (1 - k) ** 3));
      ball.mesh.children.forEach((layer, i) => {
        const { material } = layer as Mesh<
          IcosahedronGeometry,
          MeshBasicMaterial
        >;
        // (le cœur s'éteint le premier)
        material.opacity = Math.max(0, 1 - k * (i ? 1.5 : 1)) * 0.9;
      });
    }
  }
}
