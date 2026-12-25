import {
  FIELD,
  type Flight,
  type Hall,
  type Rect,
  type Where,
  flightRect,
} from "./blueprint";
import { type Lattice, crosses, each } from "./lattice";
import { isUpper } from "./relief";
import { emerges } from "./stairs";
import {
  type Outcome,
  type Stamp,
  fits,
  isTaken,
  sinks,
  volumesOf,
  place,
  turned,
} from "./stamp";

/** Ce qu'on tient, là où l'aimant l'a mis : posé, ou refusé */
export interface Landed {
  readonly stamp: Stamp;
  readonly at: Where;
  readonly outcome: Outcome;
}

/** Jusqu'où il cherche autour du doigt (cases) */
const REACH = 2;
/** En cherchant loin à l'étage, un passage vaut bien ce détour (cases) */
const DETOUR = 12;
/** Au plus d'essais complets : chacun refait l'appareil de la carte */
const TRIES = 8;

/** Les places autour, `reach` cases au plus */
const around = (reach: number): readonly (readonly [number, number])[] => {
  const wide = 2 * reach + 1;
  return Array.from({ length: wide ** 2 }, (_, k) => [
    (k % wide) - reach,
    Math.floor(k / wide) - reach,
  ]);
};

const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

/**
 * L'endroit où ce qu'on tient se pose, au plus près du doigt : dans le terrain, contre la
 * voisine plutôt qu'à un mètre d'elle, à côté plutôt que dessus. `spins` : un escalier
 * peut aussi tourner. `reach` : jusqu'où chercher (cases). Si rien ne va, il reste là où
 * on le tient, avec la raison.
 */
export function magnet(
  lattice: Lattice,
  stamp: Stamp,
  wanted: Where,
  spins = false,
  reach = REACH,
): Landed {
  const { plan, relief } = lattice;
  const field = plan.ground ?? { x: 0, z: 0, w: FIELD, d: FIELD };
  const held = (one: Stamp): Where => ({
    x: clamp(wanted.x, field.x, field.x + field.w - one.w),
    z: clamp(wanted.z, field.z, field.z + field.d - one.d),
    level: wanted.level,
  });
  const turns = [stamp];
  if (spins && stamp.halls.length === 0) {
    for (let k = 0; k < 3; k++) {
      turns.push(turned(turns.at(-1)!));
    }
  }
  const first = held(stamp);
  // (dehors, une porte suffit ; à l'étage, il faut une voisine)
  const calls =
    reach > REACH &&
    wanted.level !== 0 &&
    stamp.halls.length > 0 &&
    !stamp.flights?.length;
  let tries = 0;
  const tried = turns
    .flatMap((one, turn) => {
      // (le milieu reste sous le doigt)
      const [x, z] = [(stamp.w - one.w) / 2, (stamp.d - one.d) / 2];
      const from = held(one);
      return around(reach).map(([dx, dz]) => {
        const [i, j] = [
          Math.round(from.x + x + dx),
          Math.round(from.z + z + dz),
        ];
        // (un plateau d'un étage est le sol du premier)
        const up =
          from.level === 0 &&
          isUpper(relief, i + Math.floor(one.w / 2), j + Math.floor(one.d / 2));
        return {
          ...{ stamp: one, at: { x: i, z: j, level: up ? 1 : from.level } },
          far: Math.hypot(dx, dz) + turn * 0.4,
        };
      });
    })
    .filter((one) => seemsFree(lattice, one.stamp, one.at))
    .map((one) =>
      calls && !meets(lattice, one.stamp, one.at)
        ? { ...one, far: one.far + DETOUR }
        : one,
    )
    .sort((a, b) => a.far - b.far);
  for (const one of tried) {
    const at = stamp.halls.length ? closed(lattice, one.stamp, one.at) : one.at;
    const outcome = place(plan, one.stamp, at);
    if ("plan" in outcome) {
      return { stamp: one.stamp, at, outcome };
    }
    if (++tries >= TRIES) {
      break;
    }
  }
  return { stamp, at: first, outcome: place(plan, stamp, first) };
}

