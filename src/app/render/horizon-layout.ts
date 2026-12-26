import type { Horizon } from "../craft/blueprint";
import { type Rng, createRng } from "../sim/rng";
import { avenue } from "./avenue/plan";
import type { Edges } from "./desert";
import { FAR, LEDGE, type Site, STREET } from "./horizon-site";

/** Un objet du lointain (design/horizons/), dans son repère : il regarde vers +z */
export interface Prop {
  /** Du milieu à son point le plus loin, au sol (m) */
  readonly reach: number;
  /** Son emprise au sol autour de son milieu (m) */
  readonly box: Edges;
  readonly triangles: number;
}
export type Props = ReadonlyMap<string, Prop>;

/** Un objet à sa place ; `turn` en radians */
export interface Spot {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
}

/** Tout le lointain, son sol compris : au-delà, on ne pose plus rien (triangles) */
export const LIMIT = 15_000;
/** Ce que son sol pèse au plus (horizon-ground.ts) */
const EARTH = 3_200;
const TURN = Math.PI * 2;

type Point = readonly [x: number, z: number];

/** L'emprise d'un objet posé, et ses deux directions */
interface Plot {
  readonly corners: readonly Point[];
  readonly axes: readonly Point[];
}

function plotOf({ box }: Prop, x: number, z: number, turn: number): Plot {
  const { left, right, back, front } = box;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const at = (u: number, v: number): Point => [
    x + u * cos + v * sin,
    z - u * sin + v * cos,
  ];
  return {
    corners: [
      ...[at(left, back), at(right, back), at(right, front), at(left, front)],
    ],
    axes: [
      [cos, -sin],
      [sin, cos],
    ],
  };
}

/** Une ligne droite passe-t-elle entre ces deux emprises ? */
const apart = (one: Plot, two: Plot): boolean =>
  [...one.axes, ...two.axes].some(([ax, az]) => {
    const [a, b] = [one, two].map(({ corners }) =>
      corners.map(([x, z]) => x * ax + z * az),
    );
    return (
      Math.max(...a!) < Math.min(...b!) || Math.max(...b!) < Math.min(...a!)
    );
  });

/** Range les objets d'un lointain autour d'une carte, sans jamais en étirer un */
export class Planter {
  readonly spots: Spot[] = [];
  readonly rng: Rng;
  private weight = EARTH;
  private last = "";
  private readonly taken: {
    readonly x: number;
    readonly z: number;
    readonly reach: number;
    readonly plot: Plot;
  }[] = [];

  constructor(
    readonly site: Site,
    private readonly props: Props,
    seed: number,
  ) {
    this.rng = createRng(seed);
  }

  /** Les objets dont le nom commence ainsi */
  names(start: string): readonly string[] {
    return [...this.props.keys()].filter(
      (name) => name.replace(/\d+$/, "") === start,
    );
  }

  /** L'un d'eux au hasard, jamais deux fois de suite le même */
  any(start: string): string {
    const names = this.names(start);
    const at = names.indexOf(this.last);
    const free = at < 0 ? names.length : names.length - 1;
    const pick = Math.floor(this.rng() * free);
    return (this.last = names[at >= 0 && pick >= at ? pick + 1 : pick]!);
  }

  prop(name: string): Prop {
    return this.props.get(name)!;
  }

  /** Loin de tout ce qui est déjà posé ? `near` : la part de sa taille qui compte */
  alone(x: number, z: number, reach: number, near = 1): boolean {
    return this.taken.every(
      (one) => Math.hypot(one.x - x, one.z - z) > (one.reach + reach) * near,
    );
  }

  /** Un bâtiment n'entre dans rien de ce qui est déjà posé */
  fits(name: string, x: number, z: number, turn: number): boolean {
    const { reach } = this.prop(name);
    const plot = plotOf(this.prop(name), x, z, turn);
    return this.taken.every(
      (one) =>
        Math.hypot(one.x - x, one.z - z) > one.reach + reach ||
        apart(one.plot, plot),
    );
  }

