import { WeaponDef, damageAt } from "./weapon";

/** L'intérêt d'une arme à cette distance, pour un bot (0 : aucun, 1 : idéale) */
export function worth(def: WeaponDef, gap: number): number {
  const { id, melee, blast, charge, fades, slow, hold } = def;
  if (melee) {
    return gap < 3.5 ? 1 : gap < 6 ? 0.5 : 0.1;
  }
  if (blast) {
    // (de près, il se gênerait lui-même)
    return gap < 5 ? 0.1 : gap < 15 ? 0.85 : 0.2;
  }
  if (charge) {
    const best = id === "bow" ? 1 : 0.85;
    return gap < 6 ? 0.2 : gap < 10 ? 0.6 : best;
  }
  const plain = slow ? (gap < 8 ? 0.45 : 0.8) : hold === "one" ? 0.6 : 0.8;
  return fades ? (damageAt(def, gap) / def.damage) * 0.95 : plain;
}
