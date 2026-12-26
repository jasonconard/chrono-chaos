import { Group, type Material, Matrix4, Object3D, Vector3 } from "three/webgpu";
import { STRIDE } from "../craft/bake";
import {
  type MoverSpot,
  type SpringSpot,
  type SwitchSpot,
  type Wired,
  type Works,
  type WorksSpec,
  isLive,
} from "../sim/works";
import { button } from "./works/button";
import { door } from "./works/door";
import { gate } from "./works/gate";
import { type Glow, type Setting, worksMatter } from "./works/matter";
import { CASE } from "./works/passage";
import type { Piece } from "./works/piece";
import { plate } from "./works/plate";
import { platform } from "./works/platform";
import { Pools, type SheetMatter, portal, sheetMatter } from "./works/portal";
import { Rig } from "./works/rig";
import { secret } from "./works/secret";
import { READY, spring } from "./works/spring";
import { Sway } from "./works/sway";
import { target } from "./works/target";

/** Une lampe s'allume ou s'éteint en (s) */
const FADE = 0.14;
/** L'éclat d'un téléporteur où l'on passe s'efface en (s) */
const FLASH = 0.45;
/** Le coup de reins d'un tremplin (par seconde) */
const KICK = 27;
/** L'indice d'un passage secret luit toujours un peu, et franchement une fois ouvert */
const HINT = 0.12;

/** Où l'on prend la lumière d'un mur, devant lui (m) */
const FRONT = 0.55;

/** Une pièce en place, et où elle en est */
interface Actor {
  readonly piece: Piece;
  readonly frame: Matrix4;
  /** Le rang de son premier morceau dans le maillage */
  readonly from: number;
  readonly sway: Sway | null;
  /** De 0, éteinte, à 1 */
  lit: number;
}

/** Une porte ou une plateforme : elle suit son bloc */
interface Follower {
  readonly spot: MoverSpot;
  readonly actor: Actor;
  /** De combien elle est déplacée : au pas d'avant, et à l'écran */
  readonly past: [number, number, number];
  readonly shown: [number, number, number];
  readonly roof: number;
  moving: boolean;
}

const switchOf = ({ kind, style }: SwitchSpot): Piece =>
  ({ button, target, plate })[kind](style);

function moverOf(spot: MoverSpot): Piece {
  switch (spot.kind) {
    case "door":
      return door(spot.style);
    case "gate":
      return gate(spot.style);
    case "secret":
      return secret(spot.style, spot.wall);
    case "platform":
      return platform(spot);
  }
}

/** Vers où une porte regarde ; l'étagère d'un passage secret est de l'autre côté, dans la salle */
const facingOf = ({
  kind,
  along,
  yaw = along === "z" ? Math.PI / 2 : 0,
}: MoverSpot) =>
  kind === "platform" ? 0 : kind === "secret" ? yaw + Math.PI : yaw;

const aimOf = ({ x, z, to }: SpringSpot): number =>
  Math.atan2(x - to.x, z - to.z);

/** Les deux matières d'une vue ; la maquette, refaite à chaque geste, garde les siennes */
export interface Matters {
  readonly solid: Material;
  readonly sheet: SheetMatter;
}

export const mattersOf = (setting: Setting): Matters => ({
  solid: worksMatter(setting),
  sheet: sheetMatter(setting.cut),
});

/**
 * Les mécanismes d'une carte : tout ce qui est solide en un seul maillage (works/rig.ts), et
 * les nappes des téléporteurs en un second. Une partie donne leur état ; sans elle, ils sont
 * au repos : c'est ce que montrent la maquette de l'éditeur et la visite.
 */
export class WorksView {
  readonly root = new Group();
  /** Une porte ou une plateforme arrive au bout de sa course */
  onStop: ((at: number) => void) | null = null;
  private readonly rig: Rig;
  private readonly pools: Pools;
  private readonly switches: readonly Actor[];
  private readonly movers: readonly Follower[];
  private readonly rims: readonly (readonly [Actor, Actor])[];
  private readonly springs: readonly Actor[];
  /** L'éclat de chaque téléporteur, de 1 à 0 */
  private readonly flashes: number[];
  private readonly pose = new Object3D();
  private readonly matrix = new Matrix4();