  /** Le pose s'il y a la place, à bonne distance de la carte (m) */
  build(
    name: string,
    x: number,
    z: number,
    turn: number,
    margin: number,
  ): boolean {
    const clear = this.site.clear(x, z, this.prop(name).reach, margin);
    if (!clear || !this.fits(name, x, z, turn)) {
      return false;
    }
    this.put(name, x, z, turn);
    return true;
  }

  put(name: string, x: number, z: number, turn: number, y?: number): void {
    const prop = this.prop(name);
    const { triangles, reach } = prop;
    if (this.weight + triangles <= LIMIT) {
      this.weight += triangles;
      this.taken.push({ x, z, reach, plot: plotOf(prop, x, z, turn) });
      this.spots.push({ name, x, y: y ?? this.site.ground(x, z), z, turn });
    }
  }

  /** Vers la carte, depuis ce point */
  facing(x: number, z: number): number {
    const [mx, mz] = this.site.middle;
    return Math.atan2(mx - x, mz - z);
  }

  /** Sème jusqu'à `count` objets entre ces deux distances de la carte (m) */
  sow(
    start: string,
    count: number,
    [near, far]: readonly [number, number],
    { spread = 1, grove = 0, margin = 4 } = {},
  ): void {
    const { rng, site } = this;
    for (let done = 0, tries = 0; done < count && tries < count * 8; tries++) {
      const name = this.any(start);
      const { reach } = this.prop(name);
      // (autant près que loin, à surface égale : ce qui est près compte plus)
      const gap = near + (far - near) * rng();
      const path = site.walk(gap);
      const { x, z } = path.at(rng() * path.long);
      const [mx, mz] = site.middle;
      const thick = Math.sin(x * 0.11 + 1) * Math.sin(z * 0.13 + 2);
      if (
        Math.hypot(x - mx, z - mz) < FAR &&
        thick > grove - 1 &&
        site.clear(x, z, reach, margin) &&
        this.alone(x, z, reach, spread)
      ) {
        this.put(name, x, z, rng() * TURN);
        done++;
      }
    }
  }

  /** Un cercle de grands objets autour du milieu, à cette distance (m) ; une chaîne se mêle */
  ring(start: string, count: number, far: number, loose = 0.5): void {
    const { rng, site } = this;
    const [mx, mz] = site.middle;
    for (let i = 0; i < count; i++) {
      const name = this.any(start);
      const { reach } = this.prop(name);
      const angle = (TURN * (i + rng() * loose)) / count;
      const r = far * (0.95 + 0.1 * rng());
      const [x, z] = [mx + Math.cos(angle) * r, mz + Math.sin(angle) * r];
      if (site.clear(x, z, reach, 6)) {
        this.put(name, x, z, rng() * TURN);
      }
    }
  }

  /** Le même, fait de bâtiments : chacun cherche sa place dans sa part du cercle */
  skyline(start: string, count: number, far: number): void {
    const { rng } = this;
    const [mx, mz] = this.site.middle;
    for (let i = 0; i < count; i++) {
      for (let tries = 0; tries < 6; tries++) {
        const angle = (TURN * (i + rng())) / count;
        const r = far * (0.93 + 0.14 * rng());
        const [x, z] = [mx + Math.cos(angle) * r, mz + Math.sin(angle) * r];
        if (this.build(this.any(start), x, z, rng() * TURN, 6)) {
          break;
        }
      }
    }
  }

