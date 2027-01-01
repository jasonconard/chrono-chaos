type Range = readonly [weakest: number, fullest: number];

/** Une arme qu'on tend : le coup part quand on relâche, plus fort si on a attendu */
export interface Charge {
  /** Temps pour la tendre à fond (s) */
  readonly time: number;
  /** Force d'un appui bref (1 : à fond) */
  readonly least: number;
  /** Vitesse du projectile (m/s), et sa chute (m/s²) */
  readonly speed: Range;
  readonly fall: number;
  /** De combien le champ de vision se resserre, tendue à fond (0 à 1) */
  readonly zoom: number;
}

/** Un projectile : vitesse (m/s) et chute (m/s²), que `charge` remplace s'il y en a une */
export interface Flight {
  readonly speed: number;
  readonly fall: number;
  /** Il rebondit : part de vitesse gardée */
  readonly bounce?: number;
  /** Il explose au bout de ce temps (s) */
  readonly fuse?: number;
  /** Rebonds permis : le mur suivant l'éteint. Sans cela, il rebondit et roule sans fin */
  readonly bounces?: number;
}

/** Tenir le tir pour viser de plus près : le coup part quand on relâche */
export interface Scope {
  readonly time: number;
  readonly zoom: number;
  /** Part des dégâts sans viser */
  readonly least: number;
}

/** Tenir le tir montre où le coup ira ; il part quand on relâche, toujours aussi fort */
export interface Steady {
  readonly time: number;
  readonly zoom: number;
}

export type WeaponId =
  | ("revolver" | "pair" | "bow" | "sling")
  | ("silenced" | "broom" | "raygun" | "flintlock")
  | ("musket" | "steam" | "laser" | "acid" | "umbrella")
  | ("crossbow" | "blowgun" | "tommy" | "kalash" | "sten" | "minigun")
  | ("blunder" | "sawed" | "wand" | "potion" | "dynamite")
  | ("shinai" | "khopesh" | "trident" | "axe" | "katana")
  | ("bat" | "guitar" | "pan" | "hammer")
  | ("nine" | "ninepair" | "colt" | "uzi" | "pump" | "sniper")
  | ("launcher" | "rocket" | "mine" | "molotov")
  | ("knuckles" | "extinguisher" | "beam" | "ricochet")
  | ("mic" | "plush")
  /** L'infiltration seulement (stealth.ts) */
  | ("can" | "fists");

/** Comment elle se tient : de là viennent les gestes et la vue */
export type Hold =
  "one" | "pair" | "bow" | "sling" | "rifle" | "melee" | "throw";

/** Les chiffres d'une arme. Les autres armes sont dans armory.ts. */
export interface WeaponDef {
  readonly id: WeaponId;
  readonly hold: Hold;
  readonly damage: number;
  /** Temps entre deux tirs, et pour recharger (s) */
  readonly interval: number;
  readonly reload: number;
  readonly magazine: number;
  /** Ce qu'on porte au plus en plus du chargeur (0 : sans objet) */
  readonly spare: number;
  /** Portée (m) */
  readonly range: number;
  readonly charge?: Charge;
  readonly flight?: Flight;
  readonly scope?: Scope;
  readonly steady?: Steady;
  /** Elle frappe au lieu de tirer : jamais de munitions */
  readonly melee?: boolean;
  /** Elle assomme au lieu de tuer : les poings (stealth.ts) */
  readonly stuns?: boolean;
  /** Coup armé : temps pour l'armer à fond (s), et part de dégâts en plus */
  readonly windup?: { readonly time: number; readonly boost: number };
  /** Ouverture : écart de visée pardonné (rad) */
  readonly wide?: number;
  /** Pleins dégâts jusqu'à la première distance, presque rien après la seconde (m) */
  readonly fades?: readonly [near: number, far: number];
  /** Rayon de l'explosion (m) */
  readonly blast?: number;
  /** Part des dégâts de l'explosion sur celui qui l'a causée */
  readonly mild?: number;
  /** Flaque de feu : rayon (m), durée (s) et dégâts par seconde */
  readonly fire?: {
    readonly radius: number;
    readonly last: number;
    readonly burn: number;
  };
  /** Ne blesse personne : le bruit de sa chute attire (stealth.ts) */
  readonly lure?: boolean;
  /** Étouffée : on ne l'entend que de près, et une balle dans la tête tue (stealth.ts) */
  readonly hush?: boolean;
  /** Se colle à la paroi qu'elle atteint, sans toucher personne en vol (mines.ts) */
  readonly trap?: boolean;
  /** Armé à fond, le coup crache un nuage (hazards.ts) */
  readonly cloud?: boolean;
  /** Armé à fond, le coup part en larsen et repousse ceux de devant (larsen.ts) */
  readonly larsen?: boolean;
  /** Se recharge cartouche par cartouche : `reload` est le temps de chacune */
  readonly shells?: boolean;
  /** Une paire : l'arme simple qu'elle remplace */
  readonly single?: WeaponId;
  /** Temps avant de revenir au sol, si ce n'est pas celui des autres (s) */
  readonly back?: number;
  /** Temps où le rayon du tir reste visible dans l'air, et montre d'où il vient (s) */
  readonly linger?: number;
  /** Recul : de combien le viseur monte à chaque tir (rad) */
  readonly kick?: number;
  /** Un seul coup, puis il faut recharger : les bots s'en méfient de près */
  readonly slow?: boolean;
}