/** Un premier tri, sans refaire l'appareil */
function seemsFree(lattice: Lattice, stamp: Stamp, at: Where): boolean {
  const { plan } = lattice;
  const halls = stamp.halls.map((one) => put(one, at));
  const taken = volumesOf(plan);
  const free = halls.every((one) => fits(plan, one) && !isTaken(taken, one));
  if (!free || sinks(plan, { halls })) {
    return false;
  }
  return (stamp.flights ?? []).every((one) => {
    const { level = 0 } = one;
    const flight: Flight = {
      ...one,
      ...{ x: one.x + at.x, z: one.z + at.z, level: level + at.level },
    };
    if (stamp.halls.length > 0) {
      // Il arrive dans ce qu'on tient, ou il doit sortir au-dessus
      const kept = stamp.halls.some(
        (hall) => (hall.level ?? 0) + (hall.tall ?? 1) > level + 1,
      );
      return kept || emerges(lattice, flight);
    }
    // Ses marches sont dans une seule salle, ou toutes dehors
    const homes = new Set<number | undefined>();
    each(flightRect(flight), (i, j) =>
      homes.add(
        // (un bâtiment a déjà ses escaliers)
        lattice.houseAt(at.level, i, j) === null
          ? lattice.cell(at.level, i, j)?.hall
          : undefined,
      ),
    );
    return homes.size === 1 && !homes.has(undefined);
  });
}

/** Touche le sol d'une salle du même étage sur deux cases de suite : une porte s'y ouvrira */
function meets(lattice: Lattice, stamp: Stamp, at: Where): boolean {
  return stamp.halls.some((one) => {
    const { x, z, w, d, level = 0 } = put(one, at);
    const run = (long: number, cell: (k: number) => [number, number]) => {
      for (let [k, side] = [0, 0]; k < long; k++) {
        const near = lattice.cell(level, ...cell(k));
        side = near?.floor ? side + 1 : 0;
        if (side === 2) {
          return true;
        }
      }
      return false;
    };
    return (
      [z - 1, z + d].some((j) => run(w, (k) => [x + k, j])) ||
      [x - 1, x + w].some((i) => run(d, (k) => [i, z + k]))
    );
  });
}

const put = (hall: Hall, { x, z, level }: Where): Hall => ({
  ...hall,
  ...{ x: hall.x + x, z: hall.z + z, level: (hall.level ?? 0) + level },
});

/** Ferme un jour d'une seule case avec une voisine : personne n'y passerait */
function closed(lattice: Lattice, stamp: Stamp, at: Where): Where {
  let now = at;
  for (const [dx, dz] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const) {
    const next = { ...now, x: now.x + dx, z: now.z + dz };
    const near = (from: Where) => touches(lattice, stamp, from);
    if (!near(now)[dx ? "x" : "z"] && near(next)[dx ? "x" : "z"]) {
      if (seemsFree(lattice, stamp, next)) {
        now = next;
      }
    }
  }
  return now;
}

/** De quels côtés ceci touche une salle du même étage : à l'est ou à l'ouest, au nord ou au sud */
function touches(
  { plan }: Lattice,
  stamp: Stamp,
  at: Where,
): { x: boolean; z: boolean } {
  const wide = (rect: Rect, x: number, z: number): Rect => ({
    ...{ x: rect.x - x, z: rect.z - z },
    ...{ w: rect.w + 2 * x, d: rect.d + 2 * z },
  });
  const found = { x: false, z: false };
  for (const hall of stamp.halls.map((one) => put(one, at))) {
    const { level = 0, tall = 1 } = hall;
    for (const other of plan.halls) {
      const low = other.level ?? 0;
      if (low >= level + tall || level >= low + (other.tall ?? 1)) {
        continue;
      }
      found.x ||= crosses(wide(hall, 1, 0), other);
      found.z ||= crosses(wide(hall, 0, 1), other);
    }
  }
  return found;
}
