import {
  type Blueprint,
  type Era,
  type Place,
  type Rect,
  type Thing,
} from "../blueprint";
import { GROUND, Lattice } from "../lattice";
import { lotAt, lotOf } from "../lots";
import { objectOf } from "../objects";
import { refilled } from "../obstacles";
import { settleThing } from "../settle-thing";
import { type Box, SHAPES } from "../shapes";
import { placed } from "../thing-box";
import { plain, type Sketch } from "./sketch";

/** Ce qui pousse ou traîne sur chaque sol */
const PLANTS: Readonly<Record<Era, readonly string[]>> = {
  town: ["cactus", "cactus", "pierre", "touffe-seche"],
  castle: ["pierre", "pierre", "fagot", "touffe-seche"],
  tower: ["pierre", "touffe-seche", "fagot"],
  alley: ["pierre", "touffe-seche", "fagot"],
  planet: ["cactus", "pierre", "pierre", "crane"],
  manor: ["pierre", "touffe-seche", "fagot", "cactus"],
};
/** De quoi se cacher au milieu d'une rue */
const COVERS = [
  ...["charrette-foin", "charrette-foin", "etal-primeurs", "abreuvoir"],
  ...["diligence", "puits"],
];
const YARDS = ["puits", "halte", "campement", "halte"];
const LARGE = [
  ...["latrines", "poteau-directions", "linge-long", "niche"],
  ...["charrette-foin", "chateau-eau", "abreuvoir", "latrines"],
];
const SMALL = ["touffe-seche", "crane", "poule", "touffe-seche", "crottin"];
const LEANING = ["tonneau", "tonneau", "fagot", "sac", "seau", "fourche"];

/** Libre autour d'un point de jeu, et entre deux gros obstacles (m) */
const CLEAR = { point: 1.2, cover: 5 } as const;

/** Habille le dehors d'une carte dont tout le reste est posé */
export class Outdoors {
  private lattice: Lattice;
  private readonly points: readonly Place[];

  constructor(
    private readonly sketch: Sketch,
    private plan: Blueprint,
    private readonly soil: Era,
    /** Les triangles qui restent */
    private budget: number,
  ) {
    this.lattice = new Lattice(plan);
    const { spawns, arms, kits = [], areas = [], bases = [] } = plan;
    this.points = [...spawns, ...arms, ...kits, ...areas, ...bases];
  }

  dress(): Blueprint {
    const { sketch } = this;
    const { w, d } = sketch.ground;
    const area = w * d;
    this.covers();
    const { dice } = sketch;
    for (let k = 0; k < Math.min(6, area / 600); k++) {
      this.lot(dice.pick(YARDS));
    }
    for (const piece of dice.shuffled(LARGE).slice(0, 1 + area / 500)) {
      this.scatter(piece, 1.4);
    }
    const wild = sketch.wild ? 2 : 1;
    for (let k = 0; k < wild * Math.min(26, area / 110); k++) {
      const piece = dice.pick(PLANTS[this.soil]);
      const scale = piece === "pierre" ? dice.int(2, 4) : undefined;
      this.scatter(piece, 1.2, scale);
    }
    for (let k = 0; k < Math.min(36, area / 80); k++) {
      this.scatter(dice.pick(SMALL), 0.4);
    }
    this.lean();
    return this.plan;
  }

  /** Dans une rue, un obstacle tous les quelques mètres ; il reste toujours un passage */
  private covers(): void {
    const { dice, roads } = this.sketch;
    const seen = new Set<string>();
    for (const { x, z, w, d } of roads) {
      const spots: Place[] = [];
      for (let k = 0; k < (w * d) / 22; k++) {
        const at = {
          x: x + 1.5 + dice.next() * (w - 3),
          z: z + 1.5 + dice.next() * (d - 3),
        };
        const piece = dice.pick(COVERS);
        const lone = piece === "diligence" || piece === "puits";
        const close = spots.some(
          (one) => Math.hypot(one.x - at.x, one.z - at.z) < CLEAR.cover,
        );
        if (
          !close &&
          !(lone && seen.has(piece)) &&
          this.put(piece, at, 90 * dice.int(0, 3), 1.6)
        ) {
          spots.push(at);
          seen.add(piece);
        }
      }
    }
  }

