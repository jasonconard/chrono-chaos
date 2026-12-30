import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  MeshBasicMaterial,
  Vector2,
  Vector3,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { STOREY } from "../../craft/blueprint";
import { type Reactive, outOf } from "../../craft/reactions";
import { type Cage, FREE, keep, nowhere } from "./cage";
import { Pool } from "./pool";
import type { Hurt, Reaction } from "./reaction";

/** Ce qui s'échappe d'un objet : combien, à quoi cela ressemble, et comment cela bouge */
export interface Recipe {
  readonly shape: () => BufferGeometry;
  readonly tones: readonly string[];
  /** On voit à travers, d'autant (0 à 1) */
  readonly clear?: number;
  /** Combien à la fois, une toutes les (s) */
  readonly count: number;
  readonly every: number;
  /** Du point touché, ou du haut de l'objet */
  readonly from: "hit" | "top" | "middle";
  /** L'élan : loin du mur, sur les côtés, et vers le haut (m/s) */
  readonly out: number;
  readonly side: number;
  readonly up: number;
  /** Ce qui le tire vers le bas ; négatif, il monte (m/s²) */
  readonly pull: number;
  /** Ce qu'il tombe ou monte au plus vite (m/s) */
  readonly most: number;
  /** Il se balance, d'autant (m/s) */
  readonly sway: number;
  readonly lives: number;
  /** Puis l'objet ne répond plus, d'autant en plus (s) */
  readonly sulks?: number;
  /** Il tourne sur lui-même */
  readonly spins?: true;
}

/** Autant de fournées à la fois dans toute la carte */
const BATCHES = 3;
const random = () => Math.random();

/** Un drap blanc et ses deux yeux, qui regarde le sud */
function ghost(): BufferGeometry {
  const profile = [
    ...([
      [0.3, -0.62],
      [0.25, -0.3],
      [0.2, 0.2],
      [0.15, 0.45],
      [0.02, 0.58],
    ] as const),
  ].map(([r, y]) => new Vector2(r, y));
  const paint = (geometry: BufferGeometry, hex: string) => {
    const { r, g, b } = new Color(hex);
    const { count } = geometry.getAttribute("position");
    const list = Array.from({ length: count }, () => [r, g, b]).flat();
    geometry.setAttribute("color", new Float32BufferAttribute(list, 3));
    return geometry;
  };
  const eye = (x: number) =>
    new BoxGeometry(0.05, 0.08, 0.02).translate(x, 0.3, 0.19);
  return mergeGeometries([
    paint(new LatheGeometry(profile, 9), "#ffffff"),
    ...[-0.07, 0.07].map((x) => paint(eye(x), "#20202c")),
  ]);
}

/** Le blanc de chaque sommet : `vertexColors` sert aux yeux du fantôme */
function plain(geometry: BufferGeometry): BufferGeometry {
  const { count } = geometry.getAttribute("position");
  const list = new Array<number>(count * 3).fill(1);
  return geometry.setAttribute("color", new Float32BufferAttribute(list, 3));
}

/** Une croche : sa tête, sa hampe et son crochet */
const quaver = (): BufferGeometry =>
  plain(
    mergeGeometries([
      new IcosahedronGeometry(0.06, 0).toNonIndexed(),
      new BoxGeometry(0.022, 0.24, 0.022)
        .translate(0.048, 0.12, 0)
        .toNonIndexed(),
      new BoxGeometry(0.09, 0.05, 0.022)
        .translate(0.09, 0.215, 0)
        .toNonIndexed(),
    ]),
  );

/** Une arête de poisson : sa tête, son épine, et trois côtes */
const bones = (): BufferGeometry =>
  plain(
    mergeGeometries([
      new CylinderGeometry(0.012, 0.06, 0.09, 3)
        .rotateZ(Math.PI / 2)
        .translate(-0.15, 0, 0),
      new BoxGeometry(0.26, 0.016, 0.016),
      ...[-0.05, 0.01, 0.07].map((x, i) =>
        new BoxGeometry(0.014, 0.13 - i * 0.03, 0.014).translate(x, 0, 0),
      ),
      new BoxGeometry(0.03, 0.09, 0.012).translate(0.14, 0, 0),
    ]),
  );

