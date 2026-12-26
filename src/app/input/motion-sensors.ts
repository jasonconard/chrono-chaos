import { NativeFeel, isTouchScreen, nativeFeel } from "../shared/native-feel";
import { isIos } from "../shared/ios";
import type { Motion, MotionSensor } from "./gyro";
import { Axes, SteadyMotion } from "./web-motion";

const still = (): Motion => ({ x: 0, y: 0, z: 0, gx: 0, gy: 0, gz: 0 });

type AskMotion = { requestPermission?: () => Promise<string> };

/** (Safari, et d'autres depuis, demandent l'accord du joueur, lors d'un appui) */
const askMotion = () =>
  (globalThis as { DeviceMotionEvent?: AskMotion }).DeviceMotionEvent;

export const hasGyro = (): boolean =>
  nativeFeel()?.hasGyro() ?? (isTouchScreen() && !!askMotion());

/** À appeler pendant un appui. Faux si le joueur refuse. */
export async function allowGyro(): Promise<boolean> {
  const ask = askMotion();
  if (nativeFeel() || !ask?.requestPermission) {
    return true;
  }
  return (await ask.requestPermission().catch(() => "denied")) === "granted";
}

export function createMotionSensor(): MotionSensor {
  const native = nativeFeel();
  return native ? new NativeMotion(native) : new WebMotion();
}

/** L'app Android : 200 mesures par seconde, additionnées côté Android */
class NativeMotion implements MotionSensor {
  private readonly out = still();

  constructor(private readonly native: NativeFeel) {}

  start(): void {
    this.native.gyro(true);
  }

  stop(): void {
    this.native.gyro(false);
  }

  read(): Motion {
    const { out } = this;
    const [x, y, z, gx, gy, gz] = this.native.turn().split(" ").map(Number);
    out.x = x!;
    out.y = y!;
    out.z = z!;
    out.gx = gx!;
    out.gy = gy!;
    out.gz = gz!;
    return out;
  }
}

const axes = (x: unknown, y: unknown, z: unknown): Axes | null =>
  // (selon le navigateur, un capteur muet donne null ou NaN)
  [x, y, z].every(Number.isFinite) ? ([x, y, z] as unknown as Axes) : null;

const seconds = () => performance.now() / 1000;

/** Le navigateur : une soixantaine de mesures par seconde */
class WebMotion implements MotionSensor {
  private readonly motion = new SteadyMotion();
  /** L'iPhone donne la gravité dans l'autre sens */
  private readonly sign = isIos() ? -1 : 1;

  start(): void {
    this.motion.reset(seconds());
    window.addEventListener("devicemotion", this.onMotion);
    // (Safari oublie l'accord d'un lancement à l'autre, et ne le redonne qu'à un appui)
    void askMotion()
      ?.requestPermission?.()
      .catch(() =>
        window.addEventListener("click", this.again, { once: true }),
      );
  }

  stop(): void {
    window.removeEventListener("devicemotion", this.onMotion);
    window.removeEventListener("click", this.again);
  }

  read(): Motion {
    return this.motion.read(seconds());
  }

  private readonly again = () => void allowGyro();

  private readonly onMotion = (event: DeviceMotionEvent) => {
    const { rotationRate: turn, accelerationIncludingGravity: g } = event;
    const rate = axes(turn?.alpha, turn?.beta, turn?.gamma);
    if (rate) {
      const k = Math.PI / 180;
      const sky = axes(g?.x, g?.y, g?.z);
      this.motion.feed(
        [rate[0] * k, rate[1] * k, rate[2] * k],
        sky && [sky[0] * this.sign, sky[1] * this.sign, sky[2] * this.sign],
        seconds(),
      );
    }
  };
}
