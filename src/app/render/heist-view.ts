import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertNodeMaterial,
  Object3D,
  OctahedronGeometry,
  PerspectiveCamera,
  RingGeometry,
  Shape,
  SphereGeometry,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type Bag, HEIST } from "../sim/heist";
import { eyeHeight } from "../sim/player";
import type { Room } from "../sim/room";
import type { World } from "../sim/world";
import { Beacons } from "./beacon";
import { disposeTree } from "./dispose";
import { Swarm } from "./swarm";

/** Mon camp, l'autre, et là où aller */
const OURS = new Color("#35e0ff");
const THEIRS = new Color("#ff8a1a");
const GOAL = new Color("#ffd42a");
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const COINS = 30;
/** Triangles d'une pièce */
const CYLINDER = 24;
/** Un porteur sème une pièce tous les tant (m) */
const STRIDE = 0.9;
/** Plus près, on voit le sac lui-même (m) */
const PLAIN = 7;

interface Coin {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  floor: number;
  life: number;
}

/** Les deux butins, leurs bases, et les pièces que sème un voleur */
export class HeistView {
  readonly root = new Group();
  /** Les sacs et leurs pièces, d'un seul dessin */
  private readonly loot: Swarm<"bag" | "coin">;
  private readonly pads: InstancedMesh;
  private readonly signs = new Beacons(emblem(), 3);
  private readonly bits: Coin[] = Array.from({ length: COINS }, () => ({
    ...{ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, floor: 0, life: 0 },
  }));
  /** Où chaque sac a semé sa dernière pièce */
  private readonly trail = [
    { x: 0, z: 0 },
    { x: 0, z: 0 },
  ];
  private next = 0;
  /** Les sacs sont rangés avant les pièces : combien de sommets sans elles */
  private readonly sacks: number;
  private time = 0;
  private readonly dummy = new Object3D();

  constructor(private readonly world: World) {
    this.loot = new Swarm(
      {
        bag: LOOT[world.room.id]().scale(1.15, 1.15, 1.15),
        coin: paint(new CylinderGeometry(0.075, 0.075, 0.02, 6), "#ffc53a"),
      },
      { bag: 2, coin: COINS },
      new MeshLambertNodeMaterial({ vertexColors: true, emissive: "#2c2008" }),
    );
    this.pads = many(
      pad(),
      new MeshBasicMaterial({
        ...{ transparent: true, depthWrite: false, side: DoubleSide },
        ...{ vertexColors: true, forceSinglePass: true },
      }),
      2,
    );
    const { count } = this.loot.mesh.geometry.getAttribute("position");
    const coin = CYLINDER * 3;
    this.sacks = count - COINS * coin;
    this.root.add(this.pads, this.loot.mesh, this.signs.root);
    world.bags.forEach(({ camp, home }, i) => {
      this.dummy.position.set(home.x, home.y + 0.05, home.z);
      this.dummy.updateMatrix();
      this.pads.setMatrixAt(i, this.dummy.matrix);
      this.pads.setColorAt(i, camp === world.me.camp ? OURS : THEIRS);
    });
  }

  update(dt: number, camera: PerspectiveCamera): void {
    this.time += dt;
    const { bags, me, match } = this.world;
    const lit = !match?.over;
    this.signs.look(camera);
    bags.forEach((bag, i) => {
      const mine = bag.holder === me;
      const top = this.put(bag, i, mine);
      this.sow(bag, i);
      const at = lit && !mine ? { x: bag.x, y: top, z: bag.z } : null;
      this.signs.set(i, at, bag.camp === me.camp ? OURS : THEIRS, {
        plain: PLAIN,
      });
    });
    // (le leur est sur mon dos : voilà où le poser)
    const home = bags.find(({ camp }) => camp === me.camp)!.home;
    const go = lit && bags.some(({ holder }) => holder === me);
    const lift = 1.9 + Math.sin(this.time * 5) * 0.12;
    this.signs.set(2, go ? { ...home, y: home.y + lift } : null, GOAL, {
      pointed: true,
    });
    this.fly(dt);
  }