/** Une peluche qu'on n'attrape pas : une tête, deux oreilles */
const plush = (): BufferGeometry =>
  plain(
    mergeGeometries([
      new IcosahedronGeometry(0.11, 1).toNonIndexed(),
      ...[-0.07, 0.07].map((x) =>
        new IcosahedronGeometry(0.045, 0).translate(x, 0.1, 0).toNonIndexed(),
      ),
    ]),
  );

/** Le savon : du canard de la villa à la cuve de la blanchisserie */
const SOAP: Recipe = {
  shape: () => plain(new IcosahedronGeometry(0.075, 1)),
  tones: ["#ffffff", "#cfeeff", "#f4d8ff"],
  clear: 0.6,
  ...{ count: 14, every: 0.05, from: "top", out: 0, side: 0.5, up: 0.6 },
  ...{ pull: -0.4, most: 0.9, sway: 0.4, lives: 2.4 },
};

export const RECIPES = {
  /** Une armure : des boulons et des écrous */
  clang: {
    shape: () => plain(new BoxGeometry(0.045, 0.045, 0.07)),
    tones: ["#c8ceda", "#8b93a6", "#e0b04a"],
    ...{ count: 7, every: 0, from: "hit", out: 1.5, side: 1.4, up: 2 },
    ...{ pull: 9, most: 9, sway: 0, lives: 3, spins: true },
  },
  /** Une volaille, même empaillée : des plumes */
  cluck: {
    shape: () => plain(new BoxGeometry(0.085, 0.2, 0.014)),
    tones: ["#ffffff", "#f4ead6", "#e9d6bc"],
    ...{ count: 16, every: 0.012, from: "hit", out: 1.3, side: 1.5, up: 2.2 },
    ...{ pull: 6, most: 0.7, sway: 0.5, lives: 4.5, spins: true },
  },
  /** Une potion : des bulles, une par une */
  brew: {
    shape: () => plain(new IcosahedronGeometry(0.085, 0)),
    tones: ["#8df25e", "#c8ff7a", "#5fd048"],
    clear: 0.75,
    ...{ count: 16, every: 0.13, from: "top", out: 0, side: 0.32, up: 0.5 },
    ...{ pull: -0.7, most: 1.1, sway: 0.35, lives: 1.7 },
  },
  /** Un fantôme s'en va par le plafond */
  ghost: {
    shape: ghost,
    ...{ tones: ["#ffffff"], clear: 0.72 },
    ...{ count: 1, every: 0, from: "middle", out: 0.35, side: 0, up: 0.5 },
    ...{ pull: -0.35, most: 1.3, sway: 0.4, lives: 3 },
  },
  /** Une horloge : ses rouages de laiton */
  chime: {
    shape: () => plain(new CylinderGeometry(0.055, 0.055, 0.018, 7)),
    tones: ["#e8b84c", "#c98a35", "#f4d98a"],
    ...{ count: 9, every: 0, from: "hit", out: 1.4, side: 1.5, up: 2.1 },
    ...{ pull: 9, most: 9, sway: 0, lives: 3, spins: true },
  },
  /** Un piano, une harpe : des croches s'envolent, une par une */
  chord: {
    shape: quaver,
    tones: ["#2c2438", "#ffd98a", "#8fd8f0"],
    ...{ count: 7, every: 0.09, from: "top", out: 0, side: 0.45, up: 0.7 },
    ...{ pull: -0.4, most: 1.2, sway: 0.5, lives: 2.4 },
  },
  /** Un canard de bain : des bulles de savon */
  quack: SOAP,
  /** Une cuve, une baignoire : plus de mousse, moins vexée */
  suds: { ...SOAP, count: 18, side: 0.55 },
  /** Une plante : des feuilles, vexées */
  leaves: {
    shape: () => plain(new BoxGeometry(0.075, 0.17, 0.012)),
    tones: ["#5f9e45", "#85bd5a", "#3f7a3c"],
    ...{ count: 14, every: 0.01, from: "hit", out: 1.2, side: 1.5, up: 2.3 },
    ...{ pull: 6, most: 0.7, sway: 0.5, lives: 4, spins: true },
  },
  /** Un bandit manchot : le gros lot, une pièce après l'autre */
  coins: {
    shape: () => plain(new CylinderGeometry(0.05, 0.05, 0.014, 8)),
    tones: ["#f2c53d", "#ffe08a", "#d99a2b"],
    ...{ count: 18, every: 0.045, from: "hit", out: 1.5, side: 0.8, up: 2.2 },
    ...{ pull: 9, most: 9, sway: 0, lives: 3.6, spins: true },
  },
  /** Une batterie : ba-dam, tss, et trois croches */
  drum: {
    shape: quaver,
    tones: ["#ffd98a", "#d8454f", "#2c2438"],
    ...{ count: 3, every: 0.18, from: "top", out: 0, side: 0.4, up: 0.8 },
    ...{ pull: -0.4, most: 1.2, sway: 0.4, lives: 2 },
  },
  /** Une poubelle, une caisse de poisson : des arêtes */
  trash: {
    shape: bones,
    tones: ["#f6f1e2", "#e6dcc4"],
    ...{ count: 5, every: 0.03, from: "top", out: 0.9, side: 0.7, up: 3 },
    ...{ pull: 9, most: 9, sway: 0, lives: 3.4, spins: true },
  },
  /** Un chat : une touffe de poils, puis il boude */
  meow: {
    shape: () => plain(new BoxGeometry(0.02, 0.09, 0.02)),
    tones: ["#26232e", "#3a3644", "#17151d"],
    ...{ count: 12, every: 0.01, from: "hit", out: 0.9, side: 1.1, up: 1.8 },
    ...{ pull: 5, most: 0.6, sway: 0.4, lives: 3, sulks: 4, spins: true },
  },
  /** Un pigeon : des plumes grises */
  coo: {
    shape: () => plain(new BoxGeometry(0.055, 0.14, 0.012)),
    tones: ["#9aa3b8", "#c6ccda", "#5f8f78"],
    ...{ count: 10, every: 0.012, from: "hit", out: 1, side: 1.2, up: 2.2 },
    ...{ pull: 6, most: 0.7, sway: 0.5, lives: 4, spins: true },
  },
  /** Un château de sable, un distributeur de sable : il se vide */
  sand: {
    shape: () => plain(new BoxGeometry(0.03, 0.03, 0.03)),
    tones: ["#d9a35a", "#f0c880", "#b98440"],
    ...{ count: 40, every: 0.018, from: "hit", out: 0.7, side: 0.3, up: 0.7 },
    ...{ pull: 9, most: 9, sway: 0, lives: 3.2, spins: true },
  },
  /** Le vaisseau : des gouttes de plasma, qui montent */
  goo: {
    shape: () => plain(new IcosahedronGeometry(0.055, 0)),
    tones: ["#4fe0b0", "#c8fff0", "#7a4ad0"],
    clear: 0.85,
    ...{ count: 16, every: 0.02, from: "hit", out: 1, side: 0.9, up: 1.2 },
    ...{ pull: -0.6, most: 1, sway: 0.4, lives: 2.4 },
  },
  /** Des œufs, un cocon : des bulles de nacre, de mauvaise humeur */
  gloop: {
    shape: () => plain(new IcosahedronGeometry(0.1, 0)),
    tones: ["#ffe6f4", "#d8f4ff", "#c79ad8"],
    clear: 0.7,
    ...{ count: 7, every: 0.09, from: "top", out: 0, side: 0.25, up: 0.6 },
    ...{ pull: -0.5, most: 0.9, sway: 0.3, lives: 2 },
  },
  /** Un parasol géant : ses spores planent longtemps */
  spores: {
    shape: () => plain(new BoxGeometry(0.035, 0.035, 0.035)),
    tones: ["#ff9a5a", "#ffe0b0", "#e85a48"],
    ...{ count: 28, every: 0.012, from: "hit", out: 0.5, side: 1.1, up: 0.9 },
    ...{ pull: 1.2, most: 0.35, sway: 0.7, lives: 5, spins: true },
  },
  /** Une radio : des étincelles */
  static: {
    shape: () => plain(new BoxGeometry(0.02, 0.02, 0.09)),
    tones: ["#ffe08a", "#ffffff", "#ff9a4a"],
    ...{ count: 14, every: 0.05, from: "hit", out: 1.6, side: 1.4, up: 1.9 },
    ...{ pull: 7, most: 9, sway: 0, lives: 0.8, spins: true },
  },
  /** Une pince, une boule jouet : trois lots d'un coup, c'est un record */
  plush: {
    shape: plush,
    tones: ["#ff8fc4", "#8fe0f4", "#ffd76a", "#c9a4ff"],
    ...{ count: 3, every: 0.12, from: "hit", out: 1.7, side: 0.7, up: 2.6 },
    ...{ pull: 9, most: 9, sway: 0, lives: 4.5, spins: true },
  },
  /** Un distributeur : une canette, puis deux qu'on n'a pas payées */
  cans: {
    shape: () => plain(new CylinderGeometry(0.036, 0.036, 0.13, 8)),
    tones: ["#e0413a", "#3aa7e0", "#3fb56a"],
    ...{ count: 3, every: 0.22, from: "hit", out: 1.3, side: 0.4, up: 1 },
    ...{ pull: 9, most: 9, sway: 0, lives: 4, spins: true },
  },
  /** Une borne, un tapis de danse : ses pixels s'échappent */
  arcade: {
    shape: () => plain(new BoxGeometry(0.05, 0.05, 0.05)),
    tones: ["#ff5fb0", "#4fe6f0", "#ffe25a", "#7dff8a"],
    ...{ count: 18, every: 0.025, from: "top", out: 0.3, side: 0.6, up: 1.4 },
    ...{ pull: -0.2, most: 1.6, sway: 0.5, lives: 1.8 },
  },
  /** Un taxi : la fumée au bouchon, et deux coups de klaxon */
  honk: {
    shape: () => plain(new IcosahedronGeometry(0.09, 0)),
    tones: ["#ffffff", "#d8dbe6"],
    clear: 0.6,
    ...{ count: 6, every: 0.07, from: "top", out: 0, side: 0.4, up: 0.9 },
    ...{ pull: -0.5, most: 1.2, sway: 0.3, lives: 1.4, sulks: 1 },
  },
} as const satisfies Record<string, Recipe>;

