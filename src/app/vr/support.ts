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

/**
 * On est dans le navigateur d'un casque. Un téléphone sait parfois montrer deux images pour
 * une monture en carton : il n'a pas à voir le jeu en VR sur son accueil.
 */
export const wearsHeadset = (agent = navigator.userAgent): boolean =>
  /OculusBrowser|Quest|Pico|Wolvic|VisionOS/i.test(agent);

/** À appeler dans l'appui sur le bouton, avant toute attente : le navigateur l'exige */
export const openSession = (): Promise<XRSession> =>
  navigator.xr!.requestSession("immersive-vr", {
    requiredFeatures: ["local-floor"],
    optionalFeatures: ["layers"],
  });
