import {
  BoxGeometry,
  type BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Vector3,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Pane } from "../sim/glass";
import { BRASS, LACQUER, hungSheet, shopSheet } from "./alley-glass";
import { ALU, frontSheet, slideSheet } from "./karaoke-glass";
import { COPPER, GREENISH, ironSheet, sashSheet, tinted } from "./manor-glass";
import {
  BONE,
  CRYSTAL,
  STEEL,
  eyeSheet,
  ribsSheet,
  slitSheet,
  trussSheet,
} from "./planet-glass";
import { STAINS, leadedSheet, stainedSheet } from "./stained-glass";

/** Éclats par vitre, et combien peuvent voler en même temps */
const BURST = 34;
const SHARDS = BURST * 4;
const LIFE = 1.1;
const GRAVITY = 9;
const GLASS = new Color("#e4f4f4");
const WOOD = new Color("#f0dfbd");
const DARK = new Color("#2c2c34");

/** Une fenêtre à petits bois, une grande baie, et celles du château, de la villa, de la ruelle, de la planète et de Tokyo */
const KINDS = [
  ...(["window", "bay", "lead", "stain", "sash", "iron", "hung"] as const),
  ...(["shop", "slit", "truss", "eye", "ribs"] as const),
  ...(["slide", "front"] as const),
] as const;
type Kind = (typeof KINDS)[number];
const FIVE = Array.from({ length: 5 }, () => GLASS);
/** Le cristal d'un vaisseau, et un peu d'os */
const ORGANIC = [BONE, CRYSTAL, CRYSTAL, CRYSTAL].map((hex) => new Color(hex));
/** Les éclats de chacune : un sur six est du bois, ou du plomb ; un sur trois, du cuivre */
const SHARD_TONES: Readonly<Record<Kind, readonly Color[]>> = {
  ...{ window: [WOOD, ...FIVE], bay: [GLASS], lead: [DARK, ...FIVE] },
  stain: STAINS.map((hex) => new Color(hex)),
  sash: [WOOD, ...FIVE],
  iron: [COPPER, GREENISH, GREENISH].map((hex) => new Color(hex)),
  hung: [WOOD, ...FIVE],
  shop: [new Color(LACQUER), new Color(BRASS), ...FIVE],
  ...{ slit: [new Color(STEEL), ...FIVE], truss: [new Color(STEEL), ...FIVE] },
  ...{ eye: ORGANIC, ribs: ORGANIC },
  ...{ slide: [new Color(ALU), ...FIVE], front: [new Color(ALU), ...FIVE] },
};

interface Shard {
  readonly at: Vector3;
  readonly speed: Vector3;
  readonly spin: Vector3;
  size: number;
  life: number;
}

/** Des vitres pareilles, et leur rang parmi toutes */
interface Batch {
  readonly mesh: InstancedMesh;
  readonly ranks: readonly number[];
}

/**
 * Les vitres : un maillage par sorte, les fenêtres à petits bois, les grandes baies… Un autre
 * pour les éclats, dessiné seulement quand il en vole.
 */
export class GlassView {
  readonly root = new Group();
  private readonly sheets: readonly Batch[];
  private readonly bits: InstancedMesh;
  private readonly shards: readonly Shard[];
  private readonly pose = new Object3D();
  private next = 0;
  /** (dessinés un instant au départ : le premier bris ne fait pas saccader) */
  private flying = 0.3;

  /** `bare` : aucune n'a de petits bois */
  constructor(
    private readonly panes: readonly Pane[],
    private readonly bare = false,
  ) {
    this.sheets = KINDS.flatMap((kind) => {
      const ranks = [...panes.keys()].filter((at) => this.kindOf(at) === kind);
      return ranks.length > 0 ? { mesh: batch(kind, ranks.length), ranks } : [];
    });
    this.bits = new InstancedMesh(
      // (des triangles, plus longs que larges)
      new CircleGeometry(0.6, 3).scale(1.5, 0.8, 1),
      new MeshBasicMaterial({
        ...{ transparent: true, opacity: 0.6, depthWrite: false },
        ...{ side: DoubleSide, forceSinglePass: true },
      }),
      SHARDS,
    );
    this.shards = Array.from({ length: SHARDS }, (_, i) => {
      this.bits.setColorAt(i, GLASS);
      return {
        ...{ at: new Vector3(), speed: new Vector3(), spin: new Vector3() },
        ...{ size: 0, life: 0 },
      };
    });
    for (const mesh of [...this.sheets.map((one) => one.mesh), this.bits]) {
      // (dispersées dans toute l'arène)
      mesh.frustumCulled = false;
      this.root.add(mesh);
    }
    this.show();
  }

