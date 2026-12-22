/** Netteté plafonnée : un téléphone n'a pas à dessiner ses 3 pixels par point */
export const MAX_RATIO = { phone: 1.5, desktop: 2 } as const;

export const pixelRatio = (device: number, phone: boolean): number =>
  Math.min(device || 1, phone ? MAX_RATIO.phone : MAX_RATIO.desktop);
