import { Floor } from "../auto";
import {
  type Blueprint,
  type Gadget,
  type GadgetKind,
  HALF,
  type Place,
  type Where,
  isDoorway,
} from "../blueprint";
import { inspect } from "../check";
import { type Trial, addGadget, turnedOut, tryGadget } from "../gadgets";
import { GROUND, type Lattice } from "../lattice";
import { freshId, isLinked, lampGroups, link } from "../wires";
import type { Dice } from "./dice";

/** Combien de places on essaie avant de passer à autre chose */
const TRIES = 24;
/** Un pas de téléporteur mène loin (m) ; un tremplin vole d'autant */
const FAR = { portal: 13, spring: [4, 9] } as const;
/** Loin des départs, des armes et des soins : on n'y tombe pas sans l'avoir voulu (m) */
const APART = 1.6;
/** D'une porte à son bouton, le long du mur, et de chaque côté (m) */
const NEAR = { along: 1.6, out: 0.6 } as const;

type Maker = (floor: Floor, dice: Dice) => Blueprint | null;

const where = ({ x, z, level = 0 }: Place): Where => ({ x, z, level });

/** Ni sur un départ, ni sur une arme ou un soin */
const apart = ({ spawns, arms, kits = [] }: Blueprint, at: Place): boolean =>
  [...spawns, ...arms, ...kits].every(
    (one) =>
      (one.level ?? 0) !== (at.level ?? 0) ||
      Math.hypot(one.x - at.x, one.z - at.z) > APART,
  );

const keeps = (plan: Blueprint, gadget: Gadget): Blueprint => ({
  ...plan,
  gadgets: [...(plan.gadgets ?? []), gadget],
});

/** Un mécanisme qui va de `from` à `to`, exactement ; nul si quelque chose gêne */
function sent(
  { plan, lattice }: Floor,
  kind: GadgetKind,
  from: Place,
  to: Place,
): Gadget | null {
  const bare = { id: freshId(plan), kind, x: from.x, z: from.z };
  const start: Trial = tryGadget(plan, lattice, bare, "start", where(from));
  if (start.refused) {
    return null;
  }
  const { gadget, refused } = tryGadget(
    ...([plan, lattice, start.gadget, "end", where(to)] as const),
  );
  const same = (gadget.end?.level ?? 0) === (to.level ?? 0);
  return refused || !same || !apart(plan, gadget) || !apart(plan, gadget.end!)
    ? null
    : gadget;
}

/** Du dehors à un étage où l'on va déjà par un escalier : on peut toujours redescendre */
const leap: Maker = (floor, dice) => {
  const { plan, spots } = floor;
  const high = spots.filter(({ level }) => level > 0);
  const low = spots.filter(({ level, hall }) => level === 0 && hall === GROUND);
  const [least, most] = FAR.spring;
  for (let k = 0; k < TRIES && high.length > 0; k++) {
    const to = dice.pick(high);
    const near = low.filter((one) => {
      const far = Math.hypot(one.x - to.x, one.z - to.z);
      return far > least && far < most;
    });
    const gadget =
      near.length > 0 &&
      floor.sound(to) &&
      sent(floor, "spring", dice.pick(near), to);
    if (gadget) {
      return keeps(plan, gadget);
    }
  }
  return null;
};

/** Une plateforme le long d'une terrasse : elle monte et redescend toute seule */
const lift: Maker = (floor, dice) => {
  const { plan, lattice } = floor;
  const docks = lattice.halls
    .filter(({ roof, level }) => roof && level === 1)
    .flatMap(({ x, z, w, d }) => [
      ...range(w - 1).flatMap((k) => [
        { x: x + k + 1, z: z - 1 },
        { x: x + k + 1, z: z + d + 1 },
      ]),
      ...range(d - 1).flatMap((k) => [
        { x: x - 1, z: z + k + 1 },
        { x: x + w + 1, z: z + k + 1 },
      ]),
    ]);
  for (const at of dice.shuffled(docks).slice(0, TRIES)) {
    const gadget = sent(floor, "platform", at, { ...at, level: 1 });
    if (gadget) {
      return keeps(plan, gadget);
    }
  }
  return null;
};