/** Ce qu'il reste des dégâts à très longue distance */
const FAINT = 0.15;

/** Ce qui se tend, s'arme ou se vise en tenant le tir */
export const pullOf = ({ charge, windup, scope, steady }: WeaponDef) =>
  charge ?? windup ?? scope ?? steady;

/** Le vol de ce qu'elle lance ; nul si elle tire droit */
export const flightOf = (def: WeaponDef, power: number): Flight | null => {
  const { charge, flight } = def;
  if (!charge) {
    return flight ?? null;
  }
  const [slow, fast] = charge.speed;
  return { speed: slow + (fast - slow) * power, fall: charge.fall };
};

/** Rayon de ce qu'elle détruit autour d'elle (m) ; 0 : rien */
export const areaOf = ({ blast, fire }: WeaponDef): number =>
  blast ?? fire?.radius ?? 0;

/** Dégâts d'un tir qui touche à cette distance */
export function damageAt({ damage, fades }: WeaponDef, far: number): number {
  if (!fades) {
    return damage;
  }
  const [near, end] = fades;
  const k = Math.min(1, Math.max(0, (far - near) / (end - near)));
  return damage * (1 - (1 - FAINT) * k);
}

/** Les durées sont celles des animations (design/viewmodels/revolver.py) */
export const REVOLVER: WeaponDef = {
  ...{ id: "revolver", hold: "one", damage: 50, magazine: 6, range: 60 },
  ...{ interval: 0.34, reload: 1.5, spare: 24, kick: 0.045 },
};

/** Un revolver dans chaque main, qui tirent tour à tour : deux fois plus de balles */
export const PAIR: WeaponDef = {
  ...{ id: "pair", hold: "pair", damage: 50, magazine: 12, range: 60 },
  ...{ interval: 0.18, reload: 2, spare: 36, kick: 0.03 },
  single: "revolver",
};

/**
 * À fond, une flèche en pleine tête tue d'un coup, et deux dans le corps suffisent.
 * « Recharger », c'est encocher la flèche suivante.
 */
export const BOW: WeaponDef = {
  ...{ id: "bow", hold: "bow", damage: 70, magazine: 1, range: 60 },
  ...{ interval: 0.15, reload: 0.5, spare: 11 },
  charge: { time: 1, least: 0.2, speed: [16, 56], fall: 5, zoom: 0.25 },
};

/** Le petit frère de l'arc : vite tendu, mais il fait moins mal et porte moins loin */
export const SLING: WeaponDef = {
  ...{ id: "sling", hold: "sling", damage: 45, magazine: 1, range: 60 },
  ...{ interval: 0.1, reload: 0.25, spare: 19 },
  charge: { time: 0.5, least: 0.25, speed: [12, 36], fall: 9, zoom: 0.12 },
};

/** Une canette ramassée : on tient pour la lancer plus loin */
export const CAN: WeaponDef = {
  ...{ id: "can", hold: "throw", damage: 0, magazine: 1, range: 30 },
  ...{ interval: 0.3, reload: 0.4, spare: 1, lure: true },
  charge: { time: 0.7, least: 0.3, speed: [5, 15], fall: 10, zoom: 0 },
};

