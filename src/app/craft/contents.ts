import {
  type Blueprint,
  type Place,
  type Side,
  type Sign,
  STOREY,
  type Thing,
  type Where,
} from "./blueprint";
import { dressOf } from "./dresses";
import type { Built, Lattice } from "./lattice";
import { objectOf } from "./objects";
import { stands } from "./stairs";

/** Ce qu'on pose dans les salles, ou dehors */
export type Contents = Pick<
  Blueprint,
  | ("things" | "signs")
  | ("spawns" | "arms" | "kits" | "areas" | "bases" | "gates" | "marks")
>;

/** La même chose, escaliers compris */
export type Loose = Contents & Pick<Blueprint, "flights">;

/** Au millimètre : tourner et déplacer ne laissent pas de poussière dans les nombres */
export const round = (v: number) => Math.round(v * 1000) / 1000;

/** L'étage 0 ne s'écrit pas */
export const levelled = (level: number) => ({ level: level || undefined });

/**
 * L'étage où se trouve vraiment ce qui est posé à cette hauteur. Sous le rez-de-chaussée,
 * c'est au fond d'une fosse : une cave a son propre étage.
 */
export const storey = (level: number, y: number) =>
  level + Math.max(Math.floor(y / STOREY + 1e-6), level === 0 ? 0 : -Infinity);

const WAY: Readonly<Record<Side, readonly [x: number, z: number]>> = {
  ...{ n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] },
};
/** Rien ne se pose plus haut, ni n'est plus grand (m) */
export const TALL = 20;
/** Une enseigne tient à un mur qui n'est pas plus loin derrière elle (m) */
export const NEAR = 0.5;

/** La salle où est ce point, sa terrasse comprise ; ou le bâtiment (`houseHome`) */
export function homeOf(
  lattice: Lattice,
  { x, z, level }: Where,
): number | null {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  if (lattice.houseAt(level, i, j) !== null) {
    return lattice.homeAt(level, i, j);
  }
  const cell = lattice.cell(level, i, j);
  const hall = cell && lattice.halls[cell.hall];
  if (!hall?.roof) {
    return hall ? cell.hall : null;
  }
  return lattice.halls.findIndex(
    (one) =>
      one.x === hall.x &&
      one.z === hall.z &&
      one.level + one.tall === hall.level,
  );
}

const outdoors = (hall: Built) => !!hall.roof || !!dressOf(hall).outside;

/** Ce qui s'accroche : où, et vers où ça regarde */
export type Hanging = Pick<Sign, "x" | "z" | "to">;

/** La salle d'une enseigne : celle où on la lit ; dehors, celle du mur qui la porte */
export function bearerOf(
  lattice: Lattice,
  { x, z, to }: Hanging,
  level: number,
): number | null {
  const cell = lattice.cell(level, Math.floor(x), Math.floor(z));
  const hall = cell && lattice.halls[cell.hall];
  if (hall && !outdoors(hall)) {
    return cell.hall;
  }
  const [dx, dz] = WAY[to];
  const wall = { x: x - dx * NEAR, z: z - dz * NEAR };
  // (une façade monte plus haut que le toit : on regarde aussi l'étage du dessous)
  return (
    homeOf(lattice, { ...wall, level }) ??
    homeOf(lattice, { ...wall, level: level - 1 }) ??
    homeOf(lattice, { x, z, level })
  );
}

/** Garde ce que `keep` accepte ; une enseigne a sa propre règle */
export function sift(
  { things, signs, spawns, arms, kits, areas, bases, gates, marks }: Contents,
  keep: (spot: Where, one: Place) => boolean,
  hangs: (sign: Sign, level: number) => boolean,
): Contents {
  const here = (one: Place) => keep({ ...one, level: one.level ?? 0 }, one);
  return {
    things: things?.filter(here),
    signs: signs?.filter((one) => hangs(one, storey(one.level ?? 0, one.y))),
    spawns: spawns.filter(here),
    arms: arms.filter(here),
    kits: kits?.filter(here),
    areas: areas?.filter(here),
    bases: bases?.filter(here),
    gates: gates?.filter(here),
    marks: marks?.filter(here),
  };
}

/** Les deux ensemble, sans rien mettre deux fois */
export const mixed = (a: Contents, b: Contents): Contents => ({
  things: joined(a.things, b.things),
  signs: joined(a.signs, b.signs),
  spawns: joined(a.spawns, b.spawns) ?? [],
  arms: joined(a.arms, b.arms) ?? [],
  kits: joined(a.kits, b.kits),
  areas: joined(a.areas, b.areas),
  bases: joined(a.bases, b.bases),
  gates: joined(a.gates, b.gates),
  marks: joined(a.marks, b.marks),
});

export function joined<T>(
  a: readonly T[] | undefined,
  b: readonly T[] | undefined,
): readonly T[] | undefined {
  const more = b?.filter((one) => !a?.includes(one));
  return more?.length ? [...(a ?? []), ...more] : a;
}

/** Déplace tout : `to` dit où va chaque point, `up` de combien d'étages */
export function moved(
  { things, signs, spawns, arms, kits, areas, bases, gates, marks }: Contents,
  to: (x: number, z: number) => readonly [number, number],
  up: number,
): Contents {
  const at = ({ x, z }: { x: number; z: number }) => {
    const [i, j] = to(x, z);
    return { x: round(i), z: round(j) };
  };
  const move = <T extends Place>(one: T): T => ({
    ...one,
    ...at(one),
    ...levelled((one.level ?? 0) + up),
  });
  return {
    things: things?.map(move),
    signs: signs?.map(move),
    spawns: spawns.map(move),
    arms: arms.map(move),
    kits: kits?.map(move),
    areas: areas?.map(move),
    bases: bases?.map(move),
    gates: gates?.map(move),
    marks: marks?.map(move),
  };
}

/** Au mur ou au plafond : peu importe ce qu'il y a dessous */
const isHeld = (one: Place): boolean => {
  const { piece = "", y = 0 } = one as Partial<Thing>;
  const hold = objectOf(piece)?.hold;
  // (« wall » se dit aussi d'une armoire contre un mur, qui a les pieds par terre)
  return y > 0 && (hold === "wall" || hold === "ceiling");
};

/**
 * Trie ce qui est posé : ce qui garde un sol, puis ce que ce changement laisse en l'air. Une
 * affiche ou une lampe au-dessus d'un escalier reste là.
 */
export function sorted(
  before: Lattice,
  after: Lattice,
): readonly [kept: Contents, lost: Contents] {
  const floats = ({ x, z, level }: Where, one: Place) => {
    const [i, j] = [Math.floor(x), Math.floor(z)];
    const held = (lattice: Lattice) => lattice.homeAt(level, i, j) !== null;
    return (
      held(before) &&
      (!held(after) ||
        (!isHeld(one) &&
          stands(before, level, i, j) &&
          !stands(after, level, i, j)))
    );
  };
  const falls = (sign: Sign, level: number) =>
    bearerOf(after, sign, level) === null &&
    bearerOf(before, sign, level) !== null;
  return [
    sift(
      after.plan,
      (spot, one) => !floats(spot, one),
      (sign, level) => !falls(sign, level),
    ),
    sift(after.plan, floats, falls),
  ];
}
