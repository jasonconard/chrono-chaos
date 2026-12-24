import {
  Group,
  InstancedMesh,
  type Material,
  type Matrix4,
  type Mesh,
  Object3D,
} from "three/webgpu";
import type { Fighter } from "../sim/fighter";
import { SCARE, flight } from "./scare";

/** Les objets qui bougent, dans le .glb (voir `movers`, design/alley/things.py) */
export const MOVERS = [
  ...(["cat", "head", "tail", "rat", "pigeon", "beak", "zep"] as const),
  ...(["fan", "drum", "pendulum", "engine", "whirl", "sheet"] as const),
  "bulb",
] as const;
export type Movers = Record<(typeof MOVERS)[number], Mesh>;

type Spot = readonly [x: number, y: number, z: number, turn: number];
/** Les chats du quartier, assis là d'où l'on voit tout ; ils vous suivent des yeux */
export const CATS: readonly Spot[] = [
  [-18.5, 1.1, -8.1, 1.4],
  [-20.5, 1.1, 22.1, 2.6],
  [-26.9, 4.65, -5.2, 0.2],
  [-2.7, 1.68, 2, 0.6],
  [-9.2, 8.45, 5.2, 3.1],
  [20.4, 1.1, -20.5, 0.4],
  [27.5, 1.1, 16.6, -1.6],
  [16.4, 4.65, 5.2, 3.1],
  [-24.7, 1.3, 10.3, 0.8],
  [-12, 4.39, 17.5, 2.2],
] as const;
/** Une course de rat, de trou en trou : d'où, vers où */
const RUNS = [
  [-18.7, -16.8, -18.7, -10.2],
  [-14.3, 6.8, -14.3, 11.2],
  [-14, -22.7, -22.4, -22.7],
  [23.3, -10, 23.3, -7.3],
  [27.7, 9.4, 27.7, 15.2],
  [-13.2, 22.7, -17.8, 22.7],
] as const;
/** Où les pigeons se posent, et de quel côté ils s'envolent */
export const PERCHES = [
  ...([
    [-31, 5.22, -15.8, 0, 1],
    [-30.3, 5.22, -15.8, 0, 1],
    [-28.4, 4.65, -5.2, 0, 1],
    [-6, 8.45, 18.8, 0, 1],
    [-0.2, 8.45, 7, 1, 0],
    [-0.2, 8.45, 7.5, 1, 0],
    [-20.5, 8.45, 5.2, 0, -1],
    [12.6, 7.5, 6.78, 0, -1],
    [15.2, 7.5, 6.78, 0, -1],
    [23.8, 4.65, 8, 1, 0],
  ] as const),
] as const;
const FANS = [
  ...([
    [15.2, 3.2, 14.3],
    [19.2, 3.2, 14.1],
    [-24.6, 3.2, 7],
    [-4.7, 3.2, 7],
  ] as const),
] as const;
/** Les hublots des lessiveuses : la rangée du mur, puis les deux faces de celle du milieu */
const DRUMS: readonly Spot[] = Array.from({ length: 4 }, (_, i) => [
  [-30.468, 0.69, 7.75 + i * 1.1, Math.PI / 2] as const,
  [-27.875 + i * 1.05, 0.675, 9.768, Math.PI] as const,
  [-27.875 + i * 1.05, 0.675, 10.932, 0] as const,
]).flat();
const WHIRLS = [
  ...([
    [-29.8, 4.08, -6.4],
    [-12.4, 7.88, 17.6],
    [-1.5, 7.88, 12],
    [-30, 7.88, 13.8],
    [-20, 7.88, 14.6],
    [9.4, 4.08, 17.4],
    [22.4, 4.08, 17],
  ] as const),
] as const;
/** Les journaux que le vent promène dans la grande rue */
const SHEETS = 5;
/** L'enseigne du cinéma : son cadre, où court la chenille d'ampoules */
const SIGN = { x: 29.5, y: 5.15, z: -4.76, wide: 4.3, high: 2.1 } as const;
const BULBS = 24;
/** Le dirigeable tourne loin au-dessus des toits (m, rad/s) */
const ORBIT = { x: -4, z: 4, r: 74, y: 41, pace: 0.021 } as const;

