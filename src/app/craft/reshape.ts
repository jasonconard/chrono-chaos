import { type Blueprint, type Place, STOREY, type Thing } from "./blueprint";
import { levelled, round } from "./contents";
import { GROUND, Lattice } from "./lattice";
import { objectOf } from "./objects";
import type { Relief, Shape } from "./relief";
import { placed } from "./thing-box";
import { ridersOf } from "./things";

/** Le sol sous cet objet, au plus bas : en pente, il s'enfonce un peu au lieu de flotter */
export function footing(relief: Relief, thing: Thing): number {
  const spec = objectOf(thing.piece);
  if (relief.flat || !spec) {
    return 0;
  }
  const [x0, , z0, x1, , z1] = placed(spec.box, thing);
  return relief.range(x0, z0, x1, z1)[0];
}

/**
 * La même carte avec ce nouveau terrain. En plein air, les objets montent ou descendent
 * avec le sol, et emportent ce qui est posé dessus. Un plateau d'un étage est du sol au
 * premier : ce qui s'y trouve change d'étage.
 */
export function reshape(
  plan: Blueprint,
  change: Partial<Omit<Shape, "ground">>,
  before = new Lattice(plan),
): Blueprint {
  const next = { ...plan, ...change };
  const after = new Lattice(next);
  const cell = ({ x, z }: Place) => [Math.floor(x), Math.floor(z)] as const;
  const outdoors = (one: Place): boolean =>
    before.homeAt(one.level ?? 0, ...cell(one)) === GROUND;
  const floorOf = (one: Place): number =>
    after.cell(1, ...cell(one))?.hall === GROUND ? 1 : 0;

  // De combien monte chaque objet : le sien, ou celui de ce qui le porte
  const { things = [] } = plan;
  const lifts = new Map<number, number>();
  things.forEach((thing, at) => {
    if (outdoors(thing)) {
      const up = footing(after.relief, thing) - footing(before.relief, thing);
      lifts.set(at, up);
    }
  });
  for (const [at, up] of [...lifts]) {
    ridersOf(plan, at).forEach((rider) => lifts.set(rider, up));
  }
  const moved = things.map((thing, at): Thing => {
    const { level = 0, y = 0 } = thing;
    const up = lifts.get(at);
    const floor = floorOf(thing);
    return up === undefined || (up === 0 && floor === level)
      ? thing
      : {
          ...thing,
          ...levelled(floor),
          y: round((level - floor) * STOREY + y + up),
        };
  });
  const settled = <T extends Place>(one: T): T =>
    outdoors(one) && floorOf(one) !== (one.level ?? 0)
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
