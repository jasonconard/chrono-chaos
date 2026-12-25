import type { GameMode } from "../sim/world";
import { type Blueprint, type Rect } from "./blueprint";

/** Combien de zones et de bases il faut poser pour les modes qui s'en servent */
export const AREAS = 3;
export const BASES = 2;

/** Ce qui se joue partout où il y a un sol */
const ANYWHERE = [
  ...(["solo", "teams", "survival", "countdown"] as const),
  ...(["virus", "horde", "colossus", "escort"] as const),
];

/** Les modes que cette carte permet, sans calculer de chemin */
export function modesOf(plan: Blueprint): readonly GameMode[] {
  const { ground, halls, areas = [], bases = [] } = plan;
  if (!ground && halls.length === 0) {
    return [];
  }
  return [
    ...ANYWHERE,
    ...(areas.some(({ rank }) => rank === 0) ? ["hourglass" as const] : []),
    ...(areas.length >= AREAS ? ["zones" as const] : []),
    ...(bases.length >= BASES ? ["heist" as const] : []),
  ];
}

/** Tout le sol où l'on marche, étages compris, sans les terrasses (m²) */
export function floorOf({ ground, halls }: Blueprint): number {
  const sum = (rects: readonly Rect[]) =>
    rects.reduce((total, { w, d }) => total + w * d, 0);
  const built = halls.filter(({ level = 0 }) => level === 0);
  return sum(halls) + (ground ? sum([ground]) - sum(built) : 0);
}
