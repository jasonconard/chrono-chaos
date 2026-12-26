import { SCREEN } from "../../sim/screens";
import type { CameraSpot, Style } from "../../sim/works";
import type { Act, Play } from "./act";
import type { Actor, Cast } from "./cast";
import { beacon, box, disc, flat, join, tube, turned } from "./form";
import { GLASS, paletteOf } from "./palette";
import { type Piece, hazard } from "./piece";
import { Sway } from "./sway";

/** Autour de quoi tourne la tête, et de là jusqu'à l'œil (m) */
const PIVOT = { y: 0.02, z: -0.15 } as const;
const REACH = SCREEN.out + PIVOT.z;
/** La diode qui dit qu'on regarde par là */
const DIODE = beacon("#ff3a24");
/** Sans personne, elle balaie : de chaque côté (rad), et à quelle allure (rad/s) */
const SWEEP = { wide: 0.65, pace: 0.55 } as const;
/** Cassée, elle pend le nez en bas, de travers (rad) */
const HANG = { pitch: -1.2, roll: 0.45, drop: 0.05 } as const;

/** Une équerre au mur ; la tête en bois a une longue-vue, celle d'acier un œil cerclé */
export function camera(style: Style): Piece {
  const { steel, boards, beam, iron, edge, trim, dark, cream } =
    paletteOf(style);
  const mount = join(
    box([-0.07, 0.07], [-0.02, 0.24], [-0.025, 0], steel ? beam : boards[1], [
      "+z",
    ]),
    box([-0.02, 0.02], [0.15, 0.19], [PIVOT.z - 0.02, -0.02], iron),
    ...[0.02, 0.2].map((y) =>
      disc("-z", -0.027, [0, y], 0.014, trim, { sides: 5 }),
    ),
    tube(
      {
        ...{ axis: "y", at: [0, PIVOT.z], radius: 0.022, sides: 6 },
        ...{ along: [PIVOT.y + 0.04, 0.17], caps: "none" },
      },
      edge,
    ),
  );
  const round = { axis: "z", at: [0, 0], sides: 8 } as const;
  /** L'œil : un tube, son cercle, et le verre au fond */
  const eye = (radius: number, from: number) =>
    join(
      tube(
        { ...round, radius: radius + 0.012, along: [-REACH, from], caps: "to" },
        steel ? dark : trim,
      ),
      // (le verre ferme le tube)
      disc("-z", -REACH, [0, 0], radius + 0.012, steel ? iron : trim, {
        ...{ sides: 8, hole: radius },
      }),
      disc("-z", -REACH + 0.006, [0, 0], radius, GLASS, { sides: 8 }),
    );
  const head = steel
    ? join(
        box([-0.055, 0.055], [-0.055, 0.055], [-0.13, 0.12], cream),
        // Sa casquette
        box([-0.068, 0.068], [0.055, 0.07], [-0.185, 0.13], beam),
        ...[-1, 1].map((s) =>
          // (faite de face, puis tournée sur son flanc)
          turned(
            hazard(
              "+z",
              0.057,
              s > 0 ? [-0.1, 0.02] : [-0.02, 0.1],
              [-0.04, -0.004],
              [trim, dark],
              4,
            ),
            "y",
            (s * Math.PI) / 2,
          ),
        ),
        eye(0.042, -0.12),
      )
    : join(
        box([-0.065, 0.065], [-0.06, 0.06], [-0.07, 0.12], boards[0]),
        ...[-0.05, 0.09].map((z) =>
          box([-0.07, 0.07], [-0.065, 0.065], [z - 0.012, z + 0.012], iron),
        ),
        // La longue-vue, plus large au bout
        tube({ ...round, radius: 0.036, along: [-0.13, -0.06] }, trim),
        eye(0.046, -0.12),
        // Sa mire
        box([-0.006, 0.006], [0.06, 0.09], [-0.04, -0.028], trim),
      );
  const top = steel ? 0.07 : 0.06;
  const lamp = join(
    tube(
      {
        ...{ axis: "y", at: [0, 0.055], radius: 0.022, tip: 0.012, sides: 6 },
        ...{ along: [top, top + 0.03], caps: "to" },
      },
      DIODE,
    ),
    // (et de face, à côté de l'œil)
    flat(
      [
        [0.036, 0.036],
        [0.052, 0.036],
        [0.052, 0.052],
        [0.036, 0.052],
      ],
      "-z",
      steel ? -0.133 : -0.073,
      DIODE,
    ),
  );
  return { limbs: [mount, head, lamp] };
}

/** Une caméra : elle balaie, suit celui qui regarde par elle, ou pend, cassée */
export class CameraAct implements Act {
  private readonly actor: Actor;
  private readonly yaw = new Sway(0, 170, 26);
  private readonly pitch = new Sway(SCREEN.rest, 170, 26);
  private readonly droop = new Sway(0, 60, 5);
  private time = 0;
  /** Celui qui regarde par elle est ici ; nul tant qu'elle n'a pas été posée */
  private gone: boolean | null = null;

  constructor(
    private readonly cast: Cast,
    private readonly spot: CameraSpot,
    /** Son rang dans l'arène */
    private readonly at: number,
  ) {
    this.actor = cast.put(camera(spot.style), spot, spot.yaw, {
      ...{ y: 0, z: -0.4 },
    });
  }

  update(dt: number, play: Play | null): void {
    const { cast, actor, at, yaw, pitch, droop } = this;
    const works = play?.works;
    const broken = (works?.cameras[at]?.left ?? 0) > 0;
    const held = works?.screens.find(({ by, cam }) => by && cam === at);
    const gone = !!held && held.by === play!.me;
    // (en ligne, personne ne s'en sert : elle ne bouge pas)
    if (works?.cameras[at] && !broken && !held) {
      this.time += dt;
    }
    const sweep = SWEEP.wide * Math.sin(SWEEP.pace * this.time);
    const side = held ? turnTo(held.yaw - this.spot.yaw) : sweep;
    let moved = yaw.step(dt, broken ? yaw.x : side);
    moved = pitch.step(dt, held ? held.pitch : SCREEN.rest) || moved;
    moved = droop.step(dt, broken ? 1 : 0) || moved;
    if (moved || gone !== this.gone) {
      this.gone = gone;
      this.aim(1);
      this.aim(2);
    }
    const sees = !broken && (!works || at in works.cameras);
    cast.shine(actor, sees ? 1 : 0, dt, 1);
    cast.shine(actor, held && !broken ? 1 : 0, dt, 2);
  }

  private aim(limb: number): void {
    const { cast, actor, yaw, pitch, droop, gone } = this;
    const pose = cast.blank();
    pose.position.set(0, PIVOT.y - HANG.drop * droop.x, PIVOT.z);
    pose.rotation.set(
      pitch.x + (HANG.pitch - pitch.x) * droop.x,
      yaw.x,
      HANG.roll * droop.x,
    );
    // (l'œil de celui qui regarde est dedans)
    pose.scale.setScalar(gone ? 0 : 1);
    cast.place(actor, limb);
  }
}

/** Le même angle, entre -π et π */
const turnTo = (angle: number): number =>
  Math.atan2(Math.sin(angle), Math.cos(angle));
