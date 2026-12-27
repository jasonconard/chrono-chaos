import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  RingGeometry,
  Shape,
  SphereGeometry,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BOOST_KINDS, type Boost, type BoostKind } from "../sim/boosts";
import { disposeTree } from "./dispose";

export const BOOST_COLORS: Readonly<Record<BoostKind, string>> = {
  ...{ force: "#ff3b2a", speed: "#ffc61f" },
  ...{ ghost: "#b79dff", rapid: "#25cdf2" },
};
const TONES: Readonly<Record<BoostKind, Color>> = {
  force: new Color(BOOST_COLORS.force),
  speed: new Color(BOOST_COLORS.speed),
  ghost: new Color(BOOST_COLORS.ghost),
  rapid: new Color(BOOST_COLORS.rapid),
};
const WHITE = new Color(1, 1, 1);
const HEIGHT = 0.85;
/** Hauteur du rayon (m) */
const BEAM = 5;

/** Les bonus : un dessin par sorte, et rien à dessiner pour celles qui n'y sont pas */
export class BoostsView {
  readonly root = new Group();
  private readonly meshes: readonly {
    readonly kind: BoostKind;
    readonly mesh: InstancedMesh;
  }[];
  /** Un rayon de lumière au-dessus de chacun, pour les repérer de loin */
  private readonly beams: InstancedMesh;
  private readonly pose = new Object3D();
  private time = 0;

  constructor(private readonly boosts: readonly Boost[]) {
    this.meshes = (boosts.length > 0 ? BOOST_KINDS : []).map((kind) => {
      const color = BOOST_COLORS[kind];
      const mesh = new InstancedMesh(
        mergeGeometries([SHAPES[kind](color), ring(color)]),
        new MeshLambertMaterial({ vertexColors: true, emissive: "#4a4038" }),
        boosts.length,
      );
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.root.add(mesh);
      return { kind, mesh };
    });
    this.beams = new InstancedMesh(
      new CylinderGeometry(0.16, 0.3, BEAM, 10, 1, true).translate(
        ...([0, BEAM / 2, 0] as const),
      ),
      new MeshBasicMaterial({
        ...{ transparent: true, opacity: 0.2, depthWrite: false },
        blending: AdditiveBlending,
      }),
      Math.max(1, boosts.length),
    );
    this.beams.frustumCulled = false;
    boosts.forEach((_, i) => this.beams.setColorAt(i, WHITE));
    this.root.add(this.beams);
  }

  update(dt: number): void {
    this.time += dt;
    const { pose, time } = this;
    pose.rotation.y = time * 2;
    for (const { kind, mesh } of this.meshes) {
      let count = 0;
      for (const { x, y, z, gives, wait } of this.boosts) {
        if (gives === kind && wait === 0) {
          pose.position.set(x, y, z);
          pose.scale.setScalar(1 + 0.06 * Math.sin(time * 4));
          pose.updateMatrix();
          mesh.setMatrixAt(count++, pose.matrix);
        }
      }
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.shine();
  }

  private shine(): void {
    const { beams, pose } = this;
    let count = 0;
    for (const { x, y, z, gives, wait } of this.boosts) {
      if (wait === 0) {
        pose.position.set(x, y, z);
        pose.scale.setScalar(1);
        pose.updateMatrix();
        beams.setMatrixAt(count, pose.matrix);
        beams.setColorAt(count++, TONES[gives]);
      }
    }
    beams.count = count;
    beams.visible = count > 0;
    beams.instanceMatrix.needsUpdate = true;
    if (beams.instanceColor) {
      beams.instanceColor.needsUpdate = true;
    }
  }

  dispose(): void {
    disposeTree(this.root);
  }
}

function paint(from: BufferGeometry, color: string): BufferGeometry {
  // (certaines formes ont des indices, d'autres non : aucune, pour les réunir)
  const shape = from.index ? from.toNonIndexed() : from;
  const { r, g, b } = new Color(color);
  const { count } = shape.getAttribute("position");
  const all = Array.from({ length: count }, () => [r, g, b]).flat();
  shape.setAttribute("color", new Float32BufferAttribute(all, 3));
  return shape;
}

const ring = (color: string) =>
  paint(
    new RingGeometry(0.4, 0.52, 28).rotateX(-Math.PI / 2).translate(0, 0.03, 0),
    color,
  );

/** Une plaque découpée, bien au milieu */
function plate(points: readonly (readonly [number, number])[], depth: number) {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  return new ExtrudeGeometry(shape, {
    ...{ depth, bevelEnabled: true, bevelSegments: 1 },
    ...{ bevelSize: 0.02, bevelThickness: 0.02 },
  }).translate(0, HEIGHT, -depth / 2);
}

const bullet = (x: number, y: number) => [
  paint(
    new CylinderGeometry(0.07, 0.07, 0.24, 10).translate(x, HEIGHT + y, 0),
    "#e0a63c",
  ),
  paint(
    new ConeGeometry(0.07, 0.16, 10).translate(x, HEIGHT + y + 0.2, 0),
    "#25cdf2",
  ),
];

const SHAPES: Readonly<Record<BoostKind, (color: string) => BufferGeometry>> = {
  /** Une étoile d'explosion */
  force: (color) => {
    const star = (big: number, small: number) =>
      Array.from({ length: 16 }, (_, i) => {
        const far = i % 2 ? small : big;
        const a = (i / 16) * Math.PI * 2;
        return [Math.sin(a) * far, Math.cos(a) * far] as const;
      });
    return mergeGeometries([
      paint(plate(star(0.38, 0.22), 0.08), color),
      paint(plate(star(0.22, 0.13), 0.16), "#ffd34a"),
    ]);
  },
  /** Un éclair */
  speed: (color) =>
    paint(
      plate(
        [
          ...([
            [0.08, 0.38],
            [-0.2, -0.04],
            [-0.02, -0.04],
          ] as const),
          ...([
            [-0.08, -0.38],
            [0.2, 0.08],
            [0.03, 0.08],
          ] as const),
        ],
        0.12,
      ),
      color,
    ),
  /** Un drap avec deux yeux */
  ghost: (color) =>
    mergeGeometries([
      paint(
        new SphereGeometry(
          0.24,
          14,
          7,
          0,
          Math.PI * 2,
          0,
          Math.PI / 2,
        ).translate(0, HEIGHT + 0.08, 0),
        "#efe9ff",
      ),
      paint(
        new CylinderGeometry(0.24, 0.3, 0.38, 14).translate(
          0,
          HEIGHT - 0.11,
          0,
        ),
        color,
      ),
      ...[-0.09, 0.09].flatMap((x) =>
        [-1, 1].map((side) =>
          paint(
            new SphereGeometry(0.05, 8, 6).translate(
              ...([x, HEIGHT + 0.08, side * 0.21] as const),
            ),
            "#241a3a",
          ),
        ),
      ),
    ]),
  /** Trois balles de front */
  rapid: () =>
    mergeGeometries([
      ...bullet(-0.19, -0.1),
      ...bullet(0, 0.04),
      ...bullet(0.19, -0.1),
    ]),
};