  /** `glow` : en jeu, la lumière de la carte */
  constructor(
    private readonly spec: WorksSpec,
    { glow }: Pick<Setting, "glow"> = {},
    { solid, sheet }: Matters = mattersOf({ glow }),
  ) {
    const pieces: Piece[] = [];
    let from = 0;
    const put = (
      piece: Piece,
      at: { readonly x: number; readonly y: number; readonly z: number },
      yaw: number,
      start = 0,
    ): Actor => {
      const { sway } = piece;
      pieces.push(piece);
      this.pose.position.set(at.x, at.y, at.z);
      this.pose.rotation.set(0, yaw, 0);
      this.pose.updateMatrix();
      const actor: Actor = {
        ...{ piece, frame: this.pose.matrix.clone(), from, lit: 0 },
        sway: sway ? new Sway(start, ...sway) : null,
      };
      from += piece.limbs.length;
      return actor;
    };
    const { switches, movers, portals, springs } = spec;
    this.switches = switches.map((one) => put(switchOf(one), one, one.yaw));
    this.movers = movers.map((spot) => {
      const { min, max, kind } = spot;
      const x = (min[0] + max[0]) / 2;
      const z = (min[2] + max[2]) / 2;
      const actor = put(moverOf(spot), { x, y: min[1], z }, facingOf(spot));
      return {
        ...{ spot, actor, moving: false },
        ...{ past: [0, 0, 0], shown: [0, 0, 0] },
        roof: kind === "platform" ? Infinity : min[1] + CASE.cut,
      };
    });
    this.rims = portals.map(({ style, ends: [one, two] }, pair) => [
      put(portal(style, pair), one, one.yaw),
      put(portal(style, pair), two, two.yaw),
    ]);
    this.springs = springs.map((one) => {
      const start = one.by.length === 0 ? READY : 0;
      return put(spring(one.style), one, aimOf(one), start);
    });
    this.flashes = portals.map(() => 0);
    this.rig = new Rig(
      pieces.flatMap(({ limbs }) => limbs),
      solid,
    );
    this.pools = new Pools(portals, sheet);
    this.root.add(this.rig.mesh, this.pools.mesh);
    this.settle();
    if (glow) {
      this.soak(glow.nearby);
    }
  }

  /** La lumière de la carte, à cette place, sur chaque pièce ; à redonner quand elle change */
  soak(nearby: Glow["nearby"]): void {
    const [front, back] = [new Float32Array(STRIDE), new Float32Array(STRIDE)];
    const spot = new Vector3();
    const read = (
      { frame }: Actor,
      y: number,
      z: number,
      out: Float32Array,
    ) => {
      spot.set(0, y, z).applyMatrix4(frame);
      nearby.at(spot.x, spot.y, spot.z, out);
    };
    const { switches, movers, rims, springs } = this;
    const paint = (actor: Actor, one: Float32Array, two: Float32Array) =>
      actor.piece.limbs.forEach((_, k) =>
        this.rig.soak(actor.from + k, one, two),
      );
    for (const { spot: door, actor } of movers) {
      const wall = door.kind !== "platform";
      read(actor, wall ? 1.2 : 0.5, wall ? -FRONT : 0, front);
      read(actor, wall ? 1.2 : 0.5, wall ? FRONT : 0, back);
      paint(actor, front, back);
    }
    switches.forEach((actor, i) => {
      const hung = this.spec.switches[i]!.kind !== "plate";
      read(actor, hung ? 0 : 0.5, hung ? -FRONT : 0, front);
      paint(actor, front, front);
    });
    for (const actor of [...rims.flat(), ...springs]) {
      read(actor, 0.5, 0, front);
      paint(actor, front, front);
    }
  }

  /** Avant chaque pas de la simulation : l'image tombe entre deux pas */
  remember({ movers }: Works): void {
    for (let i = 0; i < movers.length; i++) {
      const { block, spot } = movers[i]!;
      const { past } = this.movers[i]!;
      for (let k = 0; k < 3; k++) {
        past[k] = block.min[k]! - spot.min[k]!;
      }
    }
  }

