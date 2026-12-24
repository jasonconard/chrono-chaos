import { WeaponDef, areaOf, damageAt } from "./weapon";

/** L'intérêt d'une arme à cette distance, pour un bot (0 : aucun, 1 : idéale) */
export function worth(def: WeaponDef, gap: number): number {
  const { id, melee, charge, fades, slow, hold, trap, scope, flight } = def;
  // (une mine ne sert à rien face à quelqu'un)
  if (trap) {
    return 0;
  }
  if (melee) {
    return gap < 3.5 ? 1 : gap < 6 ? 0.5 : 0.1;
  }
  if (areaOf(def) > 0) {
    // (de près, il se gênerait lui-même)
    return gap < 5 ? 0.1 : gap < 15 ? 0.85 : 0.2;
  }
  if (scope) {
    return gap < 8 ? 0.3 : gap < 14 ? 0.7 : 1;
  }
  if (flight && !charge) {
    // (de loin, la bille laisse le temps de s'écarter)
    return gap < 12 ? 0.75 : 0.45;
  }
  if (charge) {
    const best = id === "bow" ? 1 : 0.85;
    return gap < 6 ? 0.2 : gap < 10 ? 0.6 : best;
  }
  const plain = slow ? (gap < 8 ? 0.45 : 0.8) : hold === "one" ? 0.6 : 0.8;
  return fades ? (damageAt(def, gap) / def.damage) * 0.95 : plain;
}
