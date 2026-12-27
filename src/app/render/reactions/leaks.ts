import {
  BoxGeometry,
  CircleGeometry,
  Color,
  Group,
  MeshBasicMaterial,
  Vector3,
} from "three/webgpu";
import type { Reactive } from "../../craft/reactions";
import { type Cage, FREE, keep, nowhere } from "./cage";
import { Pool } from "./pool";
import type { Hurt, Reaction } from "./reaction";

/** Elle coule autant de temps (s) */
export const LEAK = 6;
/** Des jets à la fois, et des gouttes à chacun */
const JETS = 3;
const DROPS = 56;
/** Son bruit dure un peu plus que cela : il se rejoue par-dessus lui-même (s) */
const HUSH = 0.7;
/** Une goutte toutes les (s) */
const EVERY = 0.0125;
const GRAVITY = 9;
/** Le jet, à pleine pression puis à la fin (m/s) */
const FAST = 1.7;
const SLOW = 0.35;
/** La flaque : son rayon au plus (m), et ce qu'elle met à sécher (s) */
const POOL = { wide: 0.62, dry: 5 } as const;
/** Du vert sombre au blanc : l'eau du décor (water.ts) */
const WATER = ["#e4f7ff", "#9fd6e8", "#5fa6c2", "#9fd6e8"].map(
  (tone) => new Color(tone),
);
const AHEAD = new Vector3(0, 0, 1);

interface Drop {
  readonly at: Vector3;
  readonly speed: Vector3;
  /** Elle tombe encore */
  live: boolean;
}

interface Jet {
  readonly hole: Vector3;
  readonly out: Vector3;
  readonly light: Color;
  readonly drops: readonly Drop[];
  /** Le sol où elle tombe (m) */
  floor: number;
  cage: Cage;
  /** Son rang, et ce qu'il reste avant de le refaire entendre (s) */
  at: number;
  hush: number;
  left: number;
  since: number;
  next: number;
  /** Ce qui est tombé : le milieu de la flaque, et son rayon */
  readonly pool: Vector3;
  wide: number;
  dry: number;
}