interface Bit {
  readonly at: Vector3;
  readonly speed: Vector3;
  readonly light: Color;
  /** Avant de partir ; depuis son départ (s) ; négatif : il n'est pas là */
  wait: number;
  age: number;
  floor: number;
  phase: number;
  turn: number;
  cage: Cage;
}

/** De petites choses qui s'échappent des objets d'une sorte, puis s'effacent */
export class Bits implements Reaction {
  readonly root = new Group();
  private readonly pool: Pool;
  private readonly bits: readonly Bit[];
  /** Ce qu'il reste à chaque objet avant de pouvoir recommencer (s) */
  private readonly busy: Float32Array;
  private readonly color = new Color();
  private readonly tones: readonly Color[];
  private batch = 0;

  constructor(
    private readonly all: readonly Reactive[],
    private readonly recipe: Recipe,
    private readonly walls = nowhere,
  ) {
    const { shape, count, clear, tones } = recipe;
    this.pool = new Pool(
      shape(),
      new MeshBasicMaterial({
        vertexColors: true,
        ...(clear
          ? { transparent: true, opacity: clear, depthWrite: false }
          : {}),
      }),
      count * BATCHES,
    );
    this.tones = tones.map((hex) => new Color(hex));
    this.busy = new Float32Array(all.length);
    this.bits = Array.from({ length: count * BATCHES }, () => ({
      ...{ at: new Vector3(), speed: new Vector3(), light: new Color() },
      ...{ wait: 0, age: -1, floor: 0, phase: 0, turn: 0 },
      cage: FREE,
    }));
    this.root.add(this.pool.mesh);
  }