  /** Des façades en rang, face à la carte ; `street` : la largeur de la rue qui file d'est en ouest */
  row(start: string, gap: number, street: number, joint: number): void {
    const { rng, site } = this;
    const path = site.walk(gap);
    const [mx, mz] = site.middle;
    let s = rng() * 3;
    while (s < path.long - 4) {
      const name = this.any(start);
      const { box, reach } = this.prop(name);
      const [wide, ahead] = [2 * Math.max(-box.left, box.right), box.front];
      const { x, z, out } = path.at(s + wide / 2);
      const [cx, cz] = [x + out[0] * ahead, z + out[1] * ahead];
      const [dx, dz] = [Math.abs(x - mx), Math.abs(z - mz)];
      const opens =
        (dz < street / 2 + wide / 2 && dx > dz) || s + wide > path.long;
      const turn = Math.atan2(-out[0], -out[1]);
      if (opens) {
        s += 2;
        continue;
      }
      if (
        site.clear(cx, cz, reach * 0.4, 4) &&
        Math.hypot(cx - mx, cz - mz) < FAR &&
        this.fits(name, cx, cz, turn)
      ) {
        this.put(name, cx, cz, turn);
      }
      s += wide + joint;
    }
  }
}

const PLANS: Readonly<
  Record<Exclude<Horizon, "town">, (planter: Planter) => void>