  /** Une gerbe de pièces : le sac tombe, ou change de camp */
  spray({ x, y, z }: { x: number; y: number; z: number }): void {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const fast = 1.4 + (i % 3) * 0.5;
      this.toss(
        ...([x, y + 0.7, z, y] as const),
        ...([
          Math.cos(a) * fast,
          3 + (i % 4) * 0.5,
          Math.sin(a) * fast,
        ] as const),
      );
    }
  }

  hide(): void {
    this.root.visible = false;
  }

  show(): void {
    this.root.visible = true;
  }

  dispose(): void {
    disposeTree(this.root);
  }

  /** Pose le sac chez lui, par terre ou sur un dos ; renvoie la hauteur de son repère */
  private put({ holder, x, y, z, out }: Bag, i: number, mine: boolean): number {
    const { dummy, time } = this;
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    if (holder) {
      const { yaw } = holder.body;
      const high = eyeHeight(holder.body);
      dummy.position.set(
        ...([
          x + Math.sin(yaw) * 0.36,
          y + high * 0.72,
          z + Math.cos(yaw) * 0.36,
        ] as const),
      );
      dummy.rotation.y = yaw;
      dummy.updateMatrix();
      // (le mien me boucherait la vue ; il est annoncé en haut de l'écran)
      this.loot.put("bag", i, mine ? null : dummy.matrix);
      return y + high + 0.75;
    }
    const float = out ? 0.45 : 0.62 + Math.sin(time * 2.2 + i) * 0.06;
    dummy.position.set(x, y + float, z);
    dummy.rotation.y = time * (out ? 0 : 0.9);
    dummy.rotation.z = out ? 0.5 : 0;
    dummy.updateMatrix();
    this.loot.put("bag", i, dummy.matrix);
    return y + 1.75;
  }

  /** Le sac est percé : on le suit à la trace */
  private sow({ holder, x, y, z }: Bag, i: number): void {
    const last = this.trail[i]!;
    if (holder && Math.hypot(x - last.x, z - last.z) > STRIDE) {
      Object.assign(last, { x, z });
      const { yaw } = holder.body;
      const drift = () => Math.random() - 0.5;
      this.toss(
        ...([
          x + Math.sin(yaw) * 0.45,
          y + 1.1,
          z + Math.cos(yaw) * 0.45,
        ] as const),
        ...([y, drift(), 1.4, drift()] as const),
      );
    }
  }

  private toss(
    x: number,
    y: number,
    z: number,
    floor: number,
    vx: number,
    vy: number,
    vz: number,
  ): void {
    const life = 2.6;
    const bit = this.bits[this.next]!;
    this.next = (this.next + 1) % COINS;
    Object.assign(bit, { x, y, z, vx, vy, vz, floor, life });
  }

  private fly(dt: number): void {
    const { dummy } = this;
    let any = false;
    this.bits.forEach((bit, i) => {
      if (bit.life <= 0) {
        return;
      }
      any = true;
      bit.life -= dt;
      bit.vy -= 9 * dt;
      bit.y += bit.vy * dt;
      const rest = bit.floor + 0.04;
      if (bit.y < rest) {
        // (elle rebondit, puis reste là un moment)
        bit.y = rest;
        bit.vy = bit.vy < -1 ? -bit.vy * 0.4 : 0;
        bit.vx *= 0.5;
        bit.vz *= 0.5;
      }
      bit.x += bit.vx * dt;
      bit.z += bit.vz * dt;
      const still = bit.y <= rest;
      dummy.position.set(bit.x, bit.y, bit.z);
      dummy.rotation.set(
        still ? 0.15 : bit.life * 9,
        i,
        still ? 0 : bit.life * 7,
      );
      dummy.scale.setScalar(Math.max(0, Math.min(1, bit.life * 4)));
      dummy.updateMatrix();
      this.loot.put("coin", i, dummy.matrix);
    });
    this.loot.mesh.geometry.setDrawRange(0, any ? Infinity : this.sacks);
  }
}