/** D'un bout de la carte à l'autre */
const warp: Maker = (floor, dice) => {
  const { plan, lattice, spots } = floor;
  const { w, d } = lattice.bounds;
  const far = Math.max(FAR.portal, 0.5 * Math.max(w, d));
  for (let k = 0; k < TRIES && spots.length > 0; k++) {
    const [from, to] = [dice.pick(spots), dice.pick(spots)];
    const gadget =
      Math.hypot(from.x - to.x, from.z - to.z) > far &&
      sent(floor, "portal", from, to);
    if (
      gadget &&
      Math.hypot(gadget.end!.x - gadget.x, gadget.end!.z - gadget.z) >
        FAR.portal
    ) {
      return keeps(plan, turnedOut(plan, lattice, gadget));
    }
  }
  return null;
};

/** Les portes et les arches d'une salle, et combien elle en a */
function doorways(lattice: Lattice, at: number): Place[] {
  const { x, z, w, d, level } = lattice.halls[at]!;
  const found: Place[] = [];
  const see = (axis: "x" | "z", i: number, j: number) => {
    const { kind, part } = lattice.edge(level, axis, i, j);
    if (isDoorway(kind) && part === 0) {
      found.push(
        axis === "x" ? { x: i + 1, z: j, level } : { x: i, z: j + 1, level },
      );
    }
  };
  range(w).forEach((k) => [z, z + d].forEach((row) => see("x", x + k, row)));
  range(d).forEach((k) => [x, x + w].forEach((row) => see("z", row, z + k)));
  return found;
}

/** Une porte à bouton des deux côtés, ou un passage secret, dans une salle qui a une autre issue */
const door: Maker = (floor, dice) => shut(floor, dice, dice.chance(0.25));
const pivot: Maker = (floor, dice) => shut(floor, dice, true);

function shut(floor: Floor, dice: Dice, secret: boolean): Blueprint | null {
  const { plan, lattice } = floor;
  const rooms = plan.halls
    .map((_, at) => doorways(lattice, at))
    .filter(({ length }) => length > 1);
  const kind: GadgetKind = secret
    ? "secret"
    : dice.pick(["door", "gate"] as const);
  for (const at of dice.shuffled(rooms.flat()).slice(0, TRIES / 2)) {
    const id = freshId(plan);
    const bare = { id, kind, x: at.x, z: at.z };
    const { gadget, refused } = tryGadget(
      ...([plan, lattice, bare, "start", where(at)] as const),
    );
    if (refused || gadget.x !== at.x || gadget.z !== at.z) {
      continue;
    }
    const closed = keeps(plan, gadget);
    const done = secret ? closed : buttoned(closed, lattice, gadget, dice);
    if (done) {
      return done;
    }
  }
  return null;
}

/** Là où une arme attend, le plafond descend sur qui la prend */
const trap: Maker = ({ plan, lattice }, dice) => {
  for (const { x, z, level = 0 } of dice.shuffled(plan.arms)) {
    const home = lattice.homeAt(level, Math.floor(x), Math.floor(z)) ?? -1;
    const hall = lattice.halls[home];
    if (!hall) {
      continue;
    }
    const walls = [
      ...[hall.x + 0.5, hall.x + hall.w - 0.5].map((at) => ({ x: at, z })),
      ...[hall.z + 0.5, hall.z + hall.d - 0.5].map((at) => ({ x, z: at })),
    ];
    for (const at of dice.shuffled(walls)) {
      const made = addGadget(plan, lattice, "ceiling", { ...at, level });
      if ("plan" in made && inspect(made.plan).faults.length === 0) {
        return made.plan;
      }
    }
  }
  return null;
};

/** Un bouton de chaque côté de cette porte, reliés ; nul s'il manque un mur */
function buttoned(
  plan: Blueprint,
  lattice: Lattice,
  gadget: Gadget,
  dice: Dice,
): Blueprint | null {
  const { x, z, level = 0, to = "n", id } = gadget;
  const across = to === "n" || to === "s";
  let next = plan;
  for (const side of [-1, 1]) {
    const placed = dice.shuffled([-1, 1]).flatMap((way) => {
      const [along, out] = [way * NEAR.along, side * NEAR.out];
      const at = {
        ...(across
          ? { x: x + along, z: z + out }
          : { x: x + out, z: z + along }),
        level,
      };
      const made = addGadget(next, lattice, "button", at);
      if ("refused" in made) {
        return [];
      }
      const button = made.plan.gadgets![made.picked.at]!;
      const off = across ? button.z - z : button.x - x;
      // (au même mur que la porte, et bien de ce côté-ci)
      const good = Math.abs(Math.abs(off) - HALF) < 0.05 && off * side > 0;
      return good ? [{ made: made.plan, from: button.id }] : [];
    })[0];
    if (!placed) {
      return null;
    }
    const wired = link(placed.made, lattice, placed.from, { gadget: id });
    if ("refused" in wired) {
      return null;
    }
    next = wired.plan;
  }
  return next;
}

