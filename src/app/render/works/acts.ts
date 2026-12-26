import type {
  MoverSpot,
  PortalSpot,
  SpringSpot,
  SwitchSpot,
  Wired,
  Works,
} from "../../sim/works";
import { isLive } from "../../sim/works";
import type { Act, Play } from "./act";
import { button } from "./button";
import type { Actor, Cast } from "./cast";
import { door } from "./door";
import { gate } from "./gate";
import { CASE } from "./passage";
import type { Piece } from "./piece";
import { plate } from "./plate";
import { platform } from "./platform";
import { type Pools, portal } from "./portal";
import { secret } from "./secret";
import { READY, spring } from "./spring";
import { target } from "./target";

/** L'éclat d'un téléporteur où l'on passe s'efface en (s) */
const FLASH = 0.45;
/** Le coup de reins d'un tremplin (par seconde) */
const KICK = 27;
/** L'indice d'un passage secret luit toujours un peu, et franchement une fois ouvert */
const HINT = 0.2;
/** Où l'on prend la lumière d'un mur, devant lui (m) */
const FRONT = 0.55;

/** Sans partie, seul ce qui n'est pas commandé marche */
const lives = (works: Works | null | undefined, by: Wired): boolean =>
  works ? isLive(works, by) : by.length === 0;

const switchOf = ({ kind, style }: SwitchSpot): Piece =>
  ({ button, target, plate })[kind](style);

/** Un bouton, une cible ou une dalle : il bascule, et s'allume */
export class SwitchAct implements Act {
  private readonly actor: Actor;

  constructor(
    private readonly cast: Cast,
    spot: SwitchSpot,
    private readonly at: number,
  ) {
    const soak = spot.kind === "plate" ? { y: 0.5 } : { y: 0, z: -FRONT };
    this.actor = cast.put(switchOf(spot), spot, spot.yaw, soak);
  }

  update(dt: number, play: Play | null): void {
    const on = play?.works?.switches[this.at]!.on ? 1 : 0;
    this.cast.swing(this.actor, on, dt);
    this.cast.shine(this.actor, on, dt);
  }
}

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

/** Une porte ou une plateforme : elle est où est son bloc */
export class MoverAct implements Act {
  private readonly actor: Actor;
  /** De combien elle est déplacée : au pas d'avant, et à l'écran */
  private readonly past: [number, number, number] = [0, 0, 0];
  private readonly shown: [number, number, number] = [0, 0, 0];
  private readonly roof: number;
  private moving = false;

  constructor(
    private readonly cast: Cast,
    private readonly spot: MoverSpot,
    private readonly at: number,
    private readonly onStop: (at: number) => void,
  ) {
    const { min, max, kind } = spot;
    const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
    const wall = kind !== "platform";
    this.actor = cast.put(
      moverOf(spot),
      { x, y: min[1], z },
      facingOf(spot),
      wall ? { y: 1.2, z: -FRONT, back: FRONT } : { y: 0.5 },
    );
    this.roof = wall ? min[1] + CASE.cut : Infinity;
  }

  remember({ works }: Play): void {
    const { past, spot } = this;
    const mover = works?.movers[this.at];
    for (let k = 0; k < 3; k++) {
      past[k] = mover ? mover.block.min[k]! - spot.min[k]! : 0;
    }
  }

  update(dt: number, play: Play | null, alpha: number): void {
    const { cast, spot, actor, past, shown } = this;
    const mover = play?.works?.movers[this.at];
    let still = true;
    for (let k = 0; k < 3; k++) {
      const now = mover ? mover.block.min[k]! - spot.min[k]! : 0;
      const next = now + (past[k]! - now) * (1 - alpha);
      still &&= next === shown[k];
      shown[k] = next;
    }
    if (!still) {
      cast.slide(actor, 1, shown, this.roof);
    }
    const lit =
      spot.kind === "secret"
        ? HINT + (1 - HINT) * Math.min(1, shown[1])
        : lives(play?.works, spot.by)
          ? 1
          : 0;
    cast.shine(actor, lit, dt);
    const moving = !!mover && mover.k !== mover.goal;
    if (this.moving && !moving) {
      this.onStop(this.at);
    }
    this.moving = moving;
  }
}

/** Les deux bouts d'un téléporteur, et l'éclat de celui qui passe */
export class PortalAct implements Act {
  private readonly rims: readonly [Actor, Actor];
  private flash = 0;

  constructor(
    private readonly cast: Cast,
    private readonly pools: Pools,
    private readonly spot: PortalSpot,
    private readonly at: number,
  ) {
    const { style, ends } = spot;
    const [one, two] = ends.map((end) =>
      cast.put(portal(style, at), end, end.yaw, { y: 0.5 }),
    );
    this.rims = [one!, two!];
  }

  warp(): void {
    this.flash = 1;
  }

  /** Allumé, même un peu */
  get lit(): boolean {
    return this.cast.litOf(this.rims[0]) > 0;
  }

  update(dt: number, play: Play | null): void {
    const { cast, rims } = this;
    const live = lives(play?.works, this.spot.by) ? 1 : 0;
    cast.shine(rims[0], live, dt);
    cast.shine(rims[1], live, dt);
    this.flash = Math.max(0, this.flash - dt / FLASH);
    this.pools.light(this.at, cast.litOf(rims[0]) + this.flash);
  }
}

const aimOf = ({ x, z, to }: SpringSpot): number =>
  Math.atan2(x - to.x, z - to.z);

/** Un tremplin : armé tant qu'il marche */
export class SpringAct implements Act {
  private readonly actor: Actor;

  constructor(
    private readonly cast: Cast,
    private readonly spot: SpringSpot,
  ) {
    const start = spot.by.length === 0 ? READY : 0;
    this.actor = cast.put(
      spring(spot.style),
      spot,
      aimOf(spot),
      { y: 0.5 },
      start,
    );
  }

  fling(): void {
    this.actor.sway!.push(KICK);
  }

  update(dt: number, play: Play | null): void {
    const live = lives(play?.works, this.spot.by);
    this.cast.swing(this.actor, live ? READY : 0, dt);
    this.cast.shine(this.actor, live ? 1 : 0, dt);
  }
}
