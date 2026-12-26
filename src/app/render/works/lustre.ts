import type { Chandelier } from "../../sim/chandelier";
import type { Room } from "../../sim/room";
import type { Style } from "../../sim/works";
import type { Act, Play } from "./act";
import type { Actor, Cast } from "./cast";
import { type Form, type Span, beacon, box, join, tube, turned } from "./form";
import { type Palette, paletteOf } from "./palette";
import { type Piece, hazard, rod } from "./piece";
import { Sway } from "./sway";

type LustreSpot = NonNullable<Room["chandelier"]>;

const FLAME = beacon("#ffb13d");
const NEON = beacon("#d6f3ff");
/** Un maillon (m) */
const LINK = 0.115;
/** Écrasé, il reste de travers (rad) */
const LEAN = 0.06;
/** De côté, par rapport à l'avant */
const SKEW = 0.6;

/** Une roue de chariot à plat, huit bougies sur sa jante, quatre chaînes */
function cartwheel(palette: Palette, radius: number, lift: number): Form {
  const { boards, beam, iron, edge, trim, cream } = palette;
  const [sides, out] = [14, radius - 0.03];
  const within = out - 0.14;
  const half = out * Math.tan(Math.PI / sides);
  const about = (form: Form, k: number, count: number) =>
    turned(form, "y", (2 * Math.PI * k) / count);
  const rim = Array.from({ length: sides }, (_, k) =>
    about(
      join(
        box([within, out], [0.03, 0.13], [-half, half], boards[k % 3]!, [
          "-z",
          "+z",
        ]),
        box([out - 0.01, out + 0.012], [0.05, 0.11], [-half, half], iron, [
          "-z",
          "+z",
          "-x",
        ]),
      ),
      k,
      sides,
    ),
  );
  const spokes = Array.from({ length: 8 }, (_, k) =>
    about(
      box([0.12, within + 0.01], [0.045, 0.115], [-0.035, 0.035], beam, [
        "-x",
        "+x",
      ]),
      k,
      8,
    ),
  );
  const candle = (k: number) => {
    const round = { axis: "y", at: [out - 0.07, 0] } as const;
    return about(
      join(
        tube({ ...round, radius: 0.075, along: [0.13, 0.15], sides: 6 }, trim),
        tube(
          {
            ...{ ...round, radius: 0.038, along: [0.15, 0.31], sides: 5 },
            caps: "to",
          },
          cream,
        ),
        tube(
          {
            ...{ ...round, radius: 0.032, tip: 0, along: [0.31, 0.42] },
            ...{ sides: 5, caps: "from" },
          },
          FLAME,
        ),
      ),
      k + 0.5,
      8,
    );
  };
  const hub = { axis: "y", at: [0, 0], sides: 8 } as const;
  return join(
    ...rim,
    ...spokes,
    ...Array.from({ length: 8 }, (_, k) => candle(k)),
    tube({ ...hub, radius: 0.17, along: [0.02, 0.16] }, beam),
    tube({ ...hub, radius: 0.1, along: [0, 0.19] }, trim),
    ...slings(0.7 * out, 0.12, lift, edge),
    tube({ ...hub, radius: 0.05, along: [lift - 0.05, lift + 0.02] }, trim),
  );
}

/** Un cadre d'acier, trois néons sous leurs réflecteurs, quatre câbles */
function neons(palette: Palette, radius: number, lift: number): Form {
  const { beam, boards, edge, trim, dark, cream } = palette;
  const out = radius * Math.SQRT1_2;
  const inner = out - 0.1;
  const span = (s: number): Span => (s > 0 ? [inner, out] : [-out, -inner]);
  const frame = [-1, 1].flatMap((s) => [
    box([-out, out], [0.1, 0.22], span(s), beam),
    box(span(s), [0.1, 0.22], [-inner, inner], beam, ["-z", "+z"]),
    hazard(
      s > 0 ? "+z" : "-z",
      s * (out + 0.003),

      [-out + 0.05, out - 0.05],
      [0.12, 0.2],
      [trim, dark],
      11,
    ),
  ]);
  const tubes = [-0.5, 0, 0.5].flatMap((z) => [
    box([-inner, inner], [0.12, 0.15], [z - 0.13, z + 0.13], boards[0], [
      "-x",
      "+x",
    ]),
    box([-inner, inner], [0.1, 0.12], [z - 0.1, z + 0.1], cream, [
      "-x",
      "+x",
      "+y",
    ]),
    tube(
      {
        ...{ axis: "x", at: [0.055, z], radius: 0.042, sides: 6 },
        ...{ along: [-0.68, 0.68], caps: "none" },
      },
      NEON,
    ),
    ...[-0.71, 0.71].map((x) =>
      box([x - 0.035, x + 0.035], [0, 0.11], [z - 0.055, z + 0.055], dark),
    ),
  ]);
  return join(
    ...frame,
    ...tubes,
    ...slings(inner * Math.SQRT2, 0.2, lift, edge),
    box([-0.07, 0.07], [lift - 0.07, lift + 0.02], [-0.07, 0.07], beam),
  );
}

