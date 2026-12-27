import { signal } from "@angular/core";
import { loadSettings } from "../game/settings";
import { nativeFeel } from "./native-feel";

type Access = "granted" | "denied" | "ask";
type AskMotion = { requestPermission?: () => Promise<string> };

/** (Safari, et d'autres depuis, demandent l'accord du joueur, lors d'un appui) */
export const askMotion = () =>
  (globalThis as { DeviceMotionEvent?: AskMotion }).DeviceMotionEvent;

const access = signal<Access>("ask");
export const gyroAccess = access.asReadonly();

/** Sans appui, le navigateur ne dit que ce qu'il sait déjà */
async function request(): Promise<Access> {
  const ask = askMotion();
  let answer: Access = "granted";
  if (!nativeFeel() && ask?.requestPermission) {
    answer = await ask.requestPermission().then(
      (said) => (said === "granted" ? "granted" : "denied"),
      () => "ask" as const,
    );
  }
  access.set(answer);
  return answer;
}

/** À appeler pendant un appui. Faux si le joueur refuse. */
export const allowGyro = async (): Promise<boolean> =>
  (await request()) === "granted";

/**
 * Au lancement. Safari oublie l'accord d'une fois à l'autre : à qui joue au gyroscope,
 * le premier appui le redemande, dans les menus plutôt qu'en pleine partie.
 */
export function wakeGyro(): () => void {
  const again = () => void allowGyro();
  let over = false;
  if (nativeFeel() || !askMotion()?.requestPermission) {
    access.set("granted");
  } else {
    void request().then((answer) => {
      if (answer === "ask" && !over && loadSettings().gyro) {
        window.addEventListener("click", again, { once: true, capture: true });
      }
    });
  }
  return () => {
    over = true;
    window.removeEventListener("click", again, true);
  };
}
