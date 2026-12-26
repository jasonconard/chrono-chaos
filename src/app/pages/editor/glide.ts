import type { Orbit } from "../../render/orbit";

type View = Orbit["state"];

const CALM = "(prefers-reduced-motion: reduce)";
/** Ce que dure un mouvement de la vue (ms) */
const TIME = 280;

/** La vue va d'elle-même quelque part ; un geste l'arrête */
export class Glide {
  private goal: View | null = null;

  constructor(private readonly orbit: Orbit) {}

  /** Là où elle sera, une fois arrivée */
  get end(): Readonly<View> {
    return this.goal ?? this.orbit.state;
  }

  stop(): void {
    this.goal = null;
  }

  to(way: Partial<View>): void {
    const { state } = this.orbit;
    const from = { ...state };
    const to = { ...this.end, ...way };
    const since = performance.now();
    this.goal = to;
    const calm = window.matchMedia(CALM).matches;
    const step = (now: number) => {
      if (this.goal !== to) {
        return;
      }
      const share = calm ? 1 : Math.min(1, Math.max(0, now - since) / TIME);
      const eased = 1 - (1 - share) ** 3;
      for (const key of ["x", "z", "far", "yaw"] as const) {
        state[key] = from[key] + (to[key] - from[key]) * eased;
      }
      this.orbit.onMove();
      if (share < 1) {
        requestAnimationFrame(step);
      } else {
        this.goal = null;
      }
    };
    step(since);
  }
}
