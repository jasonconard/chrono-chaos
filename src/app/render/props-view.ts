import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertNodeMaterial,
  Object3D,
  OctahedronGeometry,
  SphereGeometry,
  Vector3,
} from "three/webgpu";
import { attribute, uniform, vertexColor } from "three/tsl";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Prop, PropKind } from "../sim/props";

/** Morceaux par objet, et combien peuvent voler en même temps */
const BURST = 16;
const BITS = BURST * 6;
const LIFE = 0.9;
const GRAVITY = 9;

/** Les couleurs des débris de chaque sorte ; les objets clairs s'y retrouvent */
const DEBRIS: Record<PropKind, readonly string[]> = {
  screen: ["#cfc7b0", "#2b2b34", "#7fe3ff", "#8a8678"],
  neon: ["#ffffff", "#dff4ff", "#9fdcff"],
  plant: ["#4f9a4a", "#2f7a3e", "#b5633c", "#5a3a26"],
  bottle: ["#5fae6a", "#c8f0c8", "#3a7a48"],
  lamp: ["#ffe0a0", "#fff4d8", "#6a5a4a"],
  vase: ["#f2ece0", "#4a78b8", "#d8d0c0"],
  frame: ["#c89a3c", "#efe4c8", "#8a5f22"],
  bauble: ["#e0384a", "#ffd45a", "#5a9aff"],
  jug: ["#b5633c", "#d99a6a", "#7a3f26"],
  melon: ["#e0503f", "#3f7a3c", "#f2e2c0", "#e0503f"],
  mug: ["#f4f0e6", "#c8402f", "#5a3420", "#f4f0e6"],
  carafe: ["#dff2f8", "#7fc4e0", "#ffffff"],
};
/** Teintes tour à tour : des bouteilles et des boules toutes pareilles, ce serait triste */
const BOTTLES = ["#4f9a5a", "#8a5a2a", "#7a2f3a", "#cfe8f0"] as const;
const BAUBLES = ["#e0384a", "#ffc83a", "#4a8aff", "#e87ac0"] as const;
const PICTURES = ["#5a8a9a", "#b8683f", "#6a5a9a", "#5f8a5a"] as const;

/** Une forme dans un cube de 1 m : sa couleur, et ce qu'elle brille d'elle-même */
function paint(
  geometry: BufferGeometry,
  hex: string,
  glow = 0,
): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) {
    geometry.dispose();
  }
  const { r, g, b } = new Color(hex);
  const { count } = flat.getAttribute("position");
  const all = <T>(value: readonly T[]) =>
    Array.from({ length: count }, () => value).flat();
  flat.setAttribute("color", new Float32BufferAttribute(all([r, g, b]), 3));
  flat.setAttribute("glow", new Float32BufferAttribute(all([glow]), 1));
  flat.deleteAttribute("uv");
  flat.computeVertexNormals();
  return flat;
}

type Size = readonly [x: number, y: number, z: number];
const box = ([w, h, d]: Size, [x, y, z]: Size) =>
  new BoxGeometry(w, h, d).translate(x, y, z);
const tube = (top: number, foot: number, high: number, y: number, n = 6) =>
  new CylinderGeometry(top, foot, high, n).translate(0, y, 0);

/** Un écran cathodique : la dalle regarde vers -z */
const screen = (): BufferGeometry[] => [
  paint(box([1, 0.8, 0.42], [0, 0.1, -0.29]), "#d3cab2"),
  paint(box([0.72, 0.6, 0.55], [0, 0.08, 0.2]), "#b8ae96"),
  paint(box([0.5, 0.12, 0.6], [0, -0.44, 0]), "#a79d86"),
  paint(box([0.82, 0.6, 0.02], [0, 0.13, -0.5]), "#1e2a34"),
  paint(box([0.72, 0.5, 0.02], [0, 0.13, -0.512]), "#2f8f9c", 0.9),
  ...[0.27, 0.17, 0.07].map((y, i) =>
    paint(
      box([0.5 - i * 0.12, 0.035, 0.02], [-0.08 - i * 0.05, y, -0.525]),
      ...(["#c8fff4", 1.4] as const),
    ),
  ),
];

