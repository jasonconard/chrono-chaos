import notes from "../../notes.json";

/** Ce qui change dans une version, en phrases simples, pour les joueurs */
export interface ReleaseNote {
  /** Sans le « v » du tag */
  readonly version: string;
  /** AAAA-MM-JJ */
  readonly date: string;
  readonly notes: readonly string[];
}

/** La plus récente d'abord. Remplies par le skill `release`, à chaque tag. */
export const RELEASE_NOTES: readonly ReleaseNote[] = notes;

export const VERSION_NAME = RELEASE_NOTES[0]!.version;

/** Les versions sorties depuis celle qu'on a ; à défaut, la dernière */
export function newsSince(
  all: readonly ReleaseNote[],
  mine: string,
): readonly ReleaseNote[] {
  const at = all.findIndex(({ version }) => version === mine);
  return at > 0 ? all.slice(0, at) : all.slice(0, 1);
}

/**
 * Pendant une mise à jour, c'est encore l'ancienne version qui tourne : elle lit les
 * notes de la nouvelle sur le site. (notes.json n'est jamais gardé hors ligne)
 */
export async function latestNotes(): Promise<readonly ReleaseNote[]> {
  try {
    const answer = await fetch("notes.json", { cache: "no-store" });
    const all = (await answer.json()) as readonly ReleaseNote[];
    return all.length ? newsSince(all, VERSION_NAME) : [];
  } catch {
    return [];
  }
}

export const dayOf = ({ date }: ReleaseNote): string =>
  new Date(`${date}T12:00`).toLocaleDateString("fr-FR", { dateStyle: "long" });