/** Un interrupteur près d'une porte, pour les lampes de sa salle */
const light: Maker = (floor, dice) => {
  const { plan, lattice } = floor;
  const lit = lampGroups(plan, lattice).filter(([lamp]) => {
    const { x, z, level = 0 } = plan.things![lamp!]!;
    const home = lattice.homeAt(level, Math.floor(x), Math.floor(z));
    return home !== null && home >= 0;
  });
  for (const [lamp] of dice.shuffled(lit)) {
    const { x, z, level = 0 } = plan.things![lamp!]!;
    const home = lattice.homeAt(level, Math.floor(x), Math.floor(z))!;
    const hall = lattice.halls[home]!;
    const middle = { x: hall.x + hall.w / 2, z: hall.z + hall.d / 2 };
    for (const near of dice.shuffled(doorways(lattice, home))) {
      // (à deux pas de la porte, vers l'intérieur)
      const [dx, dz] = [middle.x - near.x, middle.z - near.z];
      const flat =
        Math.abs(near.z - hall.z) < 0.1 || near.z === hall.z + hall.d;
      const at = flat
        ? {
            x: near.x + Math.sign(dx || 1) * 1.6,
            z: near.z + Math.sign(dz) * 0.6,
          }
        : {
            x: near.x + Math.sign(dx) * 0.6,
            z: near.z + Math.sign(dz || 1) * 1.6,
          };
      const made = addGadget(plan, lattice, "button", { ...at, level });
      if ("refused" in made) {
        continue;
      }
      const button = made.plan.gadgets![made.picked.at]!;
      const inside =
        lattice.homeAt(level, Math.floor(button.x), Math.floor(button.z)) ===
        home;
      const wired =
        inside && link(made.plan, lattice, button.id, { lamp: lamp! });
      if (
        wired &&
        "plan" in wired &&
        isLinked(wired.plan, lattice, button.id, { lamp: lamp! })
      ) {
        return wired.plan;
      }
    }
  }
  return null;
};

const range = (count: number): number[] =>
  Array.from({ length: Math.max(0, count) }, (_, k) => k);

/**
 * Ce qu'une villa a toujours : un mur qui pivote, un plafond qui descend ; la ville et le
 * bunker, une pièce derrière un mur.
 */
const ALWAYS = {
  "manor/": { secret: pivot, ceiling: trap },
  "alley/": { secret: pivot },
  "planet/": { secret: pivot },
} as const;
/** Ceux qui manquent encore à cette carte ; rien dans les autres univers */
const missing = ({ halls, gadgets = [] }: Blueprint): readonly Maker[] =>
  Object.entries(ALWAYS)
    .filter(([era]) => halls.some(({ dress }) => dress.startsWith(era)))
    .flatMap(([, makers]) => Object.entries(makers))
    .filter(([kind]) => !gadgets.some((one) => one.kind === kind))
    .map(([, make]) => make);

/** Un ou deux mécanismes utiles dans une carte finie ; elle reste sans défaut */
export function rigged(plan: Blueprint, dice: Dice): Blueprint {
  let next = missing(plan).reduce((made, make) => {
    const more = make(new Floor(made), dice);
    return more && inspect(more).faults.length === 0 ? more : made;
  }, plan);
  let left = dice.int(1, 2);
  // (faute de toit où monter ou de lampe à éteindre, on passe au suivant)
  const makers = [
    ...dice.shuffled([dice.pick([leap, lift]), warp, door, light]),
    ...[lift, leap],
  ];
  const used = new Set<Maker>();
  for (const make of makers) {
    if (left === 0) {
      break;
    }
    const made = used.has(make) ? null : make(new Floor(next), dice);
    used.add(make);
    if (made && inspect(made).faults.length === 0) {
      next = made;
      left--;
    }
  }
  return next;
}