/** Un tube, le long de x */
const neon = (): BufferGeometry[] => [
  paint(
    new CylinderGeometry(0.42, 0.42, 0.96, 6).rotateZ(Math.PI / 2),
    ...(["#f4fbff", 1.6] as const),
  ),
  ...[-0.48, 0.48].map((x) => paint(box([0.04, 1, 1], [x, 0, 0]), "#8d95a0")),
];

function plant(): BufferGeometry[] {
  const leaves = Array.from({ length: 9 }, (_, i) => {
    const turn = i * 2.4;
    const lean = 0.35 + (i % 3) * 0.32;
    const leaf = new ConeGeometry(0.11, 0.62, 3)
      .scale(1, 1, 0.4)
      .translate(0, 0.31, 0)
      .rotateZ(-lean)
      .rotateY(turn)
      .translate(0, -0.2, 0);
    return paint(leaf, i % 2 ? "#4f9a4a" : "#35803f");
  });
  return [
    ...leaves,
    paint(tube(0.3, 0.22, 0.34, -0.33, 7), "#b5633c"),
    paint(tube(0.34, 0.34, 0.07, -0.18, 7), "#c87a4c"),
  ];
}

const bottle = (hex: string): BufferGeometry[] => [
  paint(tube(0.5, 0.5, 0.6, -0.2), hex, 0.12),
  paint(tube(0.18, 0.5, 0.16, 0.18), hex, 0.12),
  paint(tube(0.16, 0.18, 0.24, 0.38), hex, 0.12),
  paint(tube(0.52, 0.52, 0.26, -0.2), "#f0e6cc"),
];

const lamp = (): BufferGeometry[] => [
  paint(tube(0.24, 0.3, 0.08, -0.46), "#5a4a3c"),
  paint(tube(0.05, 0.05, 0.5, -0.2, 4), "#c89a3c"),
  paint(tube(0.26, 0.5, 0.45, 0.27, 8), "#ffdf9c", 1.1),
];

const vase = (): BufferGeometry[] => [
  paint(tube(0.36, 0.2, 0.3, -0.35, 7), "#f2ece0"),
  paint(tube(0.16, 0.36, 0.2, -0.1, 7), "#4a78b8"),
  paint(tube(0.22, 0.16, 0.06, 0.03, 7), "#f2ece0"),
  ...[-0.5, 0.1, 0.6].map((lean, i) => {
    const bloom = new OctahedronGeometry(0.13)
      .translate(0, 0.36, 0)
      .rotateZ(lean)
      .translate(0, 0.02, 0);
    return paint(bloom, ["#e86a7a", "#f0c040", "#f4f0e8"][i]!);
  }),
];

const frame = (hex: string): BufferGeometry[] => [
  paint(box([1, 1, 0.8], [0, 0, 0.1]), "#b98a34"),
  paint(box([0.82, 0.8, 0.1], [0, 0, -0.34]), "#efe4c8"),
  paint(box([0.62, 0.58, 0.1], [0, 0, -0.4]), hex),
  paint(box([0.62, 0.2, 0.1], [0, -0.19, -0.43]), "#3f4a58"),
];

const bauble = (hex: string): BufferGeometry[] => [
  paint(new SphereGeometry(0.44, 6, 5).translate(0, -0.06, 0), hex, 0.55),
  paint(tube(0.1, 0.13, 0.14, 0.43, 5), "#e6c25a"),
];

/** Une cruche en terre, avec son anse */
const jug = (): BufferGeometry[] => [
  paint(tube(0.5, 0.32, 0.3, -0.35, 8), "#a8562f"),
  paint(tube(0.24, 0.5, 0.36, -0.02, 8), "#c07040"),
  paint(tube(0.3, 0.24, 0.34, 0.33, 8), "#a8562f"),
  paint(box([0.1, 0.44, 0.12], [0.44, 0.2, 0]), "#8a4526"),
  paint(box([0.2, 0.1, 0.12], [0.32, 0.4, 0]), "#8a4526"),
];

/** Une pastèque rayée, couchée */
const melon = (): BufferGeometry[] => {
  const slice = Math.PI / 5;
  return Array.from({ length: 10 }, (_, i) =>
    paint(
      new SphereGeometry(0.5, 1, 6, i * slice, slice).rotateZ(Math.PI / 2),
      i % 2 ? "#8fc05a" : "#35703a",
    ),
  );
};