  /** `alpha` : la part du pas en cours, comme pour les corps ; 1, là où en est la partie */
  update(dt: number, works: Works | null, alpha = 1): void {
    const { switches, movers, springs } = this;
    for (let i = 0; i < switches.length; i++) {
      const actor = switches[i]!;
      const on = works?.switches[i]!.on ? 1 : 0;
      this.swing(actor, on, dt);
      this.shine(actor, on, dt);
    }
    for (let i = 0; i < movers.length; i++) {
      this.follow(i, works, dt, alpha);
    }
    let lit = false;
    for (let i = 0; i < this.rims.length; i++) {
      lit = this.glow(i, works, dt) || lit;
    }
    if (lit) {
      this.pools.turn(dt);
    }
    for (let i = 0; i < springs.length; i++) {
      const actor = springs[i]!;
      const live = this.live(works, this.spec.springs[i]!.by);
      this.swing(actor, live ? READY : 0, dt);
      this.shine(actor, live ? 1 : 0, dt);
    }
  }

  /** Quelqu'un vient de partir de ce tremplin */
  fling(at: number): void {
    this.springs[at]?.sway!.push(KICK);
  }

  /** Quelqu'un vient de passer par ce téléporteur */
  warp(at: number): void {
    if (at in this.flashes) {
      this.flashes[at] = 1;
    }
  }

  private live(works: Works | null, by: Wired): boolean {
    return works ? isLive(works, by) : by.length === 0;
  }

  /** Tout au repos, sans attendre */
  private settle(): void {
    const { switches, movers, rims, springs } = this;
    const followers = movers.map(({ actor }) => actor);
    for (const actor of [
      ...switches,
      ...followers,
      ...rims.flat(),
      ...springs,
    ]) {
      const { frame, from, piece, sway } = actor;
      for (let k = 0; k < piece.limbs.length; k++) {
        this.rig.place(from + k, frame);
      }
      if (sway) {
        this.bend(actor, sway.x);
      }
    }
    // (assez pour que chaque lampe ait fini de s'allumer)
    this.update(FADE, null);
  }

  /** Une porte ou une plateforme est où est son bloc */
  private follow(
    i: number,
    works: Works | null,
    dt: number,
    alpha: number,
  ): void {
    const { spot, actor, past, shown, roof } = this.movers[i]!;
    const mover = works?.movers[i];
    let still = true;
    for (let k = 0; k < 3; k++) {
      const now = mover ? mover.block.min[k]! - spot.min[k]! : 0;
      const next = now + (past[k]! - now) * (1 - alpha);
      still &&= next === shown[k];
      shown[k] = next;
    }
    if (!still) {
      this.matrix.makeTranslation(...shown).multiply(actor.frame);
      this.rig.place(actor.from + 1, this.matrix, roof);
    }
    const live = this.live(works, spot.by);
    if (spot.kind === "secret") {
      this.shine(actor, HINT + (1 - HINT) * Math.min(1, shown[1]), dt);
    } else {
      this.shine(actor, live ? 1 : 0, dt);
    }
    const moving = !!mover && mover.k !== mover.goal;
    if (this.movers[i]!.moving && !moving) {
      this.onStop?.(i);
    }
    this.movers[i]!.moving = moving;
  }

  /** Les deux bouts d'un téléporteur ; vrai s'il est allumé */
  private glow(i: number, works: Works | null, dt: number): boolean {
    const [one, two] = this.rims[i]!;
    const live = this.live(works, this.spec.portals[i]!.by) ? 1 : 0;
    this.shine(one, live, dt);
    this.shine(two, live, dt);
    const flash = Math.max(0, this.flashes[i]! - dt / FLASH);
    this.flashes[i] = flash;
    this.pools.light(i, one.lit + flash);
    return one.lit > 0;
  }

  private swing(actor: Actor, goal: number, dt: number): void {
    const { sway } = actor;
    if (sway?.step(dt, goal)) {
      this.bend(actor, sway.x);
    }
  }

  private bend({ piece, frame, from }: Actor, x: number): void {
    const { pose, matrix } = this;
    for (let k = 1; k < piece.limbs.length; k++) {
      pose.position.set(0, 0, 0);
      pose.rotation.set(0, 0, 0);
      pose.scale.set(1, 1, 1);
      piece.pose!(k, x, pose);
      pose.updateMatrix();
      this.rig.place(from + k, matrix.multiplyMatrices(frame, pose.matrix));
    }
  }

  private shine(actor: Actor, goal: number, dt: number): void {
    const { lit, from, piece } = actor;
    if (lit === goal) {
      return;
    }
    const step = dt / FADE;
    actor.lit =
      lit < goal ? Math.min(goal, lit + step) : Math.max(goal, lit - step);
    for (let k = 0; k < piece.limbs.length; k++) {
      this.rig.light(from + k, actor.lit);
    }
  }
}