  start(at: number, hurt: Hurt): boolean {
    if (this.busy[at]! > 0) {
      return false;
    }
    const { count, every, lives, from, side, out, up, sulks } = this.recipe;
    // (un fantôme revient quand l'autre est parti ; le reste, un peu avant)
    this.busy[at] = count * every + (count === 1 ? lives : 0.5) + (sulks ?? 0);
    const one = this.all[at]!;
    // (accroché au mur ou posé sur une table, tout tombe jusqu'au plancher de l'étage)
    const floor = Math.floor((one.y + 0.05) / STOREY) * STOREY + 0.03;
    let cage = FREE;
    const first = this.batch * count;
    this.batch = (this.batch + 1) % BATCHES;
    for (let i = 0; i < count; i++) {
      const bit = this.bits[first + i]!;
      const { x, y, z } = from === "hit" ? hurt : this.source(one);
      const any = () => (random() - 0.5) * 2 * side;
      bit.at.set(x + hurt.nx * 0.05, y, z + hurt.nz * 0.05);
      if (from === "top") {
        bit.at.x += any();
        bit.at.z += any();
      }
      bit.speed.set(
        ...([hurt.nx * out + any(), up * (0.7 + random() * 0.6)] as const),
        hurt.nz * out + any(),
      );
      bit.light.copy(hurt.light);
      bit.floor = floor;
      // (parti du milieu de l'objet, il est encore dedans)
      if (i === 0 && from !== "middle") {
        cage = this.walls(x + hurt.nx * 0.05, y + 0.05, z + hurt.nz * 0.05);
      }
      bit.cage = cage;
      Object.assign(bit, { wait: i * every, age: 0, phase: random() * 6 });
      bit.turn = count === 1 ? (one.turn * Math.PI) / 180 : random() * 6;
      this.pool.hide(first + i);
    }
    return true;
  }