/** Une tasse et son anse ; pleine, évidemment */
const mug = (): BufferGeometry[] => {
  const round = (radius: number, high: number, y: number) =>
    tube(radius, radius, high, y, 8).scale(0.75, 1, 1).translate(-0.12, 0, 0);
  return [
    paint(round(0.46, 0.96, -0.02), "#f4f0e6"),
    paint(round(0.49, 0.26, -0.06), "#c8402f"),
    paint(round(0.38, 0.04, 0.48), "#5a3420"),
    paint(box([0.08, 0.56, 0.2], [0.45, 0, 0]), "#f4f0e6"),
    ...[-0.24, 0.24].map((y) =>
      paint(box([0.22, 0.1, 0.2], [0.33, y, 0]), "#f4f0e6"),
    ),
  ];
};

/** Une carafe d'eau, à moitié pleine */
const carafe = (): BufferGeometry[] => [
  paint(tube(0.5, 0.42, 0.4, -0.3, 8), "#62b4d6", 0.12),
  paint(tube(0.18, 0.5, 0.34, 0.07, 8), "#d2ecf4", 0.12),
  paint(tube(0.18, 0.18, 0.18, 0.33, 8), "#d2ecf4", 0.12),
  paint(tube(0.3, 0.2, 0.08, 0.46, 8), "#ffffff", 0.12),
];

const pick = (list: readonly string[], i: number) => list[i % list.length]!;
/** Une bouteille garde sa teinte quand on en ajoute ou en retire une autre (éditeur) */
const tintAt = ({ x, z }: Prop) => Math.abs(Math.round(x * 5 + z * 7));
const SHAPES: Record<PropKind, (i: number, prop: Prop) => BufferGeometry[]> = {
  ...{ screen, neon, plant, lamp, vase, jug, melon, mug, carafe },
  bottle: (_, prop) => bottle(pick(BOTTLES, tintAt(prop))),
  bauble: (i) => bauble(pick(BAUBLES, i)),
  frame: (i) => frame(pick(PICTURES, i)),
};

/** L'objet à sa place, à sa taille : `size` est donnée le long des axes du monde */
function place(prop: Prop, i: number) {
  const { kind, x, y, z, size, turn = 0 } = prop;
  const geometry = mergeGeometries(SHAPES[kind](i, prop));
  const [sin, cos] = [Math.abs(Math.sin(turn)), Math.abs(Math.cos(turn))];
  const [w, h, d] = size;
  const aside = sin > cos;
  const wide = aside ? d : w;
  const deep = aside ? w : d;
  if (kind === "neon" && wide < deep) {
    geometry.rotateY(Math.PI / 2);
  }
  const at = new Matrix4()
    .makeRotationY(turn)
    .scale(new Vector3(wide, h, deep))
    .setPosition(x, y, z);
  return geometry.applyMatrix4(at);
}

interface Bit {
  readonly at: Vector3;
  readonly speed: Vector3;
  readonly spin: Vector3;
  size: number;
  life: number;
}

/** Où sont les sommets d'un objet dans le maillage commun */
interface Span {
  readonly from: number;
  readonly to: number;
}

/**
 * Les petits objets cassables d'une arène, quelle qu'elle soit : un seul maillage pour
 * tous, d'où l'on efface les sommets de celui qui casse. Un second pour les débris,
 * dessiné seulement quand il en vole.
 */
export class PropsView {
  readonly root = new Group();
  /** Le courant : 1, ou 0 quand les lampes s'éteignent */
  readonly power = uniform(1);
  private readonly mesh: Mesh | null;
  private readonly spans: Span[] = [];
  /** Les sommets de tous les objets entiers */
  private readonly whole: Float32Array;
  private readonly gone: boolean[];
  private readonly bits: InstancedMesh;
  private readonly flakes: readonly Bit[];
  private readonly pose = new Object3D();
  private readonly tint = new Color();
  private next = 0;
  /** (dessinés un instant au départ : la première casse ne fait pas saccader) */
  private flying = 0.3;

