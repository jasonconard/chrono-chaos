import { type Blueprint, type Place, STOREY, type Thing } from "./blueprint";
import { TALL, levelled, round } from "./contents";
import { earthIn } from "./earth";
import { objectOf } from "./objects";
import { type Relief, type Shape, isUpper, reliefOf } from "./relief";
import { placed } from "./thing-box";
import { rootsOf } from "./things";

/** Le sol sous cet objet, au plus bas : en pente, il s'enfonce un peu au lieu de flotter */
export function footing(relief: Relief, thing: Thing): number {
  const spec = objectOf(thing.piece);
  if (relief.flat || !spec) {
    return 0;
  }
  const [x0, , z0, x1, , z1] = placed(spec.box, thing);
  return relief.range(x0, z0, x1, z1)[0];
}

/** Il se tient debout : ce qui s'accroche à un mur ou au plafond ne suit pas le sol */
const isStanding = ({ piece }: Thing): boolean => {
  const { hold } = objectOf(piece) ?? {};
  return hold === "floor" || hold === "top";
};

/**
 * La même carte avec ce nouveau terrain. En plein air, les objets montent ou descendent
 * avec le sol, et emportent ce qui est posé dessus. Un plateau d'un étage est du sol au
 * premier : ce qui s'y trouve change d'étage. Assez rapide pour suivre un doigt.
 */
export function reshape(
  plan: Blueprint,
  change: Partial<Omit<Shape, "ground">>,
): Blueprint {
  const next = { ...plan, ...change };
  const [before, after] = [reliefOf(plan), reliefOf(next)];
  if (before === after || (before.flat && after.flat)) {
    return next;
  }
  const earth = earthIn(plan);
  const outdoors = ({ x, z, level = 0 }: Place): boolean =>
    earth(Math.floor(x), Math.floor(z)) === level;
  const floorOf = ({ x, z }: Place): number =>
    isUpper(after, Math.floor(x), Math.floor(z)) ? 1 : 0;

  // De combien monte chaque objet : le sien, ou celui de ce qui le porte
  const { things = [] } = plan;
  const roots = rootsOf(things);
  const known = new Map<number, { up: number; floor: number } | null>();
  const shiftOf = (at: number) => {
    let shift = known.get(at);
    if (shift === undefined) {
      const thing = things[at]!;
      const up = footing(after, thing) - footing(before, thing);
      const floor = floorOf(thing);
      const still = up === 0 && floor === (thing.level ?? 0);
      shift =
        still || !isStanding(thing) || !outdoors(thing) ? null : { up, floor };
      known.set(at, shift);
    }
    return shift;
  };
  const moved = things.map((thing, at): Thing => {
    const shift = shiftOf(roots[at]!);
    if (!shift) {
      return thing;
    }
    const { level = 0 } = thing;
    const y = (level - shift.floor) * STOREY + (thing.y ?? 0) + shift.up;
    return {
      ...thing,
      ...levelled(shift.floor),
      // (jamais plus haut que ce qu'une carte sait relire)
      y: round(Math.max(-TALL, Math.min(TALL, y))) || 0,
    };
  });
  const settled = <T extends Place>(one: T): T =>
    floorOf(one) !== (one.level ?? 0) && outdoors(one)
      ? { ...one, ...levelled(floorOf(one)) }
      : one;
  return {
    ...next,
    ...(plan.things ? { things: moved } : {}),
    spawns: plan.spawns.map(settled),
    arms: plan.arms.map(settled),
    ...(plan.kits ? { kits: plan.kits.map(settled) } : {}),
    ...(plan.areas ? { areas: plan.areas.map(settled) } : {}),
    ...(plan.bases ? { bases: plan.bases.map(settled) } : {}),
    ...(plan.gates ? { gates: plan.gates.map(settled) } : {}),
  };
}