/** Les fontaines percées : un filet d'eau sort du trou, faiblit, et laisse une flaque */
export class Leaks implements Reaction {
  readonly root = new Group();
  private readonly drops = new Pool(
    new BoxGeometry(0.016, 0.016, 1),
    new MeshBasicMaterial(),
    JETS * DROPS,
  );
  private readonly pools = new Pool(
    new CircleGeometry(1, 9).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      ...{ transparent: true, opacity: 0.5, depthWrite: false },
    }),
    JETS,
  );
  private readonly jets: readonly Jet[] = Array.from({ length: JETS }, () => ({
    ...{ hole: new Vector3(), out: new Vector3(), pool: new Vector3() },
    ...{ light: new Color(), at: 0, floor: 0, left: 0, since: 0, next: 0 },
    ...{ hush: 0, wide: 0, dry: 0, cage: FREE },
    drops: Array.from({ length: DROPS }, () => ({
      ...{ at: new Vector3(), speed: new Vector3(), live: false },
    })),
  }));
  private readonly color = new Color();
  private readonly ahead = new Vector3();
  private last = 0;

  /** `onFlow` : elle coule, à refaire entendre ; `force` : de 1, à plein, à 0 */
  constructor(
    private readonly all: readonly Reactive[],
    private readonly onFlow: (at: number, force: number) => void,
    private readonly walls = nowhere,
  ) {
    this.root.add(this.drops.mesh, this.pools.mesh);
  }

  /** Combien coulent */
  get running(): number {
    return this.jets.filter(({ left }) => left > 0).length;
  }

  start(at: number, { x, y, z, nx, ny, nz, light }: Hurt): boolean {
    // (un jet au repos, sinon le plus vieux)
    const rest = this.jets.findIndex(({ left, dry }) => left <= 0 && dry <= 0);
    const k = rest < 0 ? (this.last + 1) % JETS : rest;
    const jet = this.jets[k]!;
    this.last = k;
    this.empty(k);
    jet.hole.set(x, y, z);
    // (percée par le dessus, elle coule quand même sur le côté)
    jet.out.set(nx, Math.min(0.2, ny), nz).normalize();
    jet.light.copy(light);
    jet.cage = this.walls(x + nx * 0.05, y, z + nz * 0.05);
    const floor = this.all[at]!.y;
    Object.assign(jet, { at, floor, left: LEAK, since: 0, hush: 0 });
    this.pools.tint(k, this.color.copy(WATER[2]!).multiply(light));
    return true;
  }

  update(dt: number): void {
    let [falling, wet] = [false, false];
    for (let k = 0; k < JETS; k++) {
      const jet = this.jets[k]!;
      if (jet.left > 0) {
        this.pour(jet, dt);
      }
      falling = this.fall(jet, k, dt) || falling;
      wet = this.spread(jet, k, dt) || wet;
    }
    this.drops.show(falling);
    this.pools.show(wet);
  }

  clear(): void {
    this.jets.forEach((_, k) => this.empty(k));
  }

  private empty(k: number): void {
    const jet = this.jets[k]!;
    Object.assign(jet, { left: 0, wide: 0, dry: 0 });
    jet.drops.forEach((drop, i) => {
      drop.live = false;
      this.drops.hide(k * DROPS + i);
    });
    this.pools.hide(k);
  }

  /** Lâche ses gouttes, de moins en moins vite */
  private pour(jet: Jet, dt: number): void {
    jet.left -= dt;
    jet.since += dt;
    const force = Math.sqrt(Math.max(0, jet.left) / LEAK);
    if ((jet.hush -= dt) <= 0 && jet.left > HUSH / 2) {
      jet.hush = HUSH;
      this.onFlow(jet.at, force);
    }
    while (jet.since > EVERY) {
      jet.since -= EVERY;
      const drop = jet.drops[jet.next]!;
      jet.next = (jet.next + 1) % DROPS;
      const push = (SLOW + (FAST - SLOW) * force) * (0.94 + jitter(0.12));
      drop.live = true;
      drop.speed.copy(jet.out).multiplyScalar(push);
      drop.speed.x += jitter(0.16) - 0.08;
      drop.speed.z += jitter(0.16) - 0.08;
      // (partie entre deux images : elle a déjà fait un bout de chemin)
      drop.at.copy(jet.hole).addScaledVector(drop.speed, jet.since);
    }
  }

  private fall(jet: Jet, k: number, dt: number): boolean {
    const { pose } = this.drops;
    let some = false;
    for (let i = 0; i < DROPS; i++) {
      const drop = jet.drops[i]!;
      if (!drop.live) {
        continue;
      }
      drop.speed.y -= GRAVITY * dt;
      drop.at.addScaledVector(drop.speed, dt);
      keep(drop.at, drop.speed, jet.cage);
      if (drop.at.y <= jet.floor + 0.01) {
        this.land(jet, drop);
        this.drops.hide(k * DROPS + i);
        continue;
      }
      some = true;
      pose.position.copy(drop.at);
      // (couchée dans le sens où elle va, plus longue quand elle va vite)
      this.ahead.copy(drop.speed).normalize();
      pose.quaternion.setFromUnitVectors(AHEAD, this.ahead);
      pose.scale.set(1, 1, 0.02 + drop.speed.length() * 0.016);
      this.drops.put(k * DROPS + i);
      this.color.copy(WATER[i % WATER.length]!).multiply(jet.light);
      this.drops.tint(k * DROPS + i, this.color);
    }
    return some;
  }

  /** Elle s'étale là où tombent les gouttes */
  private land(jet: Jet, drop: Drop): void {
    drop.live = false;
    if (jet.wide === 0) {
      jet.pool.set(drop.at.x, jet.floor + 0.012, drop.at.z);
      jet.wide = 0.07;
    }
    jet.wide += (POOL.wide - jet.wide) * 0.004;
    jet.dry = POOL.dry;
  }

  /** La flaque ; elle sèche une fois l'eau finie */
  private spread(jet: Jet, k: number, dt: number): boolean {
    if (jet.dry <= 0) {
      return false;
    }
    jet.dry -= dt;
    if (jet.dry <= 0) {
      this.pools.hide(k);
      return false;
    }
    const { pose } = this.pools;
    const size = jet.wide * Math.min(1, jet.dry / (POOL.dry * 0.6));
    pose.position.copy(jet.pool);
    pose.scale.set(size, 1, size * 0.8);
    this.pools.put(k);
    return true;
  }
}

const jitter = (size: number) => Math.random() * size;
