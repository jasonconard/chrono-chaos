import { CAST } from "./cast";
import type { Fighter } from "./fighter";
import { NECK_TIMES as T, type Stunt } from "./stunt";

export interface Knot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Le cou de Madame Étirette (design/roster/chars/etirette.py), en mètres */
export const NECK = {
  /** Autant d'os, de la gorge à la nuque */
  knots: 9,
  /** D'où il part, sa longueur au repos, et jusqu'où elle le dresse */
  ...{ base: 1.5, rest: 0.16, high: 1.05 },
  /** L'épaisseur à toucher : le cou, puis la tête */
  ...{ thick: 0.085, head: 0.17 },
  /** Sonnée, la tête pend jusqu'ici, devant elle */
  ...{ drop: 0.2, ahead: 1.6 },
} as const;

type Who = Pick<Fighter, "stunt" | "cast"> & {
  readonly body: Knot & { readonly yaw: number };
};

const ease = (t: number): number => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
const mix = (a: Knot, b: Knot, k: number): Knot => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
  z: a.z + (b.z - a.z) * k,
});

/**
 * Où passe son cou, de la gorge à la nuque ; nul s'il est à sa place. Les tirs, la
 * morsure et l'image lisent cette même courbe : on le touche là où on le voit.
 */
export function neckOf(who: Who): readonly Knot[] | null {
  const { stunt } = who;
  if (stunt?.perk !== "stretch") {
    return null;
  }
  return stunt.daze !== null
    ? limp(who, stunt, stunt.daze)
    : stunt.since !== null
      ? taut(who, stunt, stunt.since)
      : null;
}

/** Tendu à fond jusqu'à `to` : de quoi voir si un mur le gêne */
export const neckTo = (who: Who, to: Knot): readonly Knot[] =>
  taut(who, { to }, T.windup + T.lunge);

function placeOf({ body, cast }: Who) {
  const { x, y, z, yaw } = body;
  const size: number = CAST[cast].size ?? 1;
  const base = { x, y: y + NECK.base * size, z };
  const home = { ...base, y: base.y + NECK.rest };
  return { base, home, ax: -Math.sin(yaw), az: -Math.cos(yaw) };
}

/** Il se dresse en ondulant, file vers sa proie, puis rentre */
function taut(who: Who, { to }: Pick<Stunt, "to">, since: number) {
  const { base, home, ax, az } = placeOf(who);
  const rise = ease(since / 0.55);
  const back = 1 - ease((since - T.back) / (T.length - T.back));
  const go = to ? ease((since - T.windup) / T.lunge) : 0;
  const sway = Math.sin(since * 8) * 0.22 * rise;
  const high = {
    x: home.x - az * sway + ax * 0.12,
    y: home.y + NECK.high,
    z: home.z + ax * sway + az * 0.12,
  };
  const head = mix(home, mix(mix(home, high, rise), to ?? high, go), back);
  const [dx, dz] = to ? [to.x - base.x, to.z - base.z] : [ax, az];
  const far = Math.hypot(dx, dz) || 1;
  const [out, gone] = [rise * back, go * back];
  // (il monte d'abord, et retombe sur elle par le haut)
  const first = { ...base, y: base.y + 0.05 + out * 0.35 + gone * 0.75 };
  const last = {
    x: head.x + az * sway * 1.6 * (1 - gone) - (dx / far) * 0.45 * gone,
    y: head.y - 0.05 - out * 0.35 * (1 - gone) + gone * 0.75,
    z: head.z - ax * sway * 1.6 * (1 - gone) - (dz / far) * 0.45 * gone,
  };
  return curve(base, first, last, head);
}

/** Touché, il s'effondre comme un tuyau, puis elle le ramène */
function limp(who: Who, { to }: Pick<Stunt, "to">, since: number) {
  const { base, home, ax, az } = placeOf(who);
  const fall = ease(since / 0.45);
  const back = 1 - ease((since - (T.daze - 0.7)) / 0.7);
  const floor = {
    x: base.x + ax * NECK.ahead,
    y: who.body.y + NECK.drop,
    z: base.z + az * NECK.ahead,
  };
  const head = mix(home, mix(to ?? home, floor, fall), back);
  const first = {
    x: base.x + ax * 0.5 * fall * back,
    y: base.y + 0.05 + 0.3 * back,
    z: base.z + az * 0.5 * fall * back,
  };
  const last = {
    x: head.x - ax * 0.35 * fall * back,
    y: head.y - 0.05 + 0.55 * back,
    z: head.z - az * 0.35 * fall * back,
  };
  return curve(base, first, last, head);
}

const curve = (a: Knot, b: Knot, c: Knot, d: Knot): readonly Knot[] =>
  Array.from({ length: NECK.knots }, (_, i) => {
    const t = i / (NECK.knots - 1);
    const s = 1 - t;
    const [p, q, r, u] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    return {
      x: a.x * p + b.x * q + c.x * r + d.x * u,
      y: a.y * p + b.y * q + c.y * r + d.y * u,
      z: a.z * p + b.z * q + c.z * r + d.z * u,
    };
  });