/** Quatre câbles qui se rejoignent au-dessus */
const slings = (
  radius: number,
  from: number,
  lift: number,
  paint: Palette["edge"],
): Form[] =>
  [0, 1, 2, 3].map((k) => {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const foot = [radius * Math.cos(a), from, radius * Math.sin(a)] as const;
    return rod(foot, [0, lift, 0], 0.018, paint);
  });

/** Des maillons plats, un sur deux de travers */
function chain({ edge, iron }: Palette, from: number, to: number): Form {
  const count = Math.ceil((to - from) / LINK);
  return join(
    ...Array.from({ length: count }, (_, k) => {
      const [wide, thin] = [0.03, 0.009];
      const [x, z] = k % 2 ? [wide, thin] : [thin, wide];
      const y = from + k * LINK;
      return box([-x, x], [y - 0.012, y + LINK], [-z, z], k % 2 ? edge : iron, [
        "-y",
        "+y",
      ]);
    }),
  );
}

/** Le lustre pendu à sa chaîne : son crochet au plafond, lui, puis la chaîne ; le bas en y = 0 */
export function lustre(style: Style, spot: Required<LustreSpot>): Piece {
  const palette = paletteOf(style);
  const { radius, chain: lift, hung, top, floor } = spot;
  const high = top - hung;
  const round = { axis: "y", at: [0, 0], sides: 8 } as const;
  return {
    limbs: [
      join(
        tube(
          { ...round, radius: 0.15, along: [high - 0.05, high] },
          palette.iron,
        ),
        tube(
          { ...round, radius: 0.07, along: [high - 0.12, high - 0.05] },
          palette.trim,
        ),
      ),
      (palette.steel ? neons : cartwheel)(palette, radius, lift),
      // (assez longue pour le reprendre au sol ; le reste est coupé au plafond)
      chain(palette, lift, top - floor),
    ],
  };
}

/** Il tombe, reste de travers, puis sa chaîne le remonte ; éteint tant qu'il n'est pas en haut */
export class LustreAct implements Act {
  private readonly actor: Actor;
  private readonly tilt = new Sway(0, 70, 5);
  private readonly roof: number;
  /** De combien il est descendu (m) : au pas d'avant, à l'écran, et sa chaîne */
  private past = 0;
  private shown = NaN;
  private slack = NaN;

  constructor(
    private readonly cast: Cast,
    private readonly spot: Required<LustreSpot>,
    style: Style,
  ) {
    const { x, z, hung, top } = spot;
    this.roof = top + 0.02;
    this.actor = cast.put(lustre(style, spot), { x, y: hung, z }, 0, {
      y: -0.3,
    });
  }

  remember({ chandelier }: Play): void {
    this.past = this.fallOf(chandelier);
  }

  update(dt: number, play: Play | null, alpha: number): void {
    const { cast, actor, tilt, roof } = this;
    const one = play?.chandelier;
    const now = this.fallOf(one);
    const next = now + (this.past - now) * (1 - alpha);
    const mode = one?.mode ?? "hung";
    const leans = tilt.step(dt, mode === "down" ? LEAN : 0);
    if (leans || next !== this.shown) {
      this.shown = next;
      const tilted = Math.abs(Math.sin(tilt.x));
      const at = cast.blank();
      // (il porte sur un bord, il ne rentre pas dans le sol)
      at.position.y = next + this.spot.radius * Math.hypot(1, SKEW) * tilted;
      at.rotation.set(tilt.x, 0, tilt.x * SKEW);
      cast.place(actor, 1);
    }
    // (cassée, elle pend du plafond ; retendue, elle le remonte)
    const cut = mode === "fall" || mode === "down";
    const slack = cut ? 0 : next;
    if (slack !== this.slack) {
      this.slack = slack;
      cast.blank().position.y = slack;
      cast.place(actor, 2, roof);
    }
    cast.shine(actor, mode === "hung" ? 1 : 0, dt, 1);
  }

  private fallOf(one: Chandelier | null | undefined): number {
    return one ? one.y - this.spot.hung : 0;
  }
}
