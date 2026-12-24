import type { EmotionId } from "./idles";
import type { Rng } from "./rng";

/** Ce que fait un visage : de 0 (au repos) à 1, ou de -1 à 1 quand il y a deux sens */
export interface Face {
  /** Les paupières ; sous zéro, l'œil s'écarquille */
  lidL: number;
  lidR: number;
  /** La paupière du bas, qui remonte */
  squint: number;
  browUp: number;
  /** 1 : froncés ; -1 : inquiets */
  browTilt: number;
  /** Chaque coin de la bouche, vers le haut ou vers le bas */
  smileL: number;
  smileR: number;
  jaw: number;
  /** La bouche se resserre en rond */
  round: number;
  /** Ce qu'on voit des dents, bouche ouverte */
  teeth: number;
  /** Où vont les yeux, d'un côté ou de l'autre */
  gaze: number;
}

const REST: Face = {
  ...{ lidL: 0, lidR: 0, squint: 0, browUp: 0, browTilt: 0 },
  ...{ smileL: 0, smileR: 0, jaw: 0, round: 0, teeth: 0, gaze: 0 },
};
const PARTS = Object.keys(REST) as readonly (keyof Face)[];

const AIRS: Readonly<Record<EmotionId, Partial<Face>>> = {
  neutre: {},
  joie: {
    ...{ squint: 0.55, browUp: 0.35, smileL: 1, smileR: 1 },
    ...{ jaw: 0.34, teeth: 1 },
  },
  colere: {
    ...{ lidL: 0.16, lidR: 0.16, squint: 0.35, browUp: -0.25, browTilt: 1 },
    ...{ smileL: -1, smileR: -1, round: 0.15 },
  },
  surprise: {
    ...{ lidL: -1, lidR: -1, browUp: 1, jaw: 0.85, round: 1 },
    ...{ smileL: -0.55, smileR: -0.55 },
  },
  clin: { squint: 0.15, browUp: 0.2, smileL: 0.1, smileR: 0.95 },
  moue: {
    browTilt: -0.8,
    smileL: -1,
    smileR: -1,
    round: 0.4,
    lidL: 0.1,
    lidR: 0.1,
  },
  dormeur: {
    ...{ lidL: 1, lidR: 1, browUp: 0.7, browTilt: -0.4, jaw: 1, round: 0.7 },
    ...{ smileL: -0.3, smileR: -0.3 },
  },
};

/** Passage d'un air à l'autre (s) */
export const FADE = 0.22;
/** Entre deux clignements ; un sur cinq est suivi d'un autre */
const BLINK = { min: 2, max: 6, again: 0.2, soon: 0.3 } as const;
/** Paupière : descendre, rester, remonter (s) */
const SHUT = [0.07, 0.03, 0.13] as const;
const WINK = [0.09, 0.26, 0.14] as const;
/** Entre deux clins d'œil (s) */
const TEASE = { min: 4, max: 9 } as const;
/** Entre deux regards (s), et le temps que l'œil met à y aller */
const LOOK = { min: 1.2, max: 4, time: 0.07 } as const;

/** Le visage d'un personnage dans les menus : son humeur, une émotion passagère, et ses yeux qui vivent */
export class Expression {
  /** Toujours le même objet, à lire après `update` */
  readonly face: Face = { ...REST };
  /** L'air seul, sans clignement ni regard, et celui d'où l'on vient */
  private readonly air: Face = { ...REST };
  private readonly from: Face = { ...REST };
  private shown: EmotionId;
  private faded = FADE;
  /** Temps qui reste à l'émotion passagère (s) */
  private left = 0;
  private blink: number;
  private again = false;
  /** Depuis le début du clignement, du clin d'œil (s) */
  private shutting = Infinity;
  private winking = Infinity;
  private wink: number;
  private look: number;
  private aim = 0;

  constructor(
    private readonly rng: Rng,
    private mood: EmotionId = "neutre",
  ) {
    this.shown = mood;
    this.blink = this.between(BLINK);
    this.wink = this.between(TEASE);
    this.look = this.between(LOOK);
    Object.assign(this.air, AIRS[mood]);
    Object.assign(this.face, this.air);
  }

  /** Son humeur ; avec une durée (s), une émotion passagère, qui la rend ensuite */
  feel(emotion: EmotionId, time?: number): void {
    if (time === undefined) {
      this.mood = emotion;
      if (this.left > 0) {
        return;
      }
    } else {
      this.left = time;
      if (emotion === "clin") {
        this.wink = FADE;
      }
    }
    this.show(emotion);
  }

  update(dt: number): void {
    if (this.left > 0) {
      this.left -= dt;
      if (this.left <= 0) {
        this.show(this.mood);
      }
    }
    this.faded = Math.min(FADE, this.faded + dt);
    const t = this.faded / FADE;
    const share = t * t * (3 - 2 * t);
    const to = AIRS[this.shown];
    for (const part of PARTS) {
      const start = this.from[part];
      this.air[part] = start + ((to[part] ?? 0) - start) * share;
      if (part !== "gaze") {
        this.face[part] = this.air[part];
      }
    }
    this.watch(dt);
    this.close(dt);
  }

  private show(emotion: EmotionId): void {
    if (emotion !== this.shown) {
      Object.assign(this.from, this.air);
      this.shown = emotion;
      this.faded = 0;
    }
  }

  private watch(dt: number): void {
    this.look -= dt;
    if (this.look <= 0) {
      this.look = this.between(LOOK);
      // (une fois sur deux, il revient à qui le regarde)
      const side = this.rng() * 2 - 1;
      this.aim = this.rng() < 0.5 ? 0 : side;
    }
    const step = Math.min(1, dt / LOOK.time);
    this.face.gaze += (this.aim - this.face.gaze) * step;
  }

  private close(dt: number): void {
    this.shutting += dt;
    this.winking += dt;
    this.blink -= dt;
    if (this.blink <= 0) {
      this.shutting = 0;
      this.again = !this.again && this.rng() < BLINK.again;
      this.blink = this.again ? BLINK.soon : this.between(BLINK);
    }
    if (this.shown === "clin") {
      this.wink -= dt;
      if (this.wink <= 0) {
        this.winking = 0;
        this.wink = this.between(TEASE);
      }
    }
    const { face } = this;
    const both = lid(this.shutting, SHUT);
    face.lidL += (1 - face.lidL) * both;
    face.lidR += (1 - face.lidR) * Math.max(both, lid(this.winking, WINK));
  }

  private between({ min, max }: { min: number; max: number }): number {
    return min + this.rng() * (max - min);
  }
}

/** La paupière, `at` secondes après le début : elle descend, reste, remonte */
function lid(
  at: number,
  [down, hold, up]: readonly [number, number, number],
): number {
  if (at < down) {
    return at / down;
  }
  const back = (at - down - hold) / up;
  return back < 0 ? 1 : Math.max(0, 1 - back);
}
