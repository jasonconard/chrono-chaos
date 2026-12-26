import {
  type Blueprint,
  type Circuit,
  type Gadget,
  type GadgetKind,
  MOST_WORKS,
  type Thing,
  type Wire,
} from "./blueprint";
import { LAMPS } from "./lamps";
import { GROUND, type Lattice } from "./lattice";
import { isSource } from "./gadget-kinds";
import { isSwitch } from "./works";

/** Ce qu'un fil peut commander : un mécanisme (`id`), ou une lampe (rang dans `things`) */
export type Target = { readonly gadget: number } | { readonly lamp: number };
/** Trop de groupes de lampes, trop de fils, trop de caméras ; ou ces deux-là n'ont rien à se dire */
export type WireRefusal = "circuits" | "wires" | "eyes" | "sort";
/** Un circuit de lampes ; le 0 n'en est pas un : elles restent allumées */
type Group = Exclude<Circuit, 0>;

/** Un ordinateur montre autant de caméras (SCREEN.most, sim/screens.ts) */
export const SEEN = 3;

/** Un déclencheur commande une machine ; un ordinateur, seulement des caméras */
export const suits = (from: GadgetKind, to: GadgetKind): boolean =>
  from === "computer"
    ? to === "camera"
    : isSwitch(from) && !isSource(to) && to !== "camera";

const GROUPS: readonly Group[] = [1, 2, 3];

export const isLamp = ({ piece }: Thing): boolean =>
  Object.hasOwn(LAMPS, piece);

/** Où brille une lampe : sa salle ou l'étage de son bâtiment ; dehors, elle est seule */
function placeOf(lattice: Lattice, { x, z, level = 0 }: Thing): string | null {
  const home = lattice.homeAt(level, Math.floor(x), Math.floor(z));
  if (home === null || home === GROUND || lattice.halls[home]?.roof) {
    return null;
  }
  // (une salle de deux étages n'a qu'un circuit, chaque étage d'un bâtiment a le sien)
  return home >= 0 ? `${home}` : `${home} ${level}`;
}

/** Les lampes d'une carte, salle par salle : leurs rangs dans `things` */
export function lampGroups(
  { things = [] }: Blueprint,
  lattice: Lattice,
): readonly (readonly number[])[] {
  const groups = new Map<string, number[]>();
  things.forEach((thing, at) => {
    if (isLamp(thing)) {
      const place = placeOf(lattice, thing) ?? `seule ${at}`;
      groups.set(place, [...(groups.get(place) ?? []), at]);
    }
  });
  return [...groups.values()];
}

/** Les lampes qui s'allument avec celle-ci */
export const lampsWith = (
  plan: Blueprint,
  lattice: Lattice,
  lamp: number,
): readonly number[] =>
  lampGroups(plan, lattice).find((group) => group.includes(lamp)) ?? [];

/** Le circuit de ces lampes ; 0 si rien ne les commande */
export const circuitOf = (
  { things = [] }: Blueprint,
  group: readonly number[],
): Circuit => group.map((at) => things[at]?.circuit ?? 0).find(Boolean) ?? 0;

const sameWire = (a: Wire, b: Wire) =>
  a.from === b.from &&
  ("to" in a
    ? "to" in b && a.to === b.to
    : "lamps" in b && a.lamps === b.lamps);

/** Le fil qui relie déjà ces deux-là ; nul s'il n'y en a pas */
function wireOf(
  plan: Blueprint,
  lattice: Lattice,
  from: number,
  target: Target,
): Wire | null {
  if ("gadget" in target) {
    return { from, to: target.gadget };
  }
  const circuit = circuitOf(plan, lampsWith(plan, lattice, target.lamp));
  return circuit === 0 ? null : { from, lamps: circuit };
}

export function isLinked(
  plan: Blueprint,
  lattice: Lattice,
  from: number,
  target: Target,
): boolean {
  const wire = wireOf(plan, lattice, from, target);
  return !!wire && !!plan.wires?.some((one) => sameWire(one, wire));
}

