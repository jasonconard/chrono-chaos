import { Floor, fill, gap, lonelyIn } from "./auto";
import { setSpan } from "./bays";
import {
  type Blueprint,
  type Choice,
  FLIGHT,
  type Flight,
  type Place,
  SIDES,
  STOREY,
  type Side,
  flightRect,
} from "./blueprint";
import { type Fault, inspect, isByHand, isCramped, lostIn } from "./check";
import { Clutter, hullOf, hullsIn } from "./clutter";
import { moveGadget, removeGadget, withEnd, withGadget } from "./gadgets";
import { Lattice, crosses, each } from "./lattice";
import { pitsOf, rampsOut, slopesOut } from "./pits";
import { isPoint, placeAt, pointsOf, removePoint, shifted } from "./points";
import { emerges, landing, stands } from "./stairs";
import { place } from "./stamp";

/** Combien d'essais complets avant d'abandonner : chacun refait les chemins */
const TRIES = 6;
/** Ce qui est posé sur un objet le suit : à cette hauteur près (m) */
const RESTS = 0.15;
/** Une arrivée bouchée se cherche une place jusque-là (cases) */
const AROUND = 4;
/** Deux points de la même sorte ne se touchent pas (m) */
const APART = 1;

/** Corrige ce défaut ; rend la même carte quand rien ne tient, ou que ce peut être voulu */
export function repair(plan: Blueprint, fault: Fault): Blueprint {
  if (isByHand(fault)) {
    return plan;
  }
  if (fault.kind === "broken") {
    return removeGadget(plan, fault.pick.at);
  }
  if (fault.kind === "unseen") {
    return removePoint(plan, fault.pick);
  }
  if (fault.kind === "blocked") {
    return rerouted(plan, fault.pick.at) ?? removeGadget(plan, fault.pick.at);
  }
  const floor = new Floor(plan);
  switch (fault.kind) {
    case "lonely":
      return opened(floor, fault.hall) ?? plan;
    case "cramped":
      return widened(floor, fault.hall) ?? plan;
    case "lost":
      return moved(floor, fault.pick);
    case "pit":
      return climbed(floor, fault.at) ?? plan;
    default:
      return fill(floor, [fault.kind]);
  }
}

/** Corrige tout ce qui peut l'être */
export function repairAll(plan: Blueprint): Blueprint {
  let now = plan;
  // (chacun une fois : ce qui n'a pas de solution ne revient pas sans fin)
  const given = new Set<string>();
  for (;;) {
    const left = inspect(now).faults.filter(
      (one) => !isByHand(one) && !given.has(JSON.stringify(one)),
    );
    if (left.length === 0) {
      return now;
    }
    // Les fosses, les salles et les points perdus d'abord : ce qui manque en profite
    const first =
      left.find(({ kind }) => kind === "pit") ??
      left.find((one) => "hall" in one || "pick" in one);
    const done = first ? [first] : left;
    done.forEach((one) => given.add(JSON.stringify(one)));
    now = first
      ? repair(now, first)
      : fill(
          new Floor(now),
          left.flatMap((one) =>
            "want" in one && !isByHand(one) ? [one.kind] : [],
          ),
        );
  }
}

/** Fait ressortir de cette fosse : par une rampe, ou, faute de place, par un bord adouci */
function climbed(floor: Floor, at: Place): Blueprint | null {
  const pits = pitsOf(floor);
  const pit = pits.find((one) => one.at.x === at.x && one.at.z === at.z);
  if (!pit) {
    return null;
  }
  const lost = lostIn(floor).length;
  const suits = (after: Floor) =>
    pitsOf(after).length < pits.length && lostIn(after).length <= lost;
  const tried = function* (all: readonly (() => Blueprint)[]) {
    for (const make of all) {
      yield make();
    }
  };
  return (
    firstOf(floor, tried(rampsOut(floor, pit)), suits) ??
    firstOf(floor, tried(slopesOut(floor, pit)), suits)
  );
}

/** Lui trouve une arrivée libre : autour de la sienne, sinon tout près de lui */
function rerouted(plan: Blueprint, at: number): Blueprint | null {
  const lattice = new Lattice(plan);
  const gadget = plan.gadgets?.[at];
  if (!gadget?.end) {
    return null;
  }
  const { x, z, level = 0 } = gadget.end;
  const wide = 2 * AROUND + 1;
  const around = Array.from({ length: wide ** 2 }, (_, k) => ({
    x: x + (k % wide) - AROUND,
    z: z + Math.floor(k / wide) - AROUND,
  })).sort(
    (a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z),
  );
  for (const spot of around) {
    const outcome = moveGadget(plan, lattice, at, "end", { ...spot, level });
    if ("plan" in outcome) {
      return outcome.plan;
    }
  }
  const next = withEnd(plan, lattice, gadget);
  return typeof next === "string" ? null : withGadget(plan, at, next);
}

