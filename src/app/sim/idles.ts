import { type Pose, POSES } from "./look";
import type { Rng } from "./rng";

/** Les personnages au repos dans les menus : poses à choisir, gestes au hasard */
export const EMOTIONS = [
  ...(["neutre", "joie", "colere", "surprise"] as const),
  ...(["clin", "moue", "dormeur"] as const),
] as const;
export type EmotionId = (typeof EMOTIONS)[number];

export { POSES };
export type PoseId = Pose;

interface Geste {
  readonly name: string;
  /** Durée, retour à la pose compris (s) */
  readonly time: number;
  /** Le visage qui va avec */
  readonly emotion: EmotionId;
}

export const GESTES = {
  epousseter: { name: "S’épousseter", time: 4.2, emotion: "neutre" },
  regarder: { name: "Regarder autour", time: 4.4, emotion: "surprise" },
  etirer: { name: "S’étirer", time: 3.8, emotion: "joie" },
  epaules: { name: "Rouler les épaules", time: 3, emotion: "neutre" },
  chaussures: { name: "Regarder ses chaussures", time: 4, emotion: "moue" },
  col: { name: "Remettre son col", time: 3, emotion: "clin" },
  bras: { name: "Croiser les bras", time: 4.8, emotion: "moue" },
  saluer: { name: "Saluer", time: 2.8, emotion: "joie" },
  doigts: { name: "Craquer ses doigts", time: 3.4, emotion: "colere" },
  pied: { name: "Taper du pied", time: 3.6, emotion: "colere" },
  bailler: { name: "Bâiller", time: 3.8, emotion: "dormeur" },
} as const satisfies Record<string, Geste>;
export type GesteId = keyof typeof GESTES;

const ALL = Object.keys(GESTES) as readonly GesteId[];

/** La pose tenue entre deux gestes (s) */
export const PAUSE = { min: 3, max: 8 } as const;

/** Au-delà, les mains ne se rejoignent plus devant le ventre (m, depuis l'axe du corps) */
const CROSSED = 0.3;

/** Les gestes que ce gabarit permet ; `front` : l'épaisseur devant, à hauteur de poitrine */
export function gestesFor({ front }: { front: number }): readonly GesteId[] {
  return front <= CROSSED ? ALL : ALL.filter((id) => id !== "bras");
}

/** L'attente d'un personnage : une pose, un geste au hasard, une pose… */
export class Idles {
  /** Le geste en cours */
  geste: GesteId | null = null;
  /** Depuis son début (s) */
  at = 0;
  private last: GesteId | null = null;
  private pause: number;

  constructor(
    private readonly rng: Rng,
    private allowed: readonly GesteId[] = ALL,
  ) {
    this.pause = this.rest();
  }

  get emotion(): EmotionId {
    return this.geste ? GESTES[this.geste].emotion : "neutre";
  }

  /** Un autre gabarit : le geste en cours s'arrête s'il ne lui va pas */
  allow(allowed: readonly GesteId[]): void {
    this.allowed = allowed;
    if (this.geste && !allowed.includes(this.geste)) {
      this.stop();
    }
  }

  /** Tout de suite, sans attendre son tour */
  play(geste: GesteId): void {
    if (this.allowed.includes(geste)) {
      this.geste = this.last = geste;
      this.at = 0;
    }
  }

  stop(): void {
    this.geste = null;
    this.at = 0;
    this.pause = this.rest();
  }

  step(dt: number): void {
    if (this.geste) {
      this.at += dt;
      if (this.at >= GESTES[this.geste].time) {
        this.stop();
      }
      return;
    }
    this.pause -= dt;
    if (this.pause <= 0) {
      const others = this.allowed.filter((id) => id !== this.last);
      const among = others.length ? others : this.allowed;
      const next = among[Math.floor(this.rng() * among.length)];
      if (next) {
        this.play(next);
      }
    }
  }

  private rest(): number {
    return PAUSE.min + this.rng() * (PAUSE.max - PAUSE.min);
  }
}