/** Tire un fil d'un déclencheur vers ce qu'il commandera ; le même fil, il le retire */
export function link(
  map: Blueprint,
  lattice: Lattice,
  from: number,
  target: Target,
): { readonly plan: Blueprint } | { readonly refused: WireRefusal } {
  // (un circuit que rien ne commande est libre)
  const plan = swept(map);
  const { wires = [], things = [] } = plan;
  if (isLinked(plan, lattice, from, target)) {
    const gone = wireOf(plan, lattice, from, target)!;
    return {
      plan: swept({
        ...plan,
        wires: wires.filter((one) => !sameWire(one, gone)),
      }),
    };
  }
  const kindOf = (id: number) =>
    plan.gadgets?.find((one) => one.id === id)?.kind;
  const [source, aim] = [
    kindOf(from),
    "gadget" in target ? kindOf(target.gadget) : null,
  ];
  if (!source || (aim ? !suits(source, aim) : !isSwitch(source))) {
    return { refused: "sort" };
  }
  if (
    source === "computer" &&
    wires.filter((wire) => wire.from === from).length >= SEEN
  ) {
    return { refused: "eyes" };
  }
  if (wires.length >= MOST_WORKS.wires) {
    return { refused: "wires" };
  }
  if ("gadget" in target) {
    return {
      plan: { ...plan, wires: [...wires, { from, to: target.gadget }] },
    };
  }
  const group = lampsWith(plan, lattice, target.lamp);
  const lamps = circuitOf(plan, group) || freeCircuits(plan)[0];
  return lamps
    ? {
        plan: {
          ...plan,
          things: things.map((one, at) =>
            group.includes(at) && one.circuit !== lamps
              ? { ...one, circuit: lamps }
              : one,
          ),
          wires: [...wires, { from, lamps }],
        },
      }
    : { refused: "circuits" };
}

/** Les circuits que rien n'utilise */
export const freeCircuits = ({
  things = [],
  wires = [],
}: Blueprint): readonly Group[] =>
  GROUPS.filter(
    (group) =>
      !things.some(({ circuit }) => circuit === group) &&
      !wires.some((wire) => "lamps" in wire && wire.lamps === group),
  );

/** Ce qu'un déclencheur commande : des mécanismes, et tant de lampes */
export function servedBy(
  { gadgets = [], things = [], wires = [] }: Blueprint,
  from: number,
): { readonly gadgets: readonly Gadget[]; readonly lamps: number } {
  const own = wires.filter((wire) => wire.from === from);
  return {
    gadgets: gadgets.filter(({ id }) =>
      own.some((wire) => "to" in wire && wire.to === id),
    ),
    lamps: things.filter(
      (one) =>
        isLamp(one) &&
        own.some((wire) => "lamps" in wire && wire.lamps === one.circuit),
    ).length,
  };
}

/** Les caméras que montre cet ordinateur : celles de ses fils, sinon les premières */
export function camerasOf(
  { gadgets = [], wires = [] }: Blueprint,
  { id }: Gadget,
): readonly Gadget[] {
  const all = gadgets.filter(({ kind }) => kind === "camera");
  const own = wires.flatMap((wire) =>
    wire.from === id && "to" in wire
      ? (all.find((one) => one.id === wire.to) ?? [])
      : [],
  );
  return own.length > 0 ? own : all.slice(0, SEEN);
}

/** Les ordinateurs qui montrent cette caméra */
export const seenBy = (plan: Blueprint, { id }: Gadget): readonly Gadget[] =>
  (plan.gadgets ?? []).filter(
    (one) =>
      one.kind === "computer" &&
      camerasOf(plan, one).some((camera) => camera.id === id),
  );

