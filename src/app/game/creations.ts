import { CASTS, CastId } from "../sim/cast";
import { BODIES, Look, readLook } from "../sim/look";
import { faceOf, isPortrait } from "./faces";

/** Un personnage créé par le joueur, gardé sur l'appareil */
export interface Creation {
  readonly id: string;
  readonly name: string;
  /** À qui il emprunte ses cris */
  readonly voice: CastId;
  readonly look: Look;
  /** Son image en pied, cadrée comme celles de la troupe (data:image/webp) ; vide : aucune */
  readonly portrait: string;
}

export const MOST_CREATIONS = 10;
export const LONGEST_NAME = 14;
const KEY = "fps-creations";

export function loadCreations(): readonly Creation[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved)
      ? saved.flatMap((one) => readCreation(one) ?? []).slice(0, MOST_CREATIONS)
      : [];
  } catch {
    return [];
  }
}

export const findCreation = (id: string | null): Creation | null =>
  loadCreations().find((one) => one.id === id) ?? null;

/** L'image en pied d'un personnage créé, ici ou ailleurs ; sans elle, celle de la troupe */
export const portraitOf = (cast: CastId, made: string | null): string =>
  (made && (findCreation(made)?.portrait || faceOf(made))) ||
  `assets/menu/cast/${cast}.webp`;

/** Ajoute, ou remplace à sa place ; faux si la liste est pleine ou le stockage interdit */
export function putCreation(creation: Creation): boolean {
  const list = [...loadCreations()];
  const at = list.findIndex(({ id }) => id === creation.id);
  if (at < 0 && list.length >= MOST_CREATIONS) {
    return false;
  }
  list.splice(at < 0 ? list.length : at, 1, creation);
  return save(list);
}

export const newCreationId = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Le même sous un nom libre ; rien si la liste est pleine ou le stockage interdit */
export function copyCreation(id: string): Creation | null {
  const from = findCreation(id);
  if (!from) {
    return null;
  }
  const taken = loadCreations().map(({ name }) => name);
  const base = from.name.replace(/ \d+$/, "");
  const named = (n: number) =>
    `${base.slice(0, LONGEST_NAME - ` ${n}`.length).trim()} ${n}`;
  let n = 2;
  while (taken.includes(named(n))) {
    n++;
  }
  const copy = { ...from, id: newCreationId(), name: named(n) };
  return putCreation(copy) ? copy : null;
}

export function dropCreation(id: string): boolean {
  return save(loadCreations().filter((one) => one.id !== id));
}

function save(list: readonly Creation[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** Un personnage créé venu d'ailleurs, vérifié ; nul s'il est inutilisable */
export function readCreation(value: unknown): Creation | null {
  const { id, name, voice, portrait, ...rest } = (value ??
    {}) as Partial<Creation>;
  const look = readLook(rest.look);
  if (!look || typeof id !== "string" || !id || typeof name !== "string") {
    return null;
  }
  return {
    ...{ id, look },
    name: name.trim().slice(0, LONGEST_NAME) || "Sans nom",
    voice: CASTS.find((one) => one === voice) ?? BODIES[look.body].cast,
    portrait: isPortrait(portrait) ? portrait : "",
  };
}
