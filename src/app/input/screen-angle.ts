import { isIos } from "../shared/ios";

const FROM_PORTRAIT: Record<string, number> = {
  "portrait-primary": 0,
  "landscape-primary": 90,
  "portrait-secondary": 180,
  "landscape-secondary": 270,
};

/**
 * De combien l'écran est tourné (degrés), dans le repère du gyroscope. Chez Apple, ce
 * repère part toujours du portrait, alors que Safari compte l'angle d'un iPad depuis le
 * paysage : on se fie au nom de l'orientation, le même sur iPhone et iPad.
 */
export function screenAngle(): number {
  const { type, angle } = (screen.orientation ??
    {}) as Partial<ScreenOrientation>;
  if (!isIos()) {
    return angle ?? 90;
  }
  const old = (globalThis as { orientation?: number }).orientation ?? 90;
  return FROM_PORTRAIT[type ?? ""] ?? (old + 360) % 360;
}