/** Met ce point à l'endroit le plus proche où l'on arrive */
function moved(floor: Floor, pick: Choice): Blueprint {
  const { plan } = floor;
  const place = isPoint(pick) && pointsOf(plan, pick.kind)[pick.at];
  if (!place) {
    return plan;
  }
  floor.forget(pointsOf(plan, pick.kind).filter((one) => one !== place));
  const spot = floor.take((one) =>
    one.far < APART ? 0 : 1 / (1 + gap(one, place)),
  );
  return spot ? shifted(plan, pick, placeAt(spot)) : plan;
}

/** Sans ces objets, ni ce qui est posé dessus */
function without(plan: Blueprint, gone: readonly number[]): Blueprint {
  const things = plan.things ?? [];
  const left = new Set(gone);
  // (une caisse sur une caisse sur une caisse)
  for (const at of left) {
    const base = things[at]!;
    const hull = hullOf(base);
    things.forEach((one, k) => {
      const { x, z, y = 0, level = 0 } = one;
      if (
        hull &&
        y > (base.y ?? 0) &&
        level === (base.level ?? 0) &&
        crosses({ x, z, w: 0, d: 0 }, hull) &&
        Math.abs(level * STOREY + y - hull.top) < RESTS
      ) {
        left.add(k);
      }
    });
  }
  return { ...plan, things: things.filter((_, k) => !left.has(k)) };
}

/** Retire ce qui bouche cette salle, le moins possible */
function emptied(from: Floor, hall: number): Blueprint | null {
  let [floor, done]: [Floor, Blueprint | null] = [from, null];
  for (let tries = 0; tries < TRIES; tries++) {
    if (floor.enters(hall) && !isCramped(floor, hall)) {
      return done;
    }
    const things = Clutter.of(floor, hall).blockers(hall);
    if (!things?.length) {
      return done;
    }
    done = without(floor.plan, things);
    floor = new Floor(done);
  }
  return done;
}

/** Le premier de ces changements qui convient, sans enfermer personne d'autre */
function firstOf(
  floor: Floor,
  tried: Iterable<Blueprint>,
  suits: (after: Floor) => boolean,
): Blueprint | null {
  const lonely = lonelyIn(floor);
  let count = 0;
  for (const next of tried) {
    const after = new Floor(next);
    if (suits(after) && lonelyIn(after).every((one) => lonely.includes(one))) {
      return next;
    }
    if (++count >= TRIES) {
      break;
    }
  }
  return null;
}

/** Rend le sol de cette salle : sans les objets qui le coupent, sinon par une autre porte */
function widened(floor: Floor, hall: number): Blueprint | null {
  const cleared = emptied(floor, hall);
  if (cleared && !isCramped(new Floor(cleared), hall)) {
    return cleared;
  }
  const doors = doorsOf(floor, hall).filter((way) => way.reached && way.free);
  return (
    firstOf(
      floor,
      doors.map((way) => way.open()),
      (after) => !isCramped(after, hall),
    ) ?? cleared
  );
}

/** Fait entrer dans cette salle, et en ressortir */
function opened(
  floor: Floor,
  hall: number,
  seen: ReadonlySet<number> = new Set(),
): Blueprint | null {
  const lonely = lonelyIn(floor);
  const works = (tried: Iterable<Blueprint>) =>
    firstOf(floor, tried, (after) => after.enters(hall));
  const cleared = emptied(floor, hall);
  const ways = doorsOf(floor, hall);
  const direct =
    (cleared && works([cleared])) ??
    works(ways.filter((way) => way.reached).map((way) => way.open())) ??
    works(climbs(floor, hall));
  if (direct) {
    return direct;
  }
  // Par une autre salle fermée, qu'on ouvre ensuite (une porte par voisine suffit)
  const met = new Set(seen);
  for (const { next, open } of ways) {
    if (next !== null && lonely.includes(next) && !met.has(next)) {
      met.add(next);
      const through = opened(new Floor(open()), next, new Set([...seen, hall]));
      if (through && new Floor(through).enters(hall)) {
        return through;
      }
    }
  }
  return null;
}

/** Une porte possible, et où elle mène */
interface Way {
  /** Le rang de la voisine ; nul : dehors ou sur une terrasse */
  readonly next: number | null;
  /** On y marche déjà */
  readonly reached: boolean;
  /** Elle donne dans le plus grand morceau de la salle, pas derrière un meuble */
  readonly free: boolean;
  readonly worth: number;
  open(): Blueprint;
}

/** Vers l'extérieur de la salle, à ce côté */
const OUT: Readonly<Record<Side, readonly [x: number, z: number]>> = {
  ...{ n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] },
};