  update(dt: number): void {
    for (let at = 0; at < this.busy.length; at++) {
      this.busy[at] = Math.max(0, this.busy[at]! - dt);
    }
    let some = false;
    for (let i = 0; i < this.bits.length; i++) {
      const bit = this.bits[i]!;
      if (bit.age >= 0) {
        some = this.move(bit, i, dt) || some;
      }
    }
    this.pool.show(some);
  }

  clear(): void {
    this.busy.fill(0);
    this.bits.forEach((bit, i) => {
      bit.age = -1;
      this.pool.hide(i);
    });
  }

  /** Le dessus, ou le milieu de l'objet */
  private source(one: Reactive) {
    const { boxes } = one;
    const [low, high] = [
      Math.min(...boxes.map((box) => box[1])),
      Math.max(...boxes.map((box) => box[4])),
    ];
    const [x0, , z0, x1, , z1] = boxes[boxes.length - 1]!;
    const y = this.recipe.from === "top" ? high : (low + high) / 2;
    return outOf(one, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  }

  private move(bit: Bit, i: number, dt: number): boolean {
    if (bit.wait > 0) {
      bit.wait -= dt;
      return true;
    }
    const { pull, most, sway, lives, spins } = this.recipe;
    const { at, speed } = bit;
    bit.age += dt;
    if (bit.age > lives) {
      bit.age = -1;
      this.pool.hide(i);
      return false;
    }
    const down = pull > 0 && at.y <= bit.floor;
    if (down) {
      at.y = bit.floor;
    } else {
      bit.phase += dt * 4;
      bit.turn += spins ? dt * 5 : 0;
      speed.y = Math.min(most, Math.max(-most, speed.y - pull * dt));
      const drag = Math.exp(-(sway ? 1.4 : 0.3) * dt);
      speed.x *= drag;
      speed.z *= drag;
      at.x += (speed.x + sway * Math.cos(bit.phase)) * dt;
      at.y += speed.y * dt;
      at.z += (speed.z + sway * Math.sin(bit.phase * 0.7)) * dt;
      keep(at, speed, bit.cage);
    }
    const { pose } = this.pool;
    const roll = spins && !down ? bit.phase * 1.7 : 0;
    pose.position.copy(at);
    pose.rotation.set(down ? Math.PI / 2 : roll, bit.turn, roll * 0.6);
    // (il grandit en sortant, et rapetisse avant de disparaître)
    const grown = Math.min(1, bit.age * 8, (lives - bit.age) * 3);
    pose.scale.setScalar(Math.max(0.001, grown));
    this.pool.put(i);
    const tone = this.tones[i % this.tones.length]!;
    this.pool.tint(i, this.color.copy(tone).multiply(bit.light));
    return true;
  }
}
