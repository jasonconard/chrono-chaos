/** Les pigeons s'effraient à moins de `near` mètres, et reviennent après `away` secondes */
export const SCARE = { near: 3.4, away: 9 } as const;

/** Où en est un pigeon, `since` secondes après son envol : 0 posé, 1 au plus loin */
export function flight(since: number): number {
  const { away } = SCARE;
  if (since >= away) {
    return 0;
  }
  // (un départ en trombe, un retour en planant)
  const leave = Math.min(1, since / 1.6);
  const back = Math.min(1, (away - since) / 2.6);
  const t = Math.min(leave, back);
  return t * t * (3 - 2 * t);
}