  /** Un coin tout prêt : un puits, une halte, un campement */
  private lot(id: string): void {
    const { dice, ground } = this.sketch;
    const lot = lotOf(id)!;
    for (let k = 0; k < 14; k++) {
      const turn = dice.int(0, 3);
      const [w, d] = turn % 2 ? [lot.d, lot.w] : [lot.w, lot.d];
      const at = {
        x: dice.int(1, ground.w - w - 1),
        z: dice.int(1, ground.d - d - 1),
      };
      if (!this.sketch.clear({ ...at, w, d }, 1)) {
        continue;
      }
      const { things, refused } = lotAt(
        ...([this.lattice, lot, { ...at, level: 0 }, turn, GROUND] as const),
      );
      if (!refused && things.every((one) => this.free(one))) {
        this.add(things);
        this.sketch.claim({ ...at, w, d });
        return;
      }
    }
  }

  private scatter(piece: string, gap: number, scale?: number): void {
    const { dice, ground } = this.sketch;
    for (let k = 0; k < 10; k++) {
      const at = {
        x: 1.2 + dice.next() * (ground.w - 2.4),
        z: 1.2 + dice.next() * (ground.d - 2.4),
      };
      const turn = SHAPES[piece] ? 90 * dice.int(0, 3) : 15 * dice.int(0, 23);
      if (this.put(piece, at, turn, gap, scale)) {
        return;
      }
    }
  }

  /** Des tonneaux et des bûches contre les murs, là où l'on passe encore à côté */
  private lean(): void {
    const { dice, ground, halls, houses } = this.sketch;
    const wanted = Math.min(24, 2 * (halls.length + houses.length));
    let made = 0;
    for (let k = 0; k < wanted * 8 && made < wanted; k++) {
      const [i, j] = [dice.int(1, ground.w - 2), dice.int(1, ground.d - 2)];
      const near = { x: i, z: j, w: 1, d: 1 };
      const walls = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].filter(
        ([a, b]) => !this.sketch.empty({ ...near, x: i + a!, z: j + b! }),
      );
      if (!this.sketch.empty(near) || walls.length !== 1) {
        continue;
      }
      const [a, b] = walls[0]! as [number, number];
      const beyond = { x: i - (a > 0 ? 2 : 0), z: j - (b > 0 ? 2 : 0) };
      const lane = { ...beyond, w: a ? 3 : 1, d: b ? 3 : 1 };
      if (!this.sketch.empty(lane)) {
        continue;
      }
      const { thing, snap, refused } = settleThing(
        this.lattice,
        dice.pick(LEANING),
        { x: i + 0.5 + a * 0.3, z: j + 0.5 + b * 0.3, level: 0 },
        { magnet: true, turn: null, lift: 0 },
      );
      if (!refused && snap !== "grid" && snap !== null && this.free(thing)) {
        this.add([thing]);
        made++;
      }
    }
  }

  /** Pose cet objet s'il a de l'air autour de lui */
  private put(
    piece: string,
    { x, z }: Place,
    turn: number,
    gap: number,
    scale?: number,
  ): boolean {
    const [px, pz] = [x, z].map((v) => Math.round(v * 4) / 4) as [
      number,
      number,
    ];
    const { thing, refused } = settleThing(
      this.lattice,
      piece,
      { x: px, z: pz, level: 0 },
      { magnet: false, turn, lift: 0, ...(scale ? { scale } : {}) },
    );
    const box = placed(objectOf(piece)!.box, thing);
    const around = cellsAround(box, gap);
    if (refused || !this.sketch.empty(around) || !this.free(thing)) {
      return false;
    }
    this.add([thing]);
    if (SHAPES[piece]) {
      this.sketch.claim(cellsAround(box, 0));
    }
    return true;
  }

  /** Assez de triangles, et rien sur un point de jeu */
  private free(thing: Thing): boolean {
    if (this.budget < objectOf(thing.piece)!.triangles) {
      return false;
    }
    if (!SHAPES[thing.piece]) {
      return true;
    }
    const [x0, , z0, x1, , z1] = placed(objectOf(thing.piece)!.box, thing);
    return this.points.every(({ x, z, level = 0 }) => {
      const near = Math.hypot(
        Math.max(x0 - x, 0, x - x1),
        Math.max(z0 - z, 0, z - z1),
      );
      return level < 0 || near > CLEAR.point;
    });
  }

  private add(things: readonly Thing[]): void {
    for (const { piece } of things) {
      this.budget -= objectOf(piece)!.triangles;
    }
    const all = [...(this.plan.things ?? []), ...things.map(plain)];
    this.plan = { ...this.plan, things: all };
    this.lattice = refilled(this.lattice, all);
  }
}

const cellsAround = ([x0, , z0, x1, , z1]: Box, gap: number): Rect => {
  const [x, z] = [Math.floor(x0 - gap), Math.floor(z0 - gap)];
  return { x, z, w: Math.ceil(x1 + gap) - x, d: Math.ceil(z1 + gap) - z };
};