/** Les portes qu'on peut percer dans cette salle, la meilleure d'abord */
function doorsOf(floor: Floor, hall: number): readonly Way[] {
  const { plan, lattice } = floor;
  const { x, z, w, d, level } = lattice.halls[hall]!;
  const clutter = Clutter.of(floor, hall);
  const pocket = clutter.pocket(hall);
  const ways: Way[] = [];
  for (const side of SIDES) {
    const [dx, dz] = OUT[side];
    const across = dx === 0;
    const long = across ? w : d;
    const line = { n: z, s: z + d, w: x, e: x + w }[side];
    /** Une place à `far` mètres du mur, dehors si c'est positif */
    const spot = (along: number, far: number) => ({
      ...(across
        ? { x: x + along, z: line + far * dz }
        : { x: line + far * dx, z: z + along }),
      level,
    });
    const cellAt = (along: number, far: number) => {
      const { x: i, z: j } = spot(along, far);
      return stands(lattice, level, Math.floor(i), Math.floor(j))
        ? lattice.cell(level, Math.floor(i), Math.floor(j))
        : null;
    };
    for (let at = 0; at + 2 <= long; at++) {
      const sides = [at + 0.5, at + 1.5];
      const [one, two] = sides.map((along) => cellAt(along, 0.5));
      const within = sides.every((along) => cellAt(along, -0.5));
      if (!within || !one || one.hall !== two?.hall) {
        continue;
      }
      const free = [at + 0.75, at + 1.25].every((along) =>
        pocket.has(clutter.key(spot(along, -0.75))),
      );
      const walked = [at + 0.75, at + 1.25].every(
        (along) => clutter.nooks.get(clutter.key(spot(along, 0.75)))?.reached,
      );
      const room = one.hall in plan.halls;
      ways.push({
        next: room ? one.hall : null,
        reached: walked,
        free,
        worth:
          (room ? 2 : 0) +
          (free ? 4 : 0) -
          // (au milieu du mur, si on peut)
          Math.abs(at + 1 - long / 2) / long,
        open: () => setSpan(plan, lattice, hall, side, { at, long: 2 }, "door"),
      });
    }
  }
  return ways.sort((a, b) => b.worth - a.worth);
}

/** Les cartes avec un escalier de plus, qui part de cette salle ou qui y arrive */
function* climbs(floor: Floor, hall: number): Generator<Blueprint> {
  const { plan, lattice } = floor;
  const { x, z, w, d, level } = lattice.halls[hall]!;
  const found: { flight: Flight; worth: number }[] = [];
  const { long } = FLIGHT;
  for (const from of [level, level - 1]) {
    for (const to of SIDES) {
      each(
        { x: x - long, z: z - long, w: w + 2 * long, d: d + 2 * long },
        (i, j) => {
          const flight = { x: i, z: j, level: from, to };
          const worth = seems(floor, flight, hall);
          if (worth !== null) {
            found.push({ flight, worth });
          }
        },
      );
    }
  }
  found.sort((a, b) => b.worth - a.worth);
  for (const { flight } of found) {
    const { x: i, z: j, level: from = 0, to } = flight;
    const { w: wide, d: deep } = flightRect(flight);
    const stamp = {
      ...{ w: wide, d: deep, halls: [], spawns: [], arms: [] },
      flights: [{ x: 0, z: 0, to }],
    };
    const outcome = place(plan, stamp, { x: i, z: j, level: from });
    if ("plan" in outcome) {
      yield outcome.plan;
    }
  }
}

/** Un premier tri, sans refaire l'appareil : nul s'il ne tient pas, sinon ce qu'il vaut */
function seems(floor: Floor, flight: Flight, hall: number): number | null {
  const { plan, lattice } = floor;
  const { level = 0 } = flight;
  const steps = flightRect(flight);
  const [foot, top] = [landing(flight, false), landing(flight, true)];
  const own = homeOf(lattice, level, steps);
  const above = homeOf(lattice, level + 1, top);
  if (
    own === null ||
    above === null ||
    (own === hall) === (above === hall) ||
    own !== homeOf(lattice, level, foot) ||
    !emerges(lattice, flight)
  ) {
    return null;
  }
  // (l'autre bout doit déjà se rejoindre)
  const [far, up] = own === hall ? [top, level + 1] : [foot, level];
  let walked = 0;
  each(far, (i, j) => {
    walked += floor.at({ x: i + 0.75, z: j + 0.75, level: up }) ? 1 : 0;
  });
  if (walked === 0) {
    return null;
  }
  const { x, z, w, d } = lattice.halls[hall]!;
  const flush =
    steps.x === x ||
    steps.z === z ||
    steps.x + steps.w === x + w ||
    steps.z + steps.d === z + d;
  const lost = [
    ...[steps, foot].flatMap((rect) => hullsIn(plan, level, rect)),
    ...[steps, top].flatMap((rect) => hullsIn(plan, level + 1, rect)),
  ].length;
  return walked / 4 + (flush ? 1 : 0) - 2 * lost;
}

/** La salle de toutes ces cases, si l'on s'y tient partout */
function homeOf(
  lattice: Lattice,
  level: number,
  rect: ReturnType<typeof flightRect>,
): number | null {
  const found = new Set<number | null>();
  each(rect, (i, j) =>
    found.add(
      stands(lattice, level, i, j) ? lattice.cell(level, i, j)!.hall : null,
    ),
  );
  const [first] = found;
  return found.size === 1 ? first! : null;
}