/** Les fils qui vont de l'un à l'autre de ceux qui se relient, une fois chacun */
export function soundWires({
  gadgets = [],
  things = [],
  wires = [],
}: Pick<Blueprint, "gadgets" | "things" | "wires">): readonly Wire[] {
  const kinds = new Map(gadgets.map(({ id, kind }) => [id, kind]));
  const lit = new Set(
    things.flatMap((one) => (isLamp(one) ? (one.circuit ?? 0) : [])),
  );
  const shown = new Map<number, number>();
  return wires.filter((wire, at) => {
    const source = kinds.get(wire.from);
    const aim = "to" in wire ? kinds.get(wire.to) : null;
    const sound =
      !!source &&
      ("to" in wire
        ? !!aim && suits(source, aim)
        : isSwitch(source) && lit.has(wire.lamps)) &&
      wires.findIndex((one) => sameWire(one, wire)) === at;
    if (!sound || source !== "computer") {
      return sound;
    }
    const count = (shown.get(wire.from) ?? 0) + 1;
    shown.set(wire.from, count);
    return count <= SEEN;
  });
}

/** Sans les fils qui ne mènent à rien ; une lampe que rien ne commande reste allumée */
export function swept(plan: Blueprint): Blueprint {
  const { things = [], wires = [] } = plan;
  const kept = soundWires(plan);
  const led = new Set(
    kept.flatMap((wire) => ("lamps" in wire ? wire.lamps : [])),
  );
  const loose = ({ circuit = 0 }: Thing) => circuit !== 0 && !led.has(circuit);
  return {
    ...plan,
    ...(kept.length < wires.length ? { wires: kept } : {}),
    ...(things.some(loose)
      ? {
          things: things.map((one) =>
            loose(one) ? { ...one, circuit: undefined } : one,
          ),
        }
      : {}),
  };
}

/** Une lampe là où il n'y en avait pas */
const spotOf = ({ piece, x, y = 0, z, level = 0 }: Thing) =>
  [piece, x, y, z, level].join(" ");

/**
 * Remet les fils en ordre après un geste : une lampe qui arrive dans une salle en prend le
 * circuit, et les fils sans bout s'en vont. La même carte s'il n'y a rien à faire.
 */
export function tidied(
  before: Blueprint,
  after: Blueprint,
  latticeOf: () => Lattice,
): Blueprint {
  const parts = ["things", "gadgets", "wires"] as const;
  if (parts.every((part) => before[part] === after[part])) {
    return after;
  }
  const joined = welcomed(before, after, latticeOf);
  const clean = swept(joined);
  return parts.every((part) => clean[part] === after[part]) ? after : clean;
}

function welcomed(
  { things: old = [] }: Blueprint,
  plan: Blueprint,
  latticeOf: () => Lattice,
): Blueprint {
  const { things = [] } = plan;
  const commanded = [...old, ...things].some(({ circuit }) => circuit);
  if (!commanded || old === things) {
    return plan;
  }
  const known = new Set(old.map(spotOf));
  const fresh = new Set(
    things.flatMap((one, at) =>
      isLamp(one) && !known.has(spotOf(one)) ? at : [],
    ),
  );
  if (fresh.size === 0) {
    return plan;
  }
  const next = new Map<number, Circuit>();
  for (const group of lampGroups(plan, latticeOf())) {
    const settled = group.filter((at) => !fresh.has(at));
    if (settled.length > 0) {
      const circuit = circuitOf(plan, settled);
      group
        .filter((at) => fresh.has(at) && (things[at]!.circuit ?? 0) !== circuit)
        .forEach((at) => next.set(at, circuit));
    }
  }
  return next.size === 0
    ? plan
    : {
        ...plan,
        things: things.map((one, at) =>
          next.has(at) ? { ...one, circuit: next.get(at) || undefined } : one,
        ),
      };
}

/** Un numéro que personne n'a eu : ni un mécanisme, ni un fil */
export const freshId = ({ gadgets = [], wires = [] }: Blueprint): number =>
  1 +
  Math.max(
    0,
    ...gadgets.map(({ id }) => id),
    ...wires.flatMap((wire) =>
      "to" in wire ? [wire.from, wire.to] : wire.from,
    ),
  );