/** Ce qu'on a toujours sur soi en infiltration */
export const FISTS: WeaponDef = {
  ...{ id: "fists", hold: "melee", damage: 14, melee: true, stuns: true },
  ...{ interval: 0.3, range: 1.7, wide: 0.35 },
  ...{ magazine: 1, spare: 0, reload: 0 },
  windup: { time: 0.5, boost: 1 },
};

/** En deçà, un appui bref : le coup reste normal */
const TAP = 0.2;

/** Ce que le coup armé multiplie, selon sa force (0 à 1) */
export const heft = ({ windup, scope }: WeaponDef, power: number): number =>
  windup
    ? 1 + windup.boost * Math.max(0, (power - TAP) / (1 - TAP))
    : scope
      ? scope.least + (1 - scope.least) * power
      : 1;

/** La main qui vient de tirer, la droite d'abord */
export const handOf = ({ def, ammo }: Weapon): "R" | "L" =>
  def.hold === "pair" && ammo % 2 === 0 ? "L" : "R";

export interface Weapon {
  readonly def: WeaponDef;
  ammo: number;
  /** Munitions portées en plus */
  spare: number;
  /** Temps avant de pouvoir tirer ; avant la fin du rechargement (0 : aucun) */
  wait: number;
  reloading: number;
  /** Rechargement demandé, en attente de la fin du tir */
  wanted: boolean;
  /** Tendue, de 0 à 1, et force du dernier coup parti */
  drawn: number;
  power: number;
  /** Baissée sans tirer : il faut relâcher avant de la retendre */
  spent: boolean;
}

export type WeaponEvent = "shot" | "reload" | "loaded";

export const createWeapon = (def: WeaponDef): Weapon => ({
  ...{ def, ammo: def.magazine, spare: def.spare },
  ...{ wait: 0, reloading: 0, wanted: false },
  ...{ drawn: 0, power: 1, spent: false },
});

/** Détend l'arme sans tirer */
export function lower(w: Weapon): void {
  if (w.drawn > 0) {
    w.drawn = 0;
    w.spent = true;
  }
}

/** Prend dans la réserve ce qui manque au chargeur */
export function refill(w: Weapon): void {
  const need = Math.min(w.def.magazine - w.ammo, w.spare);
  w.ammo += need;
  w.spare -= need;
}

/** Compte un tir fait sur un autre appareil */
export function spend(w: Weapon): void {
  if (w.def.melee) {
    return;
  }
  if (w.ammo === 0) {
    refill(w);
  }
  w.ammo = Math.max(0, w.ammo - 1);
}

/**
 * Avance d'un pas ; rend ce qui vient de se passer. Une
 * arme tendue se détend sans tirer si on demande à recharger.
 */
export function stepWeapon(
  w: Weapon,
  fire: boolean,
  reload: boolean,
  dt: number,
  /** Tendue par de vraies mains (0 à 1) : elle ne se tend pas plus que cela */
  hand: number | null = null,
): WeaponEvent | null {
  const { def } = w;
  const pull = pullOf(def);
  w.spent &&= fire;
  if (reload) {
    lower(w);
  }
  if (def.shells && w.reloading > 0 && fire && w.ammo > 0) {
    // (une cartouche dans le canon suffit)
    w.reloading = 0;
  }
  if (w.reloading > 0) {
    w.reloading = Math.max(0, w.reloading - dt);
    if (w.reloading > 0) {
      return null;
    }
    if (def.shells) {
      w.ammo++;
      w.spare--;
      w.reloading = w.ammo < def.magazine && w.spare > 0 ? def.reload : 0;
    } else {
      refill(w);
    }
    return "loaded";
  }
  w.wanted = (w.wanted || reload) && w.ammo < def.magazine && w.spare > 0;
  w.wait = Math.max(0, w.wait - dt);
  if (w.wait > 0) {
    return null;
  }
  if (w.ammo === 0 && w.spare === 0) {
    return null;
  }
  if (w.wanted || w.ammo === 0) {
    w.wanted = false;
    w.reloading = def.reload;
    return "reload";
  }
  if (pull) {
    if (fire && !w.spent) {
      w.drawn = Math.min(hand ?? 1, w.drawn + dt / pull.time);
    }
    if (fire || w.drawn === 0) {
      return null;
    }
    w.power = def.steady ? 1 : Math.max(def.charge?.least ?? 0, w.drawn);
    w.drawn = 0;
  } else if (!fire) {
    return null;
  }
  w.ammo -= def.melee ? 0 : 1;
  w.wait = def.interval;
  return "shot";
}