function many(
  shape: BufferGeometry,
  material: MeshBasicMaterial,
  count: number,
): InstancedMesh {
  const mesh = new InstancedMesh(shape, material, count);
  mesh.frustumCulled = false;
  const white = new Color("#fff");
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, HIDDEN);
    mesh.setColorAt(i, white);
  }
  return mesh;
}

/** Un anneau au sol et une paroi de lumière, de la couleur du camp */
function pad(): BufferGeometry {
  const radius = HEIST.drop;
  const fade = (shape: BufferGeometry, strength: number) => {
    const at = shape.getAttribute("position");
    const all: number[] = [];
    for (let i = 0; i < at.count; i++) {
      all.push(1, 1, 1, strength * Math.max(0, 1 - at.getY(i) / 1.4));
    }
    shape.setAttribute("color", new Float32BufferAttribute(all, 4));
    return shape;
  };
  const ring = (inner: number, outer: number) =>
    new RingGeometry(inner, outer, 40).rotateX(-Math.PI / 2);
  return mergeGeometries([
    fade(ring(radius - 0.14, radius), 0.95),
    fade(ring(0.35, 0.45), 0.7),
    fade(
      new CylinderGeometry(radius, radius, 1.4, 40, 1, true).translate(
        0,
        0.7,
        0,
      ),
      0.32,
    ),
  ]);
}

/** Un sac noué, vu de loin */
function emblem(): Shape {
  const shape = new Shape();
  shape.moveTo(-0.14, 0.24);
  shape.lineTo(-0.26, 0.48);
  shape.lineTo(0, 0.38);
  shape.lineTo(0.26, 0.48);
  shape.lineTo(0.14, 0.24);
  shape.bezierCurveTo(0.56, 0, 0.6, -0.46, 0.3, -0.46);
  shape.lineTo(-0.3, -0.46);
  shape.bezierCurveTo(-0.6, -0.46, -0.56, 0, -0.14, 0.24);
  return shape;
}

function paint(shape: BufferGeometry, color: string): BufferGeometry {
  const plain = shape.index ? shape.toNonIndexed() : shape;
  const { r, g, b } = new Color(color);
  const { count } = plain.getAttribute("position");
  const all = Array.from({ length: count }, () => [r, g, b]).flat();
  plain.setAttribute("color", new Float32BufferAttribute(all, 3));
  return plain;
}

type Three = readonly [x: number, y: number, z: number];
const box = (color: string, size: Three, at: Three = [0, 0, 0]) =>
  paint(new BoxGeometry(...size).translate(...at), color);

/** Un sac de toile noué, et sa pastille dorée */
const sack = (cloth: string, tie: string, badge: string) => () =>
  mergeGeometries([
    paint(
      new SphereGeometry(0.27, 14, 10)
        .scale(1, 0.95, 0.85)
        .translate(0, -0.06, 0),
      cloth,
    ),
    paint(
      new CylinderGeometry(0.17, 0.08, 0.14, 12).translate(0, 0.27, 0),
      cloth,
    ),
    paint(new CylinderGeometry(0.1, 0.1, 0.05, 12).translate(0, 0.19, 0), tie),
    ...[1, -1].map((side) =>
      paint(
        new CylinderGeometry(0.12, 0.12, 0.03, 14)
          .rotateX(Math.PI / 2)
          .translate(0, -0.06, side * 0.225),
        badge,
      ),
    ),
  ]);

const chest = () =>
  mergeGeometries([
    box("#7a4a22", [0.56, 0.26, 0.36], [0, -0.1, 0]),
    paint(
      new CylinderGeometry(0.18, 0.18, 0.56, 14, 1, false, 0, Math.PI)
        .rotateZ(Math.PI / 2)
        .translate(0, 0.03, 0),
      "#8f5a2a",
    ),
    ...[-0.2, 0.2].map((x) => box("#e0a52e", [0.06, 0.29, 0.38], [x, -0.1, 0])),
    ...[-0.2, 0.2].map((x) =>
      paint(
        new CylinderGeometry(0.19, 0.19, 0.06, 14, 1, false, 0, Math.PI)
          .rotateZ(Math.PI / 2)
          .translate(x, 0.03, 0),
        "#e0a52e",
      ),
    ),
    box("#ffd257", [0.12, 0.13, 0.06], [0, 0, 0.19]),
  ]);

