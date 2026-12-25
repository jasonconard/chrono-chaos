/** Le gyroscope et le vibreur de l'app Android (android/…/FeelPlugin.java) */
export interface NativeFeel {
  hasGyro(): boolean;
  hasVibrator(): boolean;
  gyro(on: boolean): void;
  /** « x y z gx gy gz » : rotation depuis le dernier appel (rad), puis gravité */
  turn(): string;
  /** Durées (ms) et forces (0 à 255), séparées par des virgules */
  vibrate(times: string, forces: string): void;
  /** Ouvre le choix d'une app à qui passer ce texte */
  share?(text: string): void;
  /** Pareil pour un fichier, en base64 */
  shareFile?(name: string, bytes: string): void;
  /** Le fichier ouvert depuis une autre app, en base64, rendu une seule fois ; vide : aucun */
  takeFile?(): string;
}

export const nativeFeel = (): NativeFeel | null =>
  (globalThis as { FpsFeel?: NativeFeel }).FpsFeel ?? null;

export const isTouchScreen = (): boolean =>
  window.matchMedia("(pointer: coarse)").matches;