  /** Remet à l'image les vitres entières, et retire les autres */
  show(): void {
    const { pose, panes } = this;
    for (const { mesh, ranks } of this.sheets) {
      ranks.forEach((at, i) => {
        const { x, y, z, along, wide, high, broken } = panes[at]!;
        pose.position.set(x, y, z);
        pose.rotation.set(0, along === "x" ? 0 : Math.PI / 2, 0);
        pose.scale.set(wide, high, 1).multiplyScalar(broken ? 0 : 1);
        pose.updateMatrix();
        mesh.setMatrixAt(i, pose.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = ranks.some((at) => !panes[at]!.broken);
    }
  }

  private kindOf(at: number): Kind {
    const { look, bare } = this.panes[at]!;
    return look ?? (this.bare || bare ? "bay" : "window");
  }

  /** `dx`, `dz` : le sens du coup */
  burst(at: number, dx: number, dz: number): void {
    this.show();
    const { x, y, z, along, wide, high } = this.panes[at]!;
    const tones = SHARD_TONES[this.kindOf(at)];
    const any = (size: number) => (Math.random() - 0.5) * size;
    for (let i = 0; i < BURST; i++) {
      const shard = this.shards[this.next]!;
      this.bits.setColorAt(this.next, tones[i % tones.length]!);
      this.next = (this.next + 1) % SHARDS;
      const side = any(wide);
      shard.at.set(
        x + (along === "x" ? side : 0),
        y + any(high),
        z + (along === "z" ? side : 0),
      );
      const push = 0.6 + Math.random() * 2.6;
      shard.speed.set(dx * push + any(1.6), any(2) + 0.6, dz * push + any(1.6));
      shard.spin.set(any(18), any(18), any(18));
      shard.size = 0.04 + Math.random() * 0.11;
      shard.life = LIFE * (0.7 + Math.random() * 0.3);
    }
    this.bits.instanceColor!.needsUpdate = true;
    this.flying = LIFE;
    this.bits.visible = true;
  }

  update(dt: number): void {
    if (this.flying <= 0) {
      return;
    }
    this.flying -= dt;
    this.bits.visible = this.flying > 0;
    const { pose, bits } = this;
    this.shards.forEach(({ at, speed, spin, size, life }, i) => {
      const left = Math.max(0, life - dt);
      this.shards[i]!.life = left;
      speed.y -= GRAVITY * dt;
      at.addScaledVector(speed, dt);
      pose.position.copy(at);
      pose.rotation.set(spin.x * left, spin.y * left, spin.z * left);
      pose.scale.setScalar(size * Math.min(1, left * 4));
      pose.updateMatrix();
      bits.setMatrixAt(i, pose.matrix);
    });
    bits.instanceMatrix.needsUpdate = true;
  }
}

const SHEETS: Readonly<Record<Kind, () => BufferGeometry>> = {
  ...{ window: () => sheet(false), bay: () => sheet(true) },
  ...{ lead: leadedSheet, stain: stainedSheet },
  ...{ sash: sashSheet, iron: ironSheet },
  ...{ hung: hungSheet, shop: shopSheet },
  ...{ slit: slitSheet, truss: trussSheet, eye: eyeSheet, ribs: ribsSheet },
  ...{ slide: slideSheet, front: frontSheet },
};

function batch(kind: Kind, count: number): InstancedMesh {
  const look = {
    ...{ vertexColors: true, transparent: true, depthWrite: false },
    ...{ side: DoubleSide, forceSinglePass: true },
  };
  // (un vitrail luit de lui-même : dedans, on n'en verrait que le côté à l'ombre)
  const material =
    kind === "stain"
      ? new MeshBasicMaterial(look)
      : new MeshLambertMaterial(look);
  return new InstancedMesh(SHEETS[kind](), material, count);
}

/** Un carreau de 1 m : le verre, deux reflets en biais, et la croix de bois */
function sheet(bare: boolean): BufferGeometry {
  const streak = (from: number, wide: number) => {
    const geometry = new PlaneGeometry(1, 1);
    // (du bas à gauche vers le haut à droite, sans sortir du carreau)
    const [a, b] = [from, from + wide];
    const corners = [a + 0.45, 0.5, b + 0.45, 0.5, a, -0.5, b, -0.5];
    const position = geometry.getAttribute("position");
    for (let i = 0; i < 4; i++) {
      position.setXYZ(i, corners[i * 2]!, corners[i * 2 + 1]!, 0.002);
    }
    return tinted(geometry, "#ffffff", bare ? 0.09 : 0.2);
  };
  return mergeGeometries([
    tinted(new PlaneGeometry(1, 1), "#bfe0e6", bare ? 0.09 : 0.16),
    streak(-0.42, 0.12),
    streak(-0.22, 0.05),
    ...(bare
      ? []
      : [
          tinted(new BoxGeometry(0.045, 1, 0.04), "#fff0d2", 1),
          tinted(new BoxGeometry(1, 0.035, 0.04), "#fff0d2", 1),
        ]),
  ]);
}