/** Une mallette noire d'où dépassent les billets */
const briefcase = () =>
  mergeGeometries([
    box("#23272e", [0.58, 0.4, 0.17]),
    box("#8d99a6", [0.6, 0.04, 0.19], [0, 0.06, 0]),
    box("#3a4048", [0.2, 0.05, 0.06], [0, 0.27, 0]),
    ...[-0.18, 0.18].map((x) =>
      box("#ffc53a", [0.08, 0.09, 0.2], [x, 0.06, 0]),
    ),
    box("#7fd18a", [0.16, 0.12, 0.02], [0.14, 0.24, 0.02]),
    box("#9be3a4", [0.14, 0.1, 0.02], [-0.12, 0.23, -0.02]),
  ]);

/** Un tiroir-caisse rouge plein de billets */
const till = () =>
  mergeGeometries([
    box("#b8322c", [0.56, 0.2, 0.36], [0, -0.12, 0]),
    box("#e8c26a", [0.58, 0.04, 0.38], [0, -0.01, 0]),
    ...[-0.17, 0, 0.17].map((x, i) =>
      box(
        ["#7fd18a", "#9be3a4", "#6cc07c"][i]!,
        [0.13, 0.12, 0.26],
        [x, 0.05, 0],
      ),
    ),
    box("#ffd257", [0.1, 0.06, 0.05], [0, -0.13, 0.19]),
  ]);

/** Un cristal dans son berceau */
const crystal = () =>
  mergeGeometries([
    paint(new OctahedronGeometry(0.2).scale(1, 1.75, 1), "#7df2ff"),
    paint(
      new OctahedronGeometry(0.12)
        .scale(1, 1.6, 1)
        .rotateZ(0.5)
        .translate(0.17, -0.1, 0.03),
      "#b58cff",
    ),
    paint(
      new OctahedronGeometry(0.11)
        .scale(1, 1.6, 1)
        .rotateZ(-0.6)
        .translate(-0.17, -0.12, 0),
      "#ff8ae2",
    ),
    paint(
      new CylinderGeometry(0.24, 0.17, 0.12, 8).translate(0, -0.27, 0),
      "#48505c",
    ),
  ]);

/** Une soupière d'argent, et son couvercle à bouton */
const silver = () =>
  mergeGeometries([
    paint(
      new SphereGeometry(
        0.27,
        14,
        7,
        0,
        Math.PI * 2,
        Math.PI / 2,
        Math.PI / 2,
      ).translate(0, 0, 0),
      "#d5dde6",
    ),
    paint(
      new SphereGeometry(0.25, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2)
        .scale(1, 0.75, 1)
        .translate(0, 0.03, 0),
      "#eef3f8",
    ),
    paint(
      new CylinderGeometry(0.3, 0.3, 0.04, 16).translate(0, 0.01, 0),
      "#ffd98a",
    ),
    paint(new DodecahedronGeometry(0.055).translate(0, 0.26, 0), "#ffd98a"),
    paint(
      new CylinderGeometry(0.1, 0.16, 0.08, 12).translate(0, -0.29, 0),
      "#c3ccd6",
    ),
    ...[-0.31, 0.31].map((x) =>
      box("#ffd98a", [0.1, 0.05, 0.05], [x, -0.05, 0]),
    ),
  ]);

const usual = sack("#c9a56a", "#8a5a24", "#ffc53a");
/** Ce qu'on se vole, selon la carte ; 0,6 m de haut, centré */
const LOOT: Readonly<Record<Room["id"], () => BufferGeometry>> = {
  hall: usual,
  town: usual,
  castle: chest,
  tower: briefcase,
  alley: till,
  planet: crystal,
  manor: silver,
  karaoke: till,
  craft: usual,
};
