/** Ce qu'un joueur change aux dégâts, donnés puis reçus ; sans handicap, rien */
export const FORCES = {
  boost: { deals: 1.3, takes: 0.6 },
  light: { deals: 0.8, takes: 1.25 },
  heavy: { deals: 0.6, takes: 1.6 },
} as const;

export type Handicap = keyof typeof FORCES;

/** Du plus aidé au plus freiné */
export const HANDICAPS = Object.keys(FORCES) as readonly Handicap[];

/** Enregistré, ou reçu d'un autre appareil ; l'inconnu : aucun */
export const readHandicap = (value: unknown): Handicap | null =>
  HANDICAPS.find((one) => one === value) ?? null;

/** Absent quand il n'y en a pas : rien à enregistrer ni à envoyer */
export const carried = (
  handicap: Handicap | null | undefined,
): { readonly handicap?: Handicap } => (handicap ? { handicap } : {});

interface Handicapped {
  readonly handicap: Handicap | null;
}

/** Ce qui multiplie un coup ; ceux qu'on se donne ne changent pas */
export function balance(who: Handicapped, by: Handicapped): number {
  if (who === by) {
    return 1;
  }
  const deals = by.handicap ? FORCES[by.handicap].deals : 1;
  return deals * (who.handicap ? FORCES[who.handicap].takes : 1);
}
