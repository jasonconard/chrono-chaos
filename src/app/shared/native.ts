/** Dans l'app Android (Capacitor pose cet objet avant le jeu) */
export const isNativeApp = (): boolean =>
  (
    globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }
  ).Capacitor?.isNativePlatform?.() ?? false;
