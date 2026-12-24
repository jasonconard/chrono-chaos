import { signal } from "@angular/core";
import { MOST_PORTRAIT } from "../render/portrait-size";

/** De quoi couvrir un salon plein et les bots invités, sans s'entasser */
const MOST_FACES = 32;

/** Les portraits des personnages créés par les autres joueurs, le temps d'un salon */
const faces = signal<ReadonlyMap<string, string>>(new Map());

/** (l'image finit dans une adresse CSS : rien d'autre qu'une image en base 64) */
export const isPortrait = (value: unknown): value is string =>
  typeof value === "string" &&
  /^data:image\/(webp|png);base64,[\w+/=]+$/.test(value);

/** Vide : pas encore reçu */
export const faceOf = (id: string): string => faces().get(id) ?? "";

/** Garde un portrait venu du réseau ; faux s'il est refusé */
export function keepFace(id: unknown, portrait: unknown): boolean {
  if (
    typeof id !== "string" ||
    !isPortrait(portrait) ||
    portrait.length > MOST_PORTRAIT
  ) {
    return false;
  }
  const others = [...faces()].filter(([one]) => one !== id);
  faces.set(new Map([...others, [id, portrait] as const].slice(-MOST_FACES)));
  return true;
}

export const forgetFaces = (): void => faces.set(new Map());