/** Où l'on est d'un aller-retour (0 à 1), avec un arrêt à chaque bout ; `way` : le sens */
export function dash(at: number, rest: number): { t: number; way: 1 | -1 } {
  const lap = ((at % 2) + 2) % 2;
  const way = lap < 1 ? 1 : -1;
  const run = Math.min(1, (lap % 1) / (1 - rest));
  return { t: way > 0 ? run : 1 - run, way };
}

/** De combien une tête tourne pour regarder quelqu'un : jamais jusque dans son dos */
export function glance(dx: number, dz: number, turn: number): number {
  const free = Math.atan2(dx, dz) - turn;
  const near = Math.atan2(Math.sin(free), Math.cos(free));
  return Math.max(-1.35, Math.min(1.35, near));
}

/** Ce qui vit à Bourbon Alley, et n'arrête aucune balle */
export class AlleyLife {
  readonly root = new Group();
  private readonly pose = new Object3D();
  private readonly many: Record<
    Exclude<keyof Movers, "zep" | "pendulum" | "engine">,
    InstancedMesh
  >;
  /** Le .glb range chaque maillage dans sa boîte (design/alley/pack.py) : comment l'en sortir */
  private readonly boxes: Record<string, Matrix4> = {};
  private readonly zep = new Group();
  private readonly pendulum = new Group();
  private readonly engine = new Group();
  private readonly since = PERCHES.map((): number => SCARE.away);
  /** Où regarde chaque chat (rad) */
  private readonly gaze = CATS.map(() => 0);
  private time = 0;

  constructor(movers: Movers, material: Material) {
    for (const name of MOVERS) {
      movers[name].updateMatrix();
      this.boxes[name] = movers[name].matrix.clone();
      movers[name].material = material;
    }
    const copies = (name: keyof Movers, count: number) => {
      const mesh = new InstancedMesh(movers[name].geometry, material, count);
      mesh.frustumCulled = false;
      this.root.add(mesh);
      return mesh;
    };
    this.many = {
      ...{ cat: copies("cat", CATS.length), head: copies("head", CATS.length) },
      ...{ tail: copies("tail", CATS.length), rat: copies("rat", RUNS.length) },
      pigeon: copies("pigeon", PERCHES.length),
      beak: copies("beak", PERCHES.length),
      fan: copies("fan", FANS.length),
      drum: copies("drum", DRUMS.length),
      whirl: copies("whirl", WHIRLS.length),
      sheet: copies("sheet", SHEETS),
      bulb: copies("bulb", BULBS),
    };
    const { zep, pendulum, engine } = this;
    zep.add(movers.zep);
    pendulum.add(movers.pendulum);
    engine.add(movers.engine);
    this.root.add(zep, pendulum, engine);
    pendulum.position.set(-7, 1.42, 11.86);
    pendulum.rotation.y = Math.PI;
    engine.position.set(17, 4.05, -13.4);
    CATS.forEach(([x, y, z, turn], i) => {
      this.pose.position.set(x, y, z);
      this.pose.rotation.set(0, turn, 0);
      this.place("cat", i);
    });
  }

