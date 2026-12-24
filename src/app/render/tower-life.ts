import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  type Material,
  Mesh,
  MeshBasicNodeMaterial,
  Object3D,
} from "three/webgpu";
import { attribute, positionLocal, time, vec3 } from "three/tsl";
import type { Fighter } from "../sim/fighter";
import { createRng } from "../sim/rng";

/** Les objets qui bougent, dans le .glb (voir `movers`, design/tower/things.py) */
export const MOVERS = [
  ...(["train", "wagon", "mobile", "disco", "fish"] as const),
  ...(["nacelle", "hook", "pigeon", "beak", "jib"] as const),
] as const;
export type Movers = Record<(typeof MOVERS)[number], Mesh>;

/** Le petit train : milieu, rayon (m), allure (rad/s), et l'écart entre deux wagons (rad) */
const RAILS = { x: -4.6, z: -0.6, r: 1.66, pace: 0.62, gap: 0.25 } as const;
const WAGONS = 3;
/** L'aquarium du chef de service : milieu, et place pour nager (m) */
const TANK = { x: 14.9, y: 4.72, z: -14.27, wide: 0.72, deep: 0.13 } as const;
const FISH = 4;
/** Où les pigeons se posent (x, y, z), et vers où ils s'envolent */
const PERCHES = [
  ...([
    [0.9, 8.05, -14.95, 0, -1],
    [1.5, 8.05, -14.95, 0, -1],
    [6.9, 8.05, -14.95, 0, -1],
    [7.6, 8.05, 14.95, 0, 1],
    [12.2, 8.05, 14.95, 0, 1],
    [19.95, 8.05, -8.2, 1, 0],
    [19.95, 8.05, 12.6, 1, 0],
  ] as const),
] as const;
/** Ils s'effraient à moins de `near` mètres, et reviennent après `away` secondes */
const SCARE = { near: 3.4, away: 9 } as const;
/** Les flocons : combien, et l'anneau où ils tombent autour de la tour (m) */
const SNOW = { count: 1900, out: 10, low: -9, high: 19, size: 0.035 } as const;

/** Les morceaux du décor d'où l'on voit chaque chose (render/tower-chunks.ts) */
const bits = (...chunks: number[]) =>
  chunks.reduce((mask, n) => mask | (1 << n), 0);
export const TRAIN = bits(4);
const SEEN = {
  ...{ train: TRAIN, mobile: bits(16), disco: bits(5), fish: bits(8) },
  ...{ nacelle: bits(4, 10, 11, 16), hook: bits(11, 17) },
  ...{ pigeons: bits(13, 14, 16, 17) },
} as const;

/** Où en est un pigeon, `since` secondes après son envol : 0 posé, 1 au plus loin */
export function flight(since: number): number {
  const { away } = SCARE;
  if (since >= away) {
    return 0;
  }
  // (un départ en trombe, un retour en planant)
  const leave = Math.min(1, since / 1.6);
  const back = Math.min(1, (away - since) / 2.6);
  const t = Math.min(leave, back);
  return t * t * (3 - 2 * t);
}

/** Ce qui bouge dans la tour, et n'arrête aucune balle */
export class TowerLife {
  readonly root = new Group();
  private readonly train = new Group();
  private readonly wagons: InstancedMesh;
  private readonly fish: InstancedMesh;
  private readonly pigeons: InstancedMesh;
  private readonly beaks: InstancedMesh;
  private readonly flying = new Group();
  private readonly pose = new Object3D();
  /** Depuis quand chaque pigeon s'est envolé (s) */
  private readonly since = PERCHES.map((): number => SCARE.away);
  /** L'échelle des maillages du .glb (voir `slim`, tower.py) */
  private readonly unit: number;

  constructor(
    private readonly movers: Movers,
    material: Material,
  ) {
    MOVERS.forEach((name) => (movers[name].material = material));
    this.unit = movers.wagon.scale.x;
    const many = (mesh: Mesh, count: number) => {
      const copy = new InstancedMesh(mesh.geometry, material, count);
      copy.frustumCulled = false;
      return copy;
    };
    this.wagons = many(movers.wagon, WAGONS);
    this.fish = many(movers.fish, FISH);
    this.pigeons = many(movers.pigeon, PERCHES.length);
    this.beaks = many(movers.beak, PERCHES.length);
    this.train.add(movers.train, this.wagons);
    this.flying.add(this.pigeons, this.beaks);
    const { mobile, disco, nacelle, hook, jib } = movers;
    mobile.position.set(0, 9.75, 0);
    disco.position.set(17.1, 2.75, 8.4);
    hook.position.set(13.3, 10.06, 9.2);
    jib.position.set(44, 33.5, -36);
    this.root.add(this.train, this.fish, this.flying, snowfall());
    this.root.add(mobile, disco, nacelle, hook, jib);
  }

  /** `seen` : un bit par morceau du décor visible d'ici */
  update(
    now: number,
    dt: number,
    seen: number,
    fighters: readonly Fighter[],
  ): void {
    const { mobile, disco, nacelle, hook, jib } = this.movers;
    const show = (object: Object3D, mask: number) =>
      (object.visible = (seen & mask) !== 0);
    if (show(this.train, SEEN.train)) {
      this.circle(now);
    }
    if (show(mobile, SEEN.mobile)) {
      mobile.rotation.set(0, now * 0.22, Math.sin(now * 0.7) * 0.02);
    }
    if (show(disco, SEEN.disco)) {
      disco.rotation.y = now * 0.8;
    }
    if (show(this.fish, SEEN.fish)) {
      this.swim(now);
    }
    if (show(nacelle, SEEN.nacelle)) {
      // (il monte, il s'arrête, il redescend : il est en pause)
      const ride = Math.min(1, Math.max(0, Math.sin(now * 0.09) * 0.8 + 0.5));
      nacelle.position.set(3.6, 0.5 + ride * 7, 15.75);
      nacelle.rotation.z = Math.sin(now * 0.8) * 0.012;
    }
    if (show(hook, SEEN.hook)) {
      hook.rotation.set(Math.sin(now * 1.7) * 0.07, 0, Math.sin(now * 1.3) / 8);
    }
    jib.rotation.y = -2.2 + Math.sin(now * 0.05) * 0.9;
    this.scare(dt, fighters);
    if (show(this.flying, SEEN.pigeons)) {
      this.flock(now);
    }
  }