  constructor(private readonly props: readonly Prop[]) {
    this.gone = props.map(() => false);
    this.mesh = this.build();
    const position = this.mesh?.geometry.getAttribute("position");
    this.whole = Float32Array.from(position?.array ?? []);
    this.bits = new InstancedMesh(
      new BoxGeometry(1, 0.6, 0.25),
      new MeshBasicMaterial({ side: DoubleSide }),
      BITS,
    );
    this.bits.instanceMatrix.setUsage(DynamicDrawUsage);
    this.bits.frustumCulled = false;
    this.flakes = Array.from({ length: BITS }, (_, i) => {
      this.bits.setColorAt(i, this.tint.set("#ffffff"));
      return {
        ...{ at: new Vector3(), speed: new Vector3(), spin: new Vector3() },
        ...{ size: 0, life: 0 },
      };
    });
    this.root.add(this.bits);
  }

  /** Celui-là vient de casser ; `dx`, `dz` : le sens du coup */
  burst(at: number, dx: number, dz: number): void {
    const prop = this.props[at];
    if (!prop) {
      return;
    }
    const { kind, x, y, z, size } = prop;
    const any = (wide: number) => (Math.random() - 0.5) * wide;
    const colors = DEBRIS[kind];
    const big = Math.min(0.16, Math.cbrt(size[0] * size[1] * size[2]) * 0.28);
    for (let i = 0; i < BURST; i++) {
      const bit = this.flakes[this.next]!;
      this.bits.setColorAt(this.next, this.tint.set(pick(colors, i)));
      this.next = (this.next + 1) % BITS;
      bit.at.set(x + any(size[0]), y + any(size[1]), z + any(size[2]));
      const push = 0.4 + Math.random() * 2;
      bit.speed.set(dx * push + any(2.4), 0.6 + any(2.4), dz * push + any(2.4));
      bit.spin.set(any(18), any(18), any(18));
      bit.size = big * (0.5 + Math.random() * 0.8);
      bit.life = LIFE * (0.7 + Math.random() * 0.3);
    }
    this.bits.instanceColor!.needsUpdate = true;
    this.flying = LIFE;
    this.bits.visible = true;
  }

  update(dt: number): void {
    this.sync();
    if (this.flying <= 0) {
      return;
    }
    this.flying -= dt;
    this.bits.visible = this.flying > 0;
    const { pose, bits } = this;
    this.flakes.forEach((bit, i) => {
      const { at, speed, spin, size } = bit;
      bit.life = Math.max(0, bit.life - dt);
      speed.y -= GRAVITY * dt;
      at.addScaledVector(speed, dt);
      pose.position.copy(at);
      pose.rotation.set(spin.x * bit.life, spin.y * bit.life, spin.z);
      pose.scale.setScalar(size * Math.min(1, bit.life * 4));
      pose.updateMatrix();
      bits.setMatrixAt(i, pose.matrix);
    });
    bits.instanceMatrix.needsUpdate = true;
  }

  /** Retire du maillage ce qui est cassé, y remet ce qui est revenu */
  private sync(): void {
    const position = this.mesh?.geometry.getAttribute("position");
    if (!position) {
      return;
    }
    const { gone, spans, whole } = this;
    this.props.forEach(({ broken }, i) => {
      if (broken === gone[i]) {
        return;
      }
      gone[i] = broken;
      const { from, to } = spans[i]!;
      const kept = whole.subarray(from * 3, to * 3);
      if (broken) {
        // (tous les sommets au même point : plus rien à dessiner)
        for (let v = from; v < to; v++) {
          position.setXYZ(v, kept[0]!, kept[1]!, kept[2]!);
        }
      } else {
        (position.array as Float32Array).set(kept, from * 3);
      }
      position.needsUpdate = true;
    });
  }

  private build(): Mesh | null {
    if (this.props.length === 0) {
      return null;
    }
    let from = 0;
    const parts = this.props.map((prop, i) => {
      const part = place(prop, i);
      const to = from + part.getAttribute("position").count;
      this.spans.push({ from, to });
      from = to;
      return part;
    });
    const material = new MeshLambertNodeMaterial({ vertexColors: true });
    material.emissiveNode = vertexColor()
      .rgb.mul(attribute("glow", "float"))
      .mul(this.power);
    const mesh = new Mesh(mergeGeometries(parts), material);
    parts.forEach((part) => part.dispose());
    // (dispersés dans toute l'arène)
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    this.root.add(mesh);
    return mesh;
  }
}
