import { NativeFeel, isTouchScreen, nativeFeel } from "../shared/native-feel";
import type { Motion, MotionSensor } from "./gyro";

const still = (): Motion => ({ x: 0, y: 0, z: 0, gx: 0, gy: 0, gz: 0 });

type AskMotion = { requestPermission?: () => Promise<string> };

/** (Safari sur iPhone et iPad demande l'accord du joueur, lors d'un appui) */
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

/** Le navigateur : 60 mesures par seconde au mieux */
class WebMotion implements MotionSensor {
  private readonly sum = still();
  private readonly out = still();
  private last = 0;
  /** Safari donne la gravité dans l'autre sens */
  private readonly sign = askMotion()?.requestPermission ? -1 : 1;

  start(): void {
    this.last = 0;
    Object.assign(this.sum, still());
    window.addEventListener("devicemotion", this.onMotion);
  }

  stop(): void {
    window.removeEventListener("devicemotion", this.onMotion);
  }

  read(): Motion {
    const { sum, out } = this;
    Object.assign(out, sum);
    sum.x = sum.y = sum.z = 0;
    return out;
  }

  private readonly onMotion = (event: DeviceMotionEvent) => {
    const { sum, sign } = this;
    const { rotationRate: turn, accelerationIncludingGravity: g } = event;
    const dt = (event.timeStamp - this.last) / 1000;
    if (turn && this.last && dt < 0.1) {
      const k = (dt * Math.PI) / 180;
      sum.x += (turn.alpha ?? 0) * k;
      sum.y += (turn.beta ?? 0) * k;
      sum.z += (turn.gamma ?? 0) * k;
    }
    this.last = event.timeStamp;
    sum.gx = (g?.x ?? 0) * sign;
    sum.gy = (g?.y ?? 0) * sign;
    sum.gz = (g?.z ?? 0) * sign;
  };
}
