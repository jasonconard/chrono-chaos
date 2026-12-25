/** De quoi défaire et refaire : ce qu'on avait avant, et ce qu'on a défait */
export interface History<T> {
  readonly past: readonly T[];
  readonly future: readonly T[];
  /** Le geste en cours (une jauge qui glisse, un nom qu'on tape) : un seul pas */
  readonly gesture: string | null;
}

export const MOST_STEPS = 50;
export const NOTHING: History<never> = { past: [], future: [], gesture: null };

/** Retient l'état d'avant un changement, sauf si le même geste continue */
export const record = <T>(
  { past, gesture: going }: History<T>,
  before: T,
  gesture: string | null = null,
): History<T> => ({
  past:
    gesture !== null && gesture === going
      ? past
      : [...past, before].slice(-MOST_STEPS),
  ...{ future: [], gesture },
});

/** Le geste est fini : le suivant comptera à part */
export const settle = <T>(history: History<T>): History<T> => ({
  ...history,
  gesture: null,
});

interface Moved<T> {
  readonly history: History<T>;
  readonly now: T;
}

export const undo = <T>(
  { past, future }: History<T>,
  now: T,
): Moved<T> | null =>
  past.length
    ? {
        history: {
          ...{ past: past.slice(0, -1), future: [now, ...future] },
          gesture: null,
        },
        now: past.at(-1)!,
      }
    : null;

export const redo = <T>(
  { past, future }: History<T>,
  now: T,
): Moved<T> | null =>
  future.length
    ? {
        history: {
          ...{ past: [...past, now], future: future.slice(1) },
          gesture: null,
        },
        now: future[0]!,
      }
    : null;