  private place(mesh: InstancedMesh, i: number, scale = 1): void {
    this.pose.scale.setScalar(this.unit * scale);
    this.pose.updateMatrix();
    mesh.setMatrixAt(i, this.pose.matrix);
  }

  private circle(now: number): void {
    const { pose, wagons, movers } = this;
    const { x, z, r, pace, gap } = RAILS;
    const spot = (object: Object3D, i: number) => {
      const a = now * pace - i * gap;
      const shake = Math.sin(now * 23 + i * 2) * 0.003;
      object.position.set(x + Math.cos(a) * r, shake, z + Math.sin(a) * r);
      object.rotation.y = -a;
    };
    spot(movers.train, 0);
    for (let i = 0; i < WAGONS; i++) {
      spot(pose, i + 1);
      this.place(wagons, i);
    }
    wagons.instanceMatrix.needsUpdate = true;
  }

  private swim(now: number): void {
    const { pose, fish } = this;
    for (let i = 0; i < FISH; i++) {
      const a = now * (0.5 + i * 0.09) * (i % 2 ? -1 : 1) + i * 1.9;
      const way = i % 2 ? -1 : 1;
      const wide = TANK.wide - i * 0.08;
      pose.position.set(
        TANK.x + Math.cos(a) * wide,
        TANK.y - 0.12 + i * 0.09 + Math.sin(now * 0.7 + i) * 0.04,
        TANK.z + Math.sin(a) * TANK.deep,
      );
      const [vx, vz] = [-Math.sin(a) * wide * way, Math.cos(a) * TANK.deep];
      const wag = Math.sin(now * 9 + i) * 0.18;
      pose.rotation.set(0, Math.atan2(vx, vz * way) + wag, 0);
      this.place(fish, i, 1.25 - i * 0.12);
    }
    fish.instanceMatrix.needsUpdate = true;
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

  private flock(now: number): void {
    const { pose, pigeons, beaks } = this;
    PERCHES.forEach(([x, y, z, outX, outZ], i) => {
      const high = flight(this.since[i]!);
      const glide = high * 13;
      const at = this.since[i]! * 1.1 + i;
      pose.position.set(
        x + outX * glide + Math.sin(at) * high * 4 * Math.abs(outZ),
        y + high * 4 + Math.sin(now * 19 + i) * 0.05 * Math.min(1, high * 9),
        z + outZ * glide + Math.sin(at) * high * 4 * Math.abs(outX),
      );
      const home = Math.atan2(-outX, -outZ) + Math.sin(i * 7) * 0.9;
      const turn = high > 0 ? Math.atan2(outX, outZ) : home;
      const wings = high > 0 ? Math.sin(now * 26 + i) * 0.5 : 0;
      pose.rotation.set(high > 0 ? -0.25 : 0, turn, wings, "YXZ");
      this.place(pigeons, i);
      // La tête : un coup d'œil sec, puis un autre
      const beat = Math.floor(now * 1.6 + i * 0.7);
      const nod = high > 0 ? 0 : Math.sin(beat * 12.9 + i) * 0.9;
      pose.translateY(0.17).translateZ(0.1);
      pose.rotation.y += nod;
      this.place(beaks, i);
    });
    pigeons.instanceMatrix.needsUpdate = true;
    beaks.instanceMatrix.needsUpdate = true;
  }
}

/** Il neige sur la ville : un anneau de flocons, un seul maillage que la carte graphique anime */
function snowfall(): Mesh {
  const rng = createRng(2412);
  const { count, out, low, high, size } = SNOW;
  const [corners, seeds]: [number[], number[]] = [[], []];
  for (let i = 0; i < count; i++) {
    // (jamais dedans : chaque flocon tombe devant l'une des quatre façades)
    const long = rng() < 0.55;
    const side = rng() < 0.5 ? -1 : 1;
    const away = 0.9 + rng() * out;
    const along = (rng() * 2 - 1) * (long ? 20 + out : 16);
    const [x, z] = long
      ? [along, side * (15 + away)]
      : [side * (20 + away), along];
    const s = size * (0.7 + rng() * 0.8);
    for (const [a, b] of [
      ...([
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ] as const),
    ]) {
      corners.push(long ? a * s : 0, b * s, long ? 0 : a * s);
      seeds.push(x, i / count, z);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(corners, 3));
  geometry.setAttribute("home", new Float32BufferAttribute(seeds, 3));
  const material = new MeshBasicNodeMaterial({ side: 2 });
  const home = attribute<"vec3">("home", "vec3");
  const span = high - low;
  const pace = home.x.mul(7.3).fract().mul(0.5).add(0.9);
  const start = home.y.mul(977.13).fract().mul(span);
  const fall = start.sub(time.mul(pace)).mod(span).add(low);
  const drift = time.mul(0.8).add(home.y.mul(400)).sin().mul(0.4);
  material.positionNode = positionLocal.add(
    vec3(home.x.add(drift), fall, home.z.add(drift.mul(0.5))),
  );
  material.colorNode = vec3(0.62, 0.68, 0.85);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