  update(dt: number, eye: Object3D, fighters: readonly Fighter[]): void {
    this.time += dt;
    const { zep, pendulum, engine, many, time } = this;
    const { x, y, z } = eye.position;
    /** Une boîte d'où l'on peut voir ces choses ; ailleurs, on ne les dessine pas */
    const within = (x0: number, x1: number, z0: number, z1: number) =>
      x > x0 && x < x1 && z > z0 && z < z1;
    const hotel = within(-18, 6, 1, 20) && y < 4;
    const laundry = within(-32, -13, -4, 20) && y < 5;
    many.fan.visible = hotel || laundry || within(6, 28, 3, 21);
    many.drum.visible = laundry;
    pendulum.visible = hotel;
    engine.visible = within(2, 24, -23, 5);
    many.bulb.visible = z > -6;
    this.cats(x, z, dt);
    this.rats();
    this.spin();
    this.blow();
    this.chase();
    this.scare(dt, fighters);
    this.flock();
    pendulum.rotation.z = Math.sin(time * Math.PI) * 0.13;
    engine.rotation.set(
      Math.sin(time * 1.1) * 0.05,
      Math.sin(time * 0.31) * 0.5,
      Math.sin(time * 0.9) * 0.04,
    );
    const around = time * ORBIT.pace + 2.2;
    zep.position.set(
      ORBIT.x + Math.cos(around) * ORBIT.r,
      ORBIT.y + Math.sin(time * 0.13) * 1.6,
      ORBIT.z + Math.sin(around) * ORBIT.r,
    );
    zep.rotation.y = -around - Math.PI / 2;
  }

  private place(name: keyof AlleyLife["many"], i: number, scale = 1): void {
    const mesh = this.many[name];
    this.pose.scale.setScalar(scale);
    this.pose.updateMatrix();
    mesh.setMatrixAt(i, this.pose.matrix.multiply(this.boxes[name]!));
    mesh.instanceMatrix.needsUpdate = true;
  }

  private cats(ex: number, ez: number, dt: number): void {
    const { pose, time, gaze } = this;
    CATS.forEach(([x, y, z, turn], i) => {
      // (il ne s'intéresse qu'à ce qui passe à portée de moustache)
      const near = Math.hypot(ex - x, ez - z) < 14;
      const idle = Math.sin(Math.floor(time * 0.4 + i) * 7.3) * 0.7;
      const goal = near ? glance(ex - x, ez - z, turn) : idle;
      gaze[i]! += (goal - gaze[i]!) * Math.min(1, dt * 5);
      pose.position.set(x, y, z);
      pose.rotation.set(0, turn, 0);
      pose.translateY(0.37).translateZ(0.06);
      pose.rotation.y += gaze[i]!;
      this.place("head", i);
      pose.position.set(x, y, z);
      pose.rotation.set(0, turn, 0);
      pose.translateY(0.05).translateZ(-0.2);
      pose.rotation.y += Math.sin(time * 1.3 + i * 2) * 0.45;
      this.place("tail", i);
    });
  }

  private rats(): void {
    const { pose, time } = this;
    RUNS.forEach(([x0, z0, x1, z1], i) => {
      const long = Math.hypot(x1 - x0, z1 - z0);
      const { t, way } = dash((time * 0.9) / long + i * 0.37, 0.55);
      const gone = t <= 0 || t >= 1;
      pose.position.set(
        x0 + (x1 - x0) * t,
        gone ? -2.5 : Math.abs(Math.sin(time * 21)) * 0.02,
        z0 + (z1 - z0) * t,
      );
      const turn = Math.atan2((x1 - x0) * way, (z1 - z0) * way);
      pose.rotation.set(0, turn + Math.sin(time * 17 + i) * 0.12, 0);
      this.place("rat", i, 1.15);
    });
  }

  private spin(): void {
    const { pose, time, many } = this;
    if (many.fan.visible) {
      FANS.forEach(([x, y, z], i) => {
        pose.position.set(x, y, z);
        pose.rotation.set(0, time * (2.4 + i * 0.3), 0);
        this.place("fan", i);
      });
    }
    if (many.drum.visible) {
      DRUMS.forEach(([x, y, z, turn], i) => {
        pose.position.set(x, y, z);
        // (une sur quatre est en panne ; les autres hésitent, puis essorent)
        const speed = i % 4 === 3 ? 0 : 2.2 + (i % 3) * 1.6;
        const roll = time * speed + Math.sin(time * 0.6 + i) * 1.5;
        pose.rotation.set(0, turn, speed && roll, "YXZ");
        this.place("drum", i);
      });
      pose.rotation.order = "XYZ";
    }
    WHIRLS.forEach(([x, y, z], i) => {
      pose.position.set(x, y, z);
      pose.rotation.set(0, time * (1.6 + (i % 3) * 0.7), 0);
      this.place("whirl", i);
    });
  }

