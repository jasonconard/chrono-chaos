import type { Fighter } from "../sim/fighter";
import { castRay } from "../sim/ray";
import type { Block } from "../sim/room";
import { WeaponDef, areaOf } from "../sim/weapon";
import { timely } from "../sim/quests";
import { knockout, settled } from "../sim/score";
import { ShotHit, World, WorldEvent, sightOf } from "../sim/world";

interface Point {
  x: number;
  y: number;
  z: number;
}

type Wound = Extract<WorldEvent, { type: "hurt" }>;

/** Un coup mortel : qui, avec quoi, d'où et jusqu'où */
export interface Blow {
  readonly by: Fighter;
  readonly who: Fighter;
  readonly def: WeaponDef;
  readonly from: Point;
  readonly to: Point;
  readonly wound: Wound;
  /** Le tir et la blessure, à montrer de nouveau */
  readonly events: readonly WorldEvent[];
}

interface Trail {
  readonly def: WeaponDef;
  readonly from: Point;
  readonly hit: ShotHit | null;
  readonly event: WorldEvent;
}

/** Devant l'œil, à la hauteur du canon */
function muzzle(by: Fighter): Point {
  const { x, y, z, dx, dy, dz } = sightOf(by);
  return { x: x + dx * 0.6, y: y - 0.12 + dy * 0.6, z: z + dz * 0.6 };
}

/** Une explosion blesse aussi sans toucher */
const caused = ({ hit, def }: Trail, who: Fighter): boolean =>
  hit?.fighter === who || areaOf(def) > 0;

function tell(wound: Wound, trail: Trail | undefined): Blow {
  const { by, who } = wound;
  const { x, y, z } = who.body;
  const cause = trail && caused(trail, who) ? trail : null;
  const at = cause?.hit;
  return {
    ...{ by, who, wound, def: cause?.def ?? by.weapon.def },
    from: cause?.from ?? muzzle(by),
    to: at ? { x: at.x, y: at.y, z: at.z } : { x, y: y + 1.2, z },
    events: cause ? [cause.event, wound] : [wound],
  };
}

/** Suit les tirs, pour savoir raconter le dernier */
export class BlowWatch {
  private last: Blow | null = null;
  private fallen: Fighter | null = null;
  private readonly trails = new Map<Fighter, Trail>();
  /** D'où sont parties les flèches encore en vol */
  private readonly starts = new Map<string, Point>();

  hear(event: WorldEvent): void {
    if (event.type === "shot") {
      const { by, hit } = event;
      const { def } = by.weapon;
      this.follow(by, { def, from: muzzle(by), hit, event });
    } else if (event.type === "loose") {
      this.starts.set(`${event.by.id} ${event.arrow.id}`, muzzle(event.by));
    } else if (event.type === "bounce") {
      // (la suite du vol part du mur : le ralenti ne le traverse pas)
      const { by, arrow, x, y, z } = event;
      const key = `${by.id} ${arrow.id}`;
      if (this.starts.has(key)) {
        this.starts.set(key, { x, y, z });
      }
    } else if (event.type === "strike") {
      const { by, arrow, hit } = event;
      const key = `${by.id} ${arrow.id}`;
      const from = this.starts.get(key) ?? muzzle(by);
      this.starts.delete(key);
      // (la flèche est réutilisée ensuite)
      const kept = { ...event, arrow: { ...arrow } };
      this.follow(by, { def: arrow.def, from, hit, event: kept });
    } else if (event.type === "burst" || event.type === "boom") {
      // (la grenade partie il y a deux secondes, ou la mine posée là)
      const { by, def, x, y, z } = event;
      const from = { x, y, z };
      this.follow(by, { def, from, hit: null, event: { ...event } });
    } else if (event.type === "expire" || event.type === "plunge") {
      // (tombé tout seul : ce coup-ci n'a pas de vainqueur)
      this.fallen = event.who;
      this.last = null;
    } else if (event.type === "hurt" && event.dead) {
      this.fallen = event.who;
      if (event.by !== event.who) {
        // (pas de projectile à suivre quand c'est le lustre)
        this.last =
          event.crush || event.burn || event.fall
            ? null
            : tell(event, this.trails.get(event.by));
      }
    }
  }

  private follow(by: Fighter, trail: Trail): void {
    this.trails.set(by, trail);
    const { last } = this;
    // En ligne, la victime apprend sa blessure avant le tir : c'était celui-ci
    if (last?.by === by && caused(trail, last.who)) {
      this.last = tell(last.wound, trail);
    }
  }

  /** Le coup qui a gagné la partie ; nul si elle a fini au temps */
  winner(world: World): Blow | null {
    const { last, fallen } = this;
    // (éliminé, le dernier a pu tomber tout seul : ce coup-ci n'a rien gagné)
    const fair = !knockout(world.rules.mode) || fallen === last?.who;
    const { mode } = world.rules;
    const decisive = !timely(mode) && mode !== "horde";
    return fair && decisive && settled(world) ? last : null;
  }

  clear(): void {
    this.last = this.fallen = null;
    this.trails.clear();
    this.starts.clear();
  }
}

/** Avant, un appui de trop ne passe pas le ralenti (s) */
const PATIENCE = 0.6;
/** La chute, au ralenti (s) */
const FALL = 2.4;
/** Vitesse du monde pendant la chute */
export const SLOW = 0.35;
/** Plus près, le tireur boucherait la vue : on filme de côté (m) */
const CLOSE = 3;

