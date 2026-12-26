import type { World } from "./world";

/**
 * L'état du mode, joint à chaque état de la partie : l'hôte seul le calcule. Une liste de
 * nombres, propre à chaque mode ; vide quand les nouvelles (wire.ts) suffisent.
 */
export type WireState = readonly number[];

const round = (v: number) => Math.round(v * 100) / 100;

export function packState({ rules, fighters }: World): WireState {
  return rules.mode === "countdown"
    ? fighters.map(({ clock }) => round(clock))
    : [];
}

/** Prend l'état annoncé par l'hôte ; abîmé, il est ignoré */
export function applyState(world: World, value: unknown): void {
  const { rules, fighters } = world;
  const good =
    Array.isArray(value) &&
    value.every((v) => typeof v === "number" && Number.isFinite(v));
  if (!good) {
    return;
  }
  const list = value as WireState;
  if (
    rules.mode === "countdown" &&
    list.length === fighters.length &&
    list.every((clock) => clock >= 0)
  ) {
    fighters.forEach((fighter, i) => (fighter.clock = list[i]!));
  }
}
