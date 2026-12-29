import {
  DEFAULT_SET,
  SET_SIZE,
  WEAPONS,
  WeaponSet,
  readSet,
} from "../sim/armory";
import { CASTS, CastId } from "../sim/cast";
import { type Handicap, carried, readHandicap } from "../sim/handicap";
import { MapId, knownMap } from "../sim/maps";
import type { WeaponId } from "../sim/weapon";
import { lockOf } from "./ligue";

/** Ce que le joueur a choisi avant la partie */
export interface Loadout {
  /** Nul : un personnage au hasard */
  readonly cast: CastId | null;
  /** Un personnage créé (game/creations.ts), joué à la place de `cast` */
  readonly made: string | null;
  /** La troupe des bots (game/troops.ts) ; nulle : la conseillée pour la carte */
  readonly troop: string | null;
  readonly set: WeaponSet;
  /** La carte ; nul : au hasard. En ligne, celle de l'hôte. */
  readonly map: MapId | null;
  /** Une carte de l'appareil (game/map-shelf.ts), jouée à la place de `map` */
  readonly mine: string | null;
  /** Une carte neuve à chaque partie, jouée à la place de `map` ; hors ligne seulement */
  readonly invented: boolean;
  /** Absent : aucun */
  readonly handicap?: Handicap;
}

/** Le set conseillé de chaque carte */
const SETS: Readonly<Record<MapId, WeaponSet>> = {
  ...{ town: DEFAULT_SET, castle: DEFAULT_SET },
  tower: ["nine", "ninepair", "uzi", "sniper", "launcher"],
  alley: ["revolver", "colt", "tommy", "pump", "molotov"],
  // (sim/planet.ts pose la deuxième sur le pont du vaisseau, la cinquième dans le ravin)
  planet: ["raygun", "beam", "laser", "launcher", "ricochet"],
  // (la deuxième est accrochée au mur de la salle du fusil)
  manor: ["revolver", "pump", "crossbow", "axe", "molotov"],
  // (provisoire : le micro et le lance-peluches arrivent)
  karaoke: ["nine", "uzi", "katana", "pump", "mine"],
};

export const setOf = (map: MapId): WeaponSet => SETS[map];

export const isAdvisedSet = (set: WeaponSet): boolean =>
  Object.values(SETS).some((one) => one.every((id, i) => id === set[i]));

/** Un set conseillé change avec la carte ; celui qu'on a composé reste */
export function fitSet(set: WeaponSet, map: MapId | null): WeaponSet {
  return isAdvisedSet(set) ? (map ? SETS[map] : DEFAULT_SET) : set;
}

const KEY = "fps-loadout";
const FIRST: Loadout = {
  ...{ cast: "cowboy", set: DEFAULT_SET, map: "town" },
  ...{ made: null, troop: null, mine: null, invented: false },
};

export function loadLoadout(): Loadout {
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? "{}",
    ) as Partial<Loadout>;
    const known = CASTS.find((cast) => cast === saved.cast);
    // (un personnage à débloquer, choisi avant que ce soit une récompense)
    const cast = known && !lockOf(known) ? known : FIRST.cast;
    return {
      cast: saved.cast === null ? null : cast,
      made: typeof saved.made === "string" ? saved.made : null,
      troop: typeof saved.troop === "string" ? saved.troop : null,
      set: readSet(saved.set) ?? FIRST.set,
      map: saved.map === null ? null : (knownMap(saved.map) ?? FIRST.map),
      mine: typeof saved.mine === "string" ? saved.mine : null,
      invented: saved.invented === true,
      ...carried(readHandicap(saved.handicap)),
    };
  } catch {
    return FIRST;
  }
}

export function saveLoadout(loadout: Loadout): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(loadout));
  } catch {
    // (stockage interdit : le choix vaut pour cette partie)
  }
}

/** Met une arme à cette place ; déjà prise ailleurs, les deux s'échangent */
export function putWeapon(set: WeaponSet, at: number, id: WeaponId): WeaponSet {
  const from = set.indexOf(id);
  const next = [...set];
  if (from >= 0) {
    next[from] = set[at]!;
  }
  next[at] = id;
  return next;
}

export function drawSet(random: () => number): WeaponSet {
  const left = WEAPONS.map(({ id }) => id);
  return Array.from(
    { length: SET_SIZE },
    () => left.splice(Math.floor(random() * left.length), 1)[0]!,
  );
}