/** Place de la caméra autour du projectile (m) : derrière, sur le côté, au-dessus */
type Rig = readonly [back: number, side: number, up: number];

const mix = (a: Rig, b: Rig, k: number): Rig => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const smooth = (k: number) => k * k * (3 - 2 * k);
const clamp = (k: number, min: number, max: number) =>
  Math.min(max, Math.max(min, k));

/** Le film du dernier coup : où sont le projectile et la caméra à chaque instant */
export class Finale {
  /** Un projectile vole ; au corps à corps, on tourne autour du coup */
  readonly flies: boolean;
  readonly shot: Point;
  readonly eye: Point = { x: 0, y: 0, z: 0 };
  readonly aim: Point = { x: 0, y: 0, z: 0 };
  /** Le sens du coup */
  readonly way: Point;
  private time = 0;
  private done = false;
  private readonly length: number;
  private readonly flight: number;
  private readonly side: Point;
  private readonly tight: boolean;
  /** Hauteur de la courbe d'un objet lancé (m) */
  private readonly arch: number;

  constructor(
    readonly blow: Blow,
    private readonly blocks: readonly Block[],
  ) {
    const { from, to, def } = blow;
    const [x, y, z] = [to.x - from.x, to.y - from.y, to.z - from.z];
    this.length = Math.hypot(x, y, z) || 0.01;
    this.way = { x: x / this.length, y: y / this.length, z: z / this.length };
    const flat = Math.hypot(x, z);
    this.side =
      flat > 0.01 ? { x: -z / flat, y: 0, z: x / flat } : { x: 1, y: 0, z: 0 };
    this.flies = !def.melee;
    this.tight = !this.flies || this.length < CLOSE;
    this.arch =
      this.length *
      (def.flight?.fall === 0 || def.trap
        ? 0
        : areaOf(def) > 0
          ? 0.16
          : def.charge
            ? 0.03
            : 0);
    this.flight = this.flies ? clamp(1.1 + this.length * 0.05, 1.2, 2.4) : 0.9;
    this.shot = { ...from };
    this.frame();
  }

  get over(): boolean {
    return this.done || this.time >= this.flight + FALL;
  }

  get landed(): boolean {
    return this.time >= this.flight;
  }

  /** Avance ; vrai à l'instant où le coup porte */
  step(dt: number): boolean {
    const before = this.landed;
    this.time += dt;
    this.frame();
    return !before && this.landed;
  }

  skip(): void {
    this.done ||= this.time >= PATIENCE;
  }

  private frame(): void {
    const { shot, way, aim, length } = this;
    const { from, to } = this.blow;
    const k = clamp(this.time / this.flight, 0, 1);
    const e = this.flies ? smooth(k) * 0.6 + k * 0.4 : 1;
    // (il s'arrête à la surface)
    const reach = Math.max(0, length - 0.12) * e;
    const lift = this.arch * 4 * e * (1 - e);
    shot.x = from.x + way.x * reach;
    shot.y = from.y + way.y * reach + lift;
    shot.z = from.z + way.z * reach;
    const after = clamp((this.time - this.flight) / FALL, 0, 1);
    if (this.landed || !this.flies) {
      const [start, end]: readonly [Rig, Rig] = this.tight
        ? [
            [0.3, 2.9, 0.35],
            [-0.6, 3.4, 0.6],
          ]
        : [
            [2, 0.77, 0.3],
            [3.1, 2.2, 0.75],
          ];
      const turn = !this.tight
        ? smooth(Math.min(1, after * 2.2))
        : this.landed
          ? 0.25 + after * 0.75
          : k * 0.25;
      Object.assign(aim, to);
      // (on suit la chute)
      aim.y -= Math.min(0.75, to.y - this.blow.who.body.y) * smooth(after);
      this.place(mix(start, end, turn));
      return;
    }
    // D'abord collée au projectile, puis à sa hauteur, enfin derrière lui
    const scale = this.tight ? 0.6 : 1;
    const pass = Math.sin(Math.PI * e);
    const ahead = (0.08 + 0.6 * e * (1 - e)) * scale;
    aim.x = shot.x + way.x * ahead;
    aim.y = shot.y + way.y * ahead;
    aim.z = shot.z + way.z * ahead;
    this.place([
      (0.4 + 1.5 * e * e - 0.75 * pass) * scale + ahead,
      (0.22 + 0.4 * pass + 0.55 * e * e) * scale,
      (0.06 + 0.24 * e * e) * scale,
    ]);
  }

  /** Pose la caméra autour du point visé, en deçà des murs */
  private place([back, across, up]: Rig): void {
    const { aim, eye, way, side } = this;
    const dx = -way.x * back + side.x * across;
    const dy = -way.y * back + up;
    const dz = -way.z * back + side.z * across;
    const far = Math.hypot(dx, dy, dz);
    const ray = { ...aim, dx: dx / far, dy: dy / far, dz: dz / far };
    const wall = castRay(ray, this.blocks, [], far + 0.2);
    const k = wall ? Math.max(0.12, wall.t - 0.2) : far;
    eye.x = aim.x + ray.dx * k;
    eye.y = aim.y + ray.dy * k;
    eye.z = aim.z + ray.dz * k;
  }
}
