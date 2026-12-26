import type { World } from "./world";

/**
 * L'état du mode, joint à chaque état de la partie : l'hôte seul le calcule. Une liste de
 * nombres, propre à chaque mode ; vide quand les nouvelles (wire.ts) suffisent.
 */
export type WireState = readonly number[];

const round = (v: number) => Math.round(v * 100) / 100;

/** De quoi écrire, vérifier et relire l'état d'un mode */
interface Codec {
  pack(world: World): WireState;
  /** Combien de nombres on attend */
  length(world: World): number;
  apply(world: World, list: WireState): void;
}

const CLOCKS: Codec = {
  pack: ({ fighters }) => fighters.map(({ clock }) => clock),
  length: ({ fighters }) => fighters.length,
  apply: ({ fighters }, list) =>
    fighters.forEach((fighter, i) => (fighter.clock = list[i]!)),
};

/** Cinq nombres pour la vague, puis les points et les vies rendues de chaque joueur */
const SIEGE: Codec = {
  pack: (world) => {
    const { wave, resting, wait, zombies, mutants } = world.siege!;
    return [
      ...[wave, resting ? 1 : 0, Math.max(0, wait), zombies, mutants],
      ...people(world).flatMap(({ points, extra }) => [points, extra]),
    ];
  },
  length: (world) => 5 + people(world).length * 2,
  apply: (world, [wave, resting, wait, zombies, mutants, ...rest]) => {
    Object.assign(world.siege!, { wave, resting: resting === 1 });
    Object.assign(world.siege!, { wait, zombies, mutants });
    people(world).forEach((who, i) => {
      who.points = rest[i * 2]!;
      who.extra = rest[i * 2 + 1]!;
    });
  },
};

const people = ({ fighters }: World) => fighters.filter((f) => !f.feral);

function codecOf({ rules, siege }: World): Codec | null {
  return siege ? SIEGE : rules.mode === "countdown" ? CLOCKS : null;
}

export const packState = (world: World): WireState =>
  codecOf(world)?.pack(world).map(round) ?? [];

/** Prend l'état annoncé par l'hôte ; abîmé, il est ignoré */
export function applyState(world: World, value: unknown): void {
  const codec = codecOf(world);
  const good =
    codec &&
    Array.isArray(value) &&
    value.length === codec.length(world) &&
    value.every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0);
  if (good) {
    codec.apply(world, value as WireState);
  }
}
