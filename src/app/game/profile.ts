import { type FeatId, knownFeat } from "../sim/feats";
import type { MapId } from "../sim/maps";
import type { WeaponId } from "../sim/weapon";
import type { GameMode } from "../sim/world";

/** Les cartes construites, reçues ou inventées ne font qu'une ligne des records */
export type Place = MapId | "own";

/** Le meilleur de ses parties dans un mode, sur une carte */
export interface Best {
  readonly wins: number;
  /** Victimes en une partie, et d'affilée */
  readonly kills: number;
  readonly streak: number;
  /** Le plus longtemps debout (s), quand on peut être éliminé */
  readonly held?: number;
  readonly wave?: number;
}

type Counts = Readonly<Record<string, number>>;

/** Ce que l'appareil retient de son joueur : des totaux, jamais les parties une à une */
export interface Profile {
  readonly games: number;
  readonly wins: number;
  readonly kills: number;
  /** Temps de jeu (s) */
  readonly time: number;
  /** Parties, par personnage de la troupe ou numéro d'un personnage créé */
  readonly casts: Counts;
  /** Victimes, par arme */
  readonly arms: Counts;
  readonly feats: Counts;
  readonly records: Readonly<Record<string, Best>>;
  /** Le personnage de sa carte de joueur ; absent : le plus joué */
  readonly emblem?: string;
  /** Un succès déjà obtenu, montré aux autres ; absent : aucun */
  readonly title?: FeatId | undefined;
}

const KEY = "fps-profile";
const BLANK: Profile = {
  ...{ games: 0, wins: 0, kills: 0, time: 0 },
  ...{ casts: {}, arms: {}, feats: {}, records: {} },
};

const count = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;

const entries = (value: unknown): [string, unknown][] =>
  value && typeof value === "object" ? Object.entries(value) : [];

const counts = (value: unknown): Counts =>
  Object.fromEntries(
    entries(value)
      .map(([id, n]) => [id, count(n)] as const)
      .filter(([, n]) => n > 0),
  );

function readBest(value: unknown): Best {
  const { wins, kills, streak, held, wave } = (value ?? {}) as Partial<Best>;
  return {
    ...{ wins: count(wins), kills: count(kills), streak: count(streak) },
    ...(count(held) ? { held } : {}),
    ...(count(wave) ? { wave } : {}),
  };
}

/** Sa fiche ; ce qui est abîmé repart de zéro, sans emporter le reste */
export function loadProfile(): Profile {
  try {
    const saved = (JSON.parse(localStorage.getItem(KEY) ?? "{}") ??
      {}) as Partial<Record<keyof Profile, unknown>>;
    const { emblem } = saved;
    const title = knownFeat(saved.title);
    return {
      ...{ games: count(saved.games), wins: count(saved.wins) },
      ...{ kills: count(saved.kills), time: count(saved.time) },
      ...{ casts: counts(saved.casts), arms: counts(saved.arms) },
      feats: counts(saved.feats),
      records: Object.fromEntries(
        entries(saved.records).map(([id, best]) => [id, readBest(best)]),
      ),
      ...(typeof emblem === "string" ? { emblem } : {}),
      ...(title ? { title } : {}),
    };
  } catch {
    return BLANK;
  }
}

/** Change la fiche enregistrée, et la rend */
export function editProfile(change: (from: Profile) => Profile): Profile {
  const next = change(loadProfile());
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // (stockage interdit : on joue sans rien retenir)
  }
  return next;
}

const plus = (all: Counts, id: string, n = 1): Counts => ({
  ...all,
  [id]: (all[id] ?? 0) + n,
});

/** Un bout de partie, finie ou non */
export interface Stretch {
  readonly time: number;
  readonly kills: number;
  readonly arms: ReadonlyMap<WeaponId, number>;
}

export const addStretch = (from: Profile, stretch: Stretch): Profile => ({
  ...from,
  time: from.time + stretch.time,
  kills: from.kills + stretch.kills,
  arms: [...stretch.arms].reduce((all, [id, n]) => plus(all, id, n), from.arms),
});

/** Une partie jouée jusqu'au bout */
export interface Ending {
  readonly cast: string;
  readonly won: boolean;
  readonly mode: GameMode;
  /** Nulle : rien pour les records */
  readonly place: Place | null;
  readonly best: Omit<Best, "wins">;
}

const recordKey = (mode: GameMode, place: Place) => `${mode}.${place}`;

export const recordOf = (
  { records }: Profile,
  mode: GameMode,
  place: Place,
): Best | null => records[recordKey(mode, place)] ?? null;

export function addEnding(from: Profile, ending: Ending): Profile {
  const { cast, won, mode, place, best } = ending;
  const more = won ? 1 : 0;
  const next = {
    ...from,
    ...{ games: from.games + 1, wins: from.wins + more },
    casts: plus(from.casts, cast),
  };
  if (!place) {
    return next;
  }
  const old = recordOf(from, mode, place);
  const top = (key: "kills" | "streak" | "held" | "wave") =>
    Math.max(old?.[key] ?? 0, best[key] ?? 0);
  const record = readBest({
    wins: (old?.wins ?? 0) + more,
    ...{ kills: top("kills"), streak: top("streak") },
    ...{ held: top("held"), wave: top("wave") },
  });
  return {
    ...next,
    records: { ...from.records, [recordKey(mode, place)]: record },
  };
}

export const addFeats = (from: Profile, feats: readonly FeatId[]): Profile => ({
  ...from,
  feats: feats
    // (« Figurant » : justement, on n'a rien eu)
    .filter((id) => id !== "extra")
    .reduce((all, id) => plus(all, id), from.feats),
});

/** Le plus compté, parmi ceux qui existent encore */
export function favourite(
  all: Counts,
  known: (id: string) => boolean,
): { readonly id: string; readonly count: number } | null {
  const [first] = Object.entries(all)
    .filter(([id]) => known(id))
    .sort((a, b) => b[1] - a[1]);
  return first ? { id: first[0], count: first[1] } : null;
}

/** Son titre, s'il l'a vraiment gagné */
export const titleOf = ({ title, feats }: Profile): FeatId | null =>
  title && feats[title] ? title : null;
