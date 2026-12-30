import { HORDE_MAPS, MapId, knownMap, mostBots } from "../sim/maps";
import type { GameMode } from "../sim/world";
import { type Loadout, fitSet } from "./loadout";
import { MODE_NAMES, type MatchRules, inMode } from "./match-rules";

/** Ce qu'un invité aimerait jouer ensuite ; nul d'un côté : peu importe */
export interface Wish {
  readonly map: MapId | null;
  readonly mode: GameMode | null;
}

export const MODES = Object.keys(MODE_NAMES) as readonly GameMode[];

/** La horde ne vient pas partout */
const reaches = (mode: GameMode | null, map: MapId | null): boolean =>
  mode !== "horde" || map === null || HORDE_MAPS.includes(map);

/** La carte choisie l'emporte sur un mode qui n'y vient pas */
export const withMap = ({ mode }: Wish, map: MapId | null): Wish => ({
  map,
  mode: reaches(mode, map) ? mode : null,
});

/** Le mode choisi emmène là où il se joue */
export const withMode = ({ map }: Wish, mode: GameMode | null): Wish => ({
  map: reaches(mode, map) ? map : HORDE_MAPS[0]!,
  mode,
});

/** Une envie reçue ; nulle : rien d'utilisable */
export function readWish(map: unknown, mode: unknown): Wish | null {
  const known = MODES.find((id) => id === mode) ?? null;
  const wish = withMap({ map: null, mode: known }, knownMap(map));
  return wish.map || wish.mode ? wish : null;
}

export const sameWish = (a: Wish | null, b: Wish | null): boolean =>
  a?.map === b?.map && a?.mode === b?.mode;

/** Les choix de l'hôte quand il adopte une envie : le reste ne bouge pas */
export function adopted(
  wish: Wish,
  loadout: Loadout,
  rules: MatchRules,
): { readonly loadout: Loadout; readonly rules: MatchRules } {
  const kept = wish.mode ?? rules.mode;
  // (il jouait la Horde, et la carte demandée n'en a pas)
  const mode = reaches(kept, wish.map) ? kept : "solo";
  const map =
    wish.map ?? (reaches(mode, loadout.map) ? loadout.map : HORDE_MAPS[0]!);
  const next = mode === rules.mode ? rules : inMode(rules, mode);
  return {
    loadout: {
      ...loadout,
      map,
      ...(map !== loadout.map && { set: fitSet(loadout.set, map) }),
      ...(wish.map && { mine: null, invented: false }),
    },
    rules: { ...next, bots: Math.min(next.bots, mostBots(map)) },
  };
}
