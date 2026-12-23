import type { WeaponDef } from "../sim/weapon";

/** Une arme en un mot, et ses forces de 0 à 1, pour l'écran de choix */
export interface Facts {
  readonly kind: string;
  readonly power: number;
  readonly pace: number;
  readonly reach: number;
}

export function factsOf(def: WeaponDef): Facts {
  const { damage, interval, magazine, reload, range, fades, charge } = def;
  // Coups par seconde, rechargement compris
  const cycle = interval * magazine + reload + (charge?.time ?? 0);
  return {
    kind: kindOf(def),
    power: Math.min(1, damage / 120),
    // (de 0,5 à 9 coups par seconde : une échelle qui sépare aussi les lentes)
    pace: clamp(Math.log2((magazine / cycle) * 2) / 4.2),
    reach: clamp((fades?.[1] ?? range) / 60),
  };
}

const clamp = (k: number) => Math.min(1, Math.max(0.06, k));

function kindOf({ melee, blast, charge, wide, interval, slow }: WeaponDef) {
  return melee
    ? "Tenir : coup fort"
    : blast
      ? "Explosif, à lancer"
      : charge
        ? "Tenir pour tendre"
        : wide
          ? "Gerbe, de près"
          : interval < 0.15
            ? "Automatique"
            : slow
              ? "Un coup, puis recharger"
              : "Coup par coup";
}
