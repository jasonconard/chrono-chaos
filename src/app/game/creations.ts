import { CASTS, CastId } from "../sim/cast";
import { BODIES, Look, readLook } from "../sim/look";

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
      ? saved.flatMap((one) => read(one) ?? []).slice(0, MOST_CREATIONS)
      : [];
  } catch {
    return [];
  }
}

export const findCreation = (id: string | null): Creation | null =>
  loadCreations().find((one) => one.id === id) ?? null;

/** L'image en pied d'un personnage créé ; sans elle, celle de la troupe */
export const portraitOf = (cast: CastId, made: string | null): string =>
  (made && findCreation(made)?.portrait) || `assets/menu/cast/${cast}.webp`;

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

function read(value: Partial<Creation> | null): Creation | null {
  const look = readLook(value?.look);
  const { id, name, voice, portrait } = value ?? {};
  if (!look || typeof id !== "string" || !id || typeof name !== "string") {
    return null;
  }
  return {
    ...{ id, look },
    name: name.trim().slice(0, LONGEST_NAME) || "Sans nom",
    voice: CASTS.find((one) => one === voice) ?? BODIES[look.body].cast,
    portrait:
      typeof portrait === "string" &&
      /^data:image\/(webp|png);base64,[\w+/=]+$/.test(portrait)
        ? portrait
        : "",
  };
}