> = {
  avenue,

  /** Des sapins, un village et son église, un moulin, et deux rangs de sommets */
  castle: (p) => {
    p.ring("mont", 20, 106);
    const path = p.site.walk(30);
    // (le village au sud-est, le moulin à l'ouest, comme autour du château)
    const hearts = [
      path.at(path.long * 0.42),
      path.at(path.long * 0.16),
      path.at(path.long * 0.9),
    ];
    const heart = hearts.find(({ x, z }) =>
      p.build("eglise", x, z, p.facing(x, z) + 0.5, 12),
    );
    if (heart) {
      const { x, z } = heart;
      for (let i = 0, k = 0; k < 13 && i < 90; i++) {
        const [a, r] = [p.rng() * TURN, 7 + p.rng() * 15];
        const [hx, hz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
        k += p.build(p.any("maison"), hx, hz, p.rng() * TURN, 7) ? 1 : 0;
      }
    }
    for (const part of [0.78, 0.62, 0.05]) {
      const { x, z } = path.at(path.long * part);
      if (p.build("moulin", x, z, p.facing(x, z) + 0.35, 8)) {
        break;
      }
    }
    p.sow("bloc", 26, [6, 40]);
    p.sow("sapin", 70, [7, 26], { spread: 0.75, grove: 0.75 });
    p.sow("sapin", 210, [22, 72], { spread: 0.62, grove: 0.7 });
  },

  /** Un cirque de tables de roche, des aiguilles, et une arche */
  planet: (p) => {
    p.ring("table", 17, 108, 0.7);
    const path = p.site.walk(27);
    for (const part of [0.07, 0.3, 0.57, 0.82]) {
      const { x, z } = path.at(path.long * part);
      if (p.build("arche", x, z, p.facing(x, z) + 0.3, 6)) {
        break;
      }
    }
    const small = p.names("table").slice(0, 4);
    for (const [gap, step] of [
      [30, 31],
      [52, 44],
    ] as const) {
      const round = p.site.walk(gap);
      for (let s = p.rng() * step; s < round.long; s += step) {
        const { x, z } = round.at(s + p.rng() * step * 0.4);
        const name = small[Math.floor(p.rng() * small.length)]!;
        const { reach } = p.prop(name);
        if (p.site.clear(x, z, reach, 7) && p.alone(x, z, reach, 0.9)) {
          p.put(name, x, z, p.rng() * TURN);
        }
      }
    }
    p.sow("aiguille", 26, [12, 60], { margin: 6 });
    p.sow("bloc", 44, [5, 40]);
  },

  /** Une avenue qui fait le tour, des immeubles de brique, et les gratte-ciel derrière */
  alley: (p) => {
    const { site } = p;
    p.row("immeuble", 9, 11, 0.4);
    p.row("immeuble", 33, 11, 1.6);
    // (deux tours ferment la rue, à chaque bout)
    const [mx, mz] = site.middle;
    for (const [x, z] of [
      ...([
        [102, 11],
        [102, -12],
        [-102, 12],
        [-102, -11],
      ] as const),
    ]) {
      p.build(p.any("tour"), mx + x, mz + z, 0, 6);
    }
    p.skyline("tour", 26, 88);
    p.skyline("tour", 24, 108);
    p.row("immeuble", 56, 11, 5);
    const curb = site.walk(8.2);
    const lane = site.walk(4.6);
    const near = (x: number, z: number) => site.clear(x, z, 0.5, 2);
    for (let s = 3; s < curb.long; s += 15) {
      const { x, z, out } = curb.at(s);
      if (near(x, z)) {
        p.put("lampadaire", x, z, Math.atan2(-out[0], -out[1]));
      }
    }
    for (let s = 6; s < lane.long; s += 5) {
      const { x, z, out } = lane.at(s);
      if (near(x, z)) {
        p.put("ligne", x, z, Math.atan2(-out[0], -out[1]));
      }
    }
    for (let i = 0; i < 9; i++) {
      const { x, z, out } = curb.at(
        (curb.long * (i + 0.2 + 0.6 * p.rng())) / 9,
      );
      const [cx, cz] = [x - out[0] * 1.4, z - out[1] * 1.4];
      if (near(cx, cz) && site.gap(cx, cz) > 5) {
        p.put(p.any("auto"), cx, cz, Math.atan2(-out[0], -out[1]));
      }
    }
  },

  /** La ville sous le toit : un pâté tous les 28 m, plus haut au loin */
  tower: (p) => {
    const { site, rng } = p;
    const [mx, mz] = site.middle;
    const size = 28;
    const signs = [...p.names("enseigne")];
    const blocks: { x: number; z: number; gap: number }[] = [];
    for (let i = -4; i <= 4; i++) {
      for (let j = -4; j <= 4; j++) {
        const [x, z] = [mx + i * size, mz + j * size];
        p.put("rue", x, z, 0, STREET);
        blocks.push({ x, z, gap: site.gap(x, z) });
      }
    }
    blocks.sort((a, b) => a.gap - b.gap);
    let crane = false;
    for (const { x, z, gap } of blocks) {
      const far = Math.hypot(x - mx, z - mz);
      if (gap < LEDGE + 14 || far > FAR + 6) {
        continue;
      }
      const inward = Math.round(p.facing(x, z) / (Math.PI / 2)) * (Math.PI / 2);
      const straight =
        Math.min(Math.abs(x - mx), Math.abs(z - mz)) < size * 1.5;
      if (gap < 62 && gap > 20 && straight && signs.length > 0) {
        p.put(signs.shift()!, x, z, inward, STREET);
      } else if (!crane && gap > 26) {
        crane = true;
        p.put("grue", x, z, inward + 0.4, STREET);
      } else {
        const tall = far > 84 ? rng() < 0.62 : rng() < 0.14;
        const name = p.any(tall ? "haut" : rng() < 0.6 ? "mi" : "bas");
        const turn = Math.floor(rng() * 4) * (Math.PI / 2);
        const off = tall ? 0 : 3;
        p.put(name, x + (rng() - 0.5) * off, z + (rng() - 0.5) * off, turn);
      }
    }
  },

  /** Un bois mort où restent des sapins et des chênes, et sa lisière */
  manor: (p) => {
    p.ring("lisiere", 27, 104, 0.3);
    const path = p.site.walk(24);
    for (const part of [0.2, 0.7, 0.45, 0.95]) {
      const { x, z } = path.at(path.long * part);
      if (p.build("chapelle", x, z, p.facing(x, z) + 0.6, 6)) {
        break;
      }
    }
    p.sow("arbre", 30, [5, 34], { spread: 0.8 });
    p.sow("chene", 15, [8, 42], { spread: 0.8 });
    p.sow("buisson", 46, [4, 34], { spread: 0.7, margin: 3 });
    p.sow("sapin", 150, [13, 66], { spread: 0.7, grove: 0.55 });
  },
};

/** Où va chaque objet du lointain, pour cette carte : toujours pareil pour les mêmes bords */
export function layOut(site: Site, props: Props): readonly Spot[] {
  if (site.era === "town") {
    return [];
  }
  const planter = new Planter(site, props, 17);
  PLANS[site.era](planter);
  return planter.spots;
}
