/** Cet appareil a un casque, et ce navigateur sait s'en servir */
export async function hasHeadset(): Promise<boolean> {
  try {
    const { xr } = navigator as Partial<Navigator>;
    return (await xr?.isSessionSupported("immersive-vr")) ?? false;
  } catch {
    // (interdit par la page ou l'appareil)
    return false;
  }
}

/** À appeler dans l'appui sur le bouton, avant toute attente : le navigateur l'exige */
export const openSession = (): Promise<XRSession> =>
  navigator.xr!.requestSession("immersive-vr", {
    requiredFeatures: ["local-floor"],
    optionalFeatures: ["layers"],
  });