  /** Une rafale : chaque feuille file au ras de la chaussée, se soulève et retombe */
  private blow(): void {
    const { pose, time } = this;
    for (let i = 0; i < SHEETS; i++) {
      const along = (time * (1.1 + i * 0.17) + i * 13.7) % 62;
      const hop = Math.max(0, Math.sin(time * 0.9 + i * 2.1));
      const lift = hop * hop;
      const x = 31 - along;
      const z = Math.sin(along * 0.4 + i * 1.7) * 1.1 + (i - 2) * 0.7;
      pose.position.set(x, -0.13 + lift * (0.35 + i * 0.12), z);
      const roll = lift * Math.sin(time * 5 + i) * 0.8;
      pose.rotation.set(roll, along * 0.7, lift * 0.7);
      this.place("sheet", i);
    }
  }

  private chase(): void {
    if (!this.many.bulb.visible) {
      return;
    }
    const { pose, time } = this;
    const { x, y, z, wide, high } = SIGN;
    const step = Math.floor(time * 5);
    pose.rotation.set(0, 0, 0);
    for (let i = 0; i < BULBS; i++) {
      const at = (i / BULBS) * 2 * (wide + high);
      const [u, v] =
        at < wide
          ? [at, 0]
          : at < wide + high
            ? [wide, at - wide]
            : at < wide * 2 + high
              ? [wide * 2 + high - at, high]
              : [0, 2 * (wide + high) - at];
      pose.position.set(x - wide / 2 + u, y - high / 2 + v, z);
      this.place("bulb", i, (i + step) % 3 === 0 ? 1.15 : 0.4);
    }
  }

  private scare(dt: number, fighters: readonly Fighter[]): void {
    PERCHES.forEach(([x, y, z], i) => {
      this.since[i] = Math.min(SCARE.away, this.since[i]! + dt);
      const close = fighters.some(
        ({ alive, body }) =>
          alive &&
          Math.hypot(body.x - x, body.y + 0.8 - y, body.z - z) < SCARE.near,
      );
      if (close && this.since[i]! > SCARE.away * 0.7) {
        this.since[i] = 0;
      }
    });
  }

  private flock(): void {
    const { pose, time } = this;
    PERCHES.forEach(([x, y, z, outX, outZ], i) => {
      const high = flight(this.since[i]!);
      const at = this.since[i]! * 1.1 + i;
      const wide = Math.sin(at) * high * 4;
      pose.position.set(
        x + outX * high * 13 + wide * Math.abs(outZ),
        y + high * 5 + Math.sin(time * 19 + i) * 0.05 * Math.min(1, high * 9),
        z + outZ * high * 13 + wide * Math.abs(outX),
      );
      const home = Math.atan2(outX, outZ) + Math.sin(i * 7) * 0.9;
      const wings = high > 0 ? Math.sin(time * 26 + i) * 0.5 : 0;
      const turn = high > 0 ? Math.atan2(outX, outZ) : home;
      pose.rotation.set(high > 0 ? -0.25 : 0, turn, wings, "YXZ");
      this.place("pigeon", i);
      const beat = Math.floor(time * 1.6 + i * 0.7);
      pose.translateY(0.17).translateZ(0.1);
      pose.rotation.y += high > 0 ? 0 : Math.sin(beat * 12.9 + i) * 0.9;
      this.place("beak", i);
    });
    pose.rotation.order = "XYZ";
  }
}
