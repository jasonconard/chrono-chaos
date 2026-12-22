/** Les chiffres d'une arme. Tout ce qui se règle est ici. */
export interface WeaponDef {
  readonly id: "revolver" | "pair";
  readonly damage: number;
  /** Temps entre deux tirs, et pour recharger (s) */
  readonly interval: number;
  readonly reload: number;
  readonly magazine: number;
  /** Portée (m) */
  readonly range: number;
}

/** Les durées sont celles des animations (design/viewmodels/revolver.py) */
export const REVOLVER: WeaponDef = {
  ...{ id: "revolver", damage: 50, magazine: 6, range: 60 },
  ...{ interval: 0.34, reload: 1.5 },
};

/** Un revolver dans chaque main, qui tirent tour à tour : deux fois plus de balles */
export const PAIR: WeaponDef = {
  ...{ id: "pair", damage: 50, magazine: 12, range: 60 },
  ...{ interval: 0.18, reload: 2 },
};

/** La main qui vient de tirer, la droite d'abord */
export const handOf = ({ def, ammo }: Weapon): "R" | "L" =>
  def === PAIR && ammo % 2 === 0 ? "L" : "R";

export interface Weapon {
  readonly def: WeaponDef;
  ammo: number;
  /** Temps avant de pouvoir tirer ; avant la fin du rechargement (0 : aucun) */
  wait: number;
  reloading: number;
  /** Rechargement demandé, en attente de la fin du tir */
  wanted: boolean;
}

export type WeaponEvent = "shot" | "reload" | "loaded";

export const createWeapon = (def: WeaponDef): Weapon => ({
  ...{ def, ammo: def.magazine, wait: 0, reloading: 0, wanted: false },
});

/** Avance d'un pas ; rend ce qui vient de se passer. Les réserves sont infinies. */
export function stepWeapon(
  w: Weapon,
  fire: boolean,
  reload: boolean,
  dt: number,
): WeaponEvent | null {
  const { def } = w;
  if (w.reloading > 0) {
    w.reloading = Math.max(0, w.reloading - dt);
    if (w.reloading > 0) {
      return null;
    }
    w.ammo = def.magazine;
    return "loaded";
  }
  w.wanted = (w.wanted || reload) && w.ammo < def.magazine;
  w.wait = Math.max(0, w.wait - dt);
  if (w.wait > 0) {
    return null;
  }
  if (w.wanted || w.ammo === 0) {
    w.wanted = false;
    w.reloading = def.reload;
    return "reload";
  }
  if (!fire) {
    return null;
  }
  w.ammo--;
  w.wait = def.interval;
  return "shot";
}
