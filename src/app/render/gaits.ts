import type { GaitId } from "../sim/gait";

/** Le bassin : écarts avec le corps droit (m), et ses angles (degrés) */
export interface Pelvis {
  /** Plus bas, sur le côté (à gauche), en avant */
  readonly up: number;
  readonly side: number;
  readonly ahead: number;
  /** Penché en avant, incliné et tourné vers la gauche */
  readonly lean: number;
  readonly roll: number;
  readonly turn: number;
}

/** Un pied : écart au milieu du corps, en avant, hauteur (m) ; cap et pointe (degrés) */
export interface Foot {
  readonly side: number;
  readonly ahead: number;
  readonly up: number;
  readonly turn: number;
  /** Positif : sur la pointe ; négatif : sur le talon */
  readonly toe: number;
}

/** Une jambe : du pied posé devant au pied qui se lève derrière */
interface Leg {
  readonly front: number;
  readonly back: number;
  readonly lift: number;
  readonly wide: number;
  readonly turn: number;
  /** La pointe quand il se lève, le talon quand il se pose (degrés) */
  readonly toe: number;
  readonly heel?: number;
  /** Il racle le sol au lieu de se lever, et passe par le côté (m) */
  readonly drag?: number;
}

export interface Gait {
  /** Ce qu'il avance en deux pas (m) : court, il trottine */
  readonly cycle: number;
  /** Durée des deux pas dans l'animation (s) */
  readonly time: number;
  /** `at` : où en sont les deux pas, de 0 à 1 ; le pied gauche se pose à 0 */
  readonly pelvis: (at: number) => Pelvis;
  readonly left: Leg;
  /** La gauche en miroir, si elle ne dit rien */
  readonly right?: Leg;
  /**
   * Ce que le buste fait du balancement du bassin : 0, il le suit ; 1, il reste droit ;
   * au-delà, il part de l'autre côté
   */
  readonly counter: number;
}

const TAU = Math.PI * 2;
const clamp = (t: number): number => Math.min(1, Math.max(0, t));
const smooth = (t: number): number => t * t * (3 - 2 * t);
const ramp = (a: number, b: number, t: number): number =>
  smooth(clamp((t - a) / (b - a)));

/** Une vague par foulée, puis une par pas */
const wave = (at: number, late = 0): number => Math.sin(TAU * (at - late));
const bob = (at: number, late = 0.08): number =>
  Math.cos(2 * TAU * (at - late));

/** Où est ce pied ; posé, il recule exactement comme le sol */
export function footAt({ cycle }: Gait, leg: Leg, at: number): Foot {
  const { front, back, lift, wide, turn, toe, heel = 0, drag = 0 } = leg;
  const span = front + back;
  const down = span / cycle;
  const t = at - Math.floor(at);
  if (t < down) {
    const u = t / down;
    const tip = heel * (1 - ramp(0, 0.2, u)) + toe * ramp(0.55, 1, u);
    return { side: wide, ahead: front - span * u, up: 0, turn, toe: tip };
  }
  const u = (t - down) / (1 - down);
  return {
    side: wide + drag * Math.sin(Math.PI * u),
    ahead: span * smooth(u) - back,
    up: lift * Math.sin(Math.PI * u ** 0.85),
    turn: turn + drag * 200 * Math.sin(Math.PI * u),
    toe: toe + (heel - toe) * ramp(drag ? 0.6 : 0, drag ? 1 : 0.8, u),
  };
}

/** Un mouvement qui avance par à-coups : `steps` arrêts par foulée */
const jerk = (at: number, steps: number): number => {
  const part = at * steps;
  return (Math.floor(part) + ramp(0.35, 0.75, part - Math.floor(part))) / steps;
};

const RUN = 0.6;
const leg = (front: number, back: number, more: Partial<Leg> = {}): Leg => ({
  ...{ front, back, lift: 0.28, wide: 0.1, turn: 5, toe: 58, heel: -8 },
  ...more,
});

export const STYLES: Readonly<Record<GaitId, Gait>> = {
  // Le dos en arrière, le ventre en avant, les pieds en canard qui tapent
  balourd: {
    ...{ cycle: 1.75, time: RUN, counter: 0.6 },
    left: leg(0.36, 0.22, { lift: 0.2, wide: 0.19, turn: 24, toe: 30 }),
    pelvis: (at) => ({
      ...{ up: -0.09 + 0.045 * bob(at, 0.2), side: 0.045 * wave(at) },
      ...{ ahead: 0.13, lean: -15, roll: -6 * wave(at), turn: 0 },
    }),
  },
  // Plié en deux, les épaules qui roulent, de grandes foulées lourdes
  gorille: {
    ...{ cycle: 2.45, time: RUN, counter: -0.5 },
    left: leg(0.38, 0.44, { lift: 0.24, wide: 0.17, turn: 14 }),
    pelvis: (at) => ({
      ...{ up: -0.15 + 0.05 * bob(at, 0.18), side: 0.035 * wave(at) },
      ...{ ahead: -0.19, lean: 22, roll: -5 * wave(at) },
      turn: -9 * Math.cos(TAU * at),
    }),
  },
  // La gauche porte tout, la droite racle derrière. En phase avec Shamble (morts.py)
  patte: {
    ...{ cycle: 1.955, time: 0.85, counter: -0.3 },
    left: leg(0.46, 0.42, { lift: 0.13, wide: 0.13, toe: 36, turn: 6 }),
    right: {
      ...{ front: 0.02, back: 0.6, lift: 0.015, wide: 0.17, turn: 34 },
      ...{ toe: 34, heel: 14, drag: 0.09 },
    },
    pelvis: (at) => ({
      ...{ up: -0.13 + 0.045 * bob(at, 0.22), side: 0.065 * wave(at, 0.02) },
      ...{ ahead: -0.02, lean: 9 + 4 * bob(at, 0.3) },
      ...{ roll: 9 * wave(at, 0.04) - 3, turn: 8 * Math.cos(TAU * at) },
    }),
  },
  // Les genoux trop hauts, une jambe plus folle que l'autre, le buste qui se tortille
  savant: {
    ...{ cycle: 2.05, time: RUN, counter: 1.9 },
    left: leg(0.42, 0.24, { lift: 0.56, wide: 0.13, turn: 20, toe: 40 }),
    right: leg(0.32, 0.36, { lift: 0.42, wide: 0.18, turn: -4, toe: 62 }),
    pelvis: (at) => ({
      up: -0.08 + 0.045 * bob(at, 0.2) + 0.02 * wave(at, 0.1),
      ...{ side: 0.03 * wave(at), ahead: 0 },
      ...{ lean: 6 + 5 * wave(at, 0.3), roll: 7 * wave(at, 0.12) },
      turn: 13 * Math.cos(TAU * at),
    }),
  },
  // Des petits pas serrés, le buste droit, sans une secousse
  cour: {
    ...{ cycle: 1.4, time: RUN, counter: 1 },
    left: leg(0.24, 0.28, { lift: 0.1, wide: 0.055, turn: 2, toe: 44 }),
    pelvis: (at) => ({
      ...{ up: -0.035 + 0.01 * bob(at, 0.2), side: 0.008 * wave(at) },
      ...{ ahead: 0.02, lean: 0, roll: -2.5 * wave(at) },
      turn: -5 * Math.cos(TAU * at),
    }),
  },
  // Au ras du sol, de longs pas, la tête immobile
  ninja: {
    ...{ cycle: 2.6, time: RUN, counter: 1 },
    left: leg(0.42, 0.52, { lift: 0.16, wide: 0.085, turn: 0, toe: 60 }),
    pelvis: (at) => ({
      ...{ up: -0.165 + 0.012 * bob(at, 0.18), side: 0, ahead: -0.19 },
      ...{ lean: 23, roll: 0, turn: -8 * Math.cos(TAU * at) },
    }),
  },
  // Un rebond par pas, les hanches d'un côté, les épaules de l'autre
  danseur: {
    ...{ cycle: 2, time: RUN, counter: 1.6 },
    left: leg(0.3, 0.34, { lift: 0.26, wide: 0.09, turn: 12, toe: 62 }),
    pelvis: (at) => ({
      ...{ up: -0.06 + 0.06 * bob(at, 0.2), side: 0.055 * wave(at) },
      ...{ ahead: 0.03, lean: 0, roll: -11 * wave(at) },
      turn: -12 * Math.cos(TAU * at),
    }),
  },
  // Au pas de course : dos raide, genoux hauts, pieds bien parallèles
  militaire: {
    ...{ cycle: 1.7, time: RUN, counter: 1 },
    left: leg(0.26, 0.26, { lift: 0.4, wide: 0.09, turn: 0, toe: 34, heel: 0 }),
    pelvis: (at) => ({
      ...{ up: -0.05 + 0.03 * bob(at, 0.2), side: 0, ahead: 0.02 },
      ...{ lean: -2, roll: 0, turn: 0 },
    }),
  },
  // Des jambes raides et des à-coups, avec un arrêt entre deux pas
  robot: {
    ...{ cycle: 1.6, time: RUN, counter: 0.2 },
    left: leg(0.32, 0.3, { lift: 0.13, wide: 0.12, turn: 0, toe: 8, heel: 0 }),
    pelvis: (at) => {
      const tick = jerk(at, 4);
      return {
        ...{ up: -0.05 + 0.028 * bob(tick, 0.2), side: 0.03 * wave(tick) },
        ...{ ahead: 0, lean: 2, roll: -6 * wave(tick) },
        turn: -11 * Math.cos(TAU * tick),
      };
    },
  },
  // Les jambes arquées, comme s'il y avait encore un cheval au milieu
  cowboy: {
    ...{ cycle: 1.95, time: RUN, counter: 0.7 },
    left: leg(0.32, 0.36, { lift: 0.24, wide: 0.25, turn: 26, toe: 46 }),
    pelvis: (at) => ({
      ...{ up: -0.115 + 0.035 * bob(at, 0.2), side: 0.04 * wave(at) },
      ...{ ahead: 0.02, lean: 1, roll: -6 * wave(at), turn: 0 },
    }),
  },
  // Tout le corps tangue d'un bord à l'autre
  marin: {
    ...{ cycle: 1.9, time: RUN, counter: -0.35 },
    left: leg(0.32, 0.34, { lift: 0.22, wide: 0.17, turn: 14, toe: 48 }),
    pelvis: (at) => ({
      ...{ up: -0.09 + 0.035 * bob(at, 0.2), side: 0.075 * wave(at, 0.04) },
      ...{ ahead: 0, lean: 5, roll: -10 * wave(at, 0.08), turn: 0 },
    }),
  },
  // Un pas chaloupé par temps, les genoux pliés. En phase avec Shamble dansé (morts.py)
  macabre: {
    ...{ cycle: 1.955, time: 0.85, counter: 1.4 },
    left: leg(0.38, 0.36, { lift: 0.2, wide: 0.12, turn: 16, toe: 48 }),
    pelvis: (at) => ({
      ...{ up: -0.11 + 0.06 * bob(at, 0.2), side: 0.07 * wave(at, 0.02) },
      ...{ ahead: 0.02, lean: 2 + 3 * bob(at, 0.3) },
      ...{ roll: -10 * wave(at), turn: 12 * Math.cos(TAU * at) },
    }),
  },
  // Le buste resté derrière, les jambes qui filent devant
  trouillard: {
    ...{ cycle: 1.6, time: RUN, counter: 1.3 },
    left: leg(0.52, 0.08, {
      lift: 0.3,
      wide: 0.1,
      turn: 6,
      toe: 26,
      heel: -20,
    }),
    pelvis: (at) => ({
      ...{ up: -0.12 + 0.03 * bob(at, 0.2), side: 0.015 * wave(at) },
      ...{ ahead: 0.13, lean: -15, roll: 4 * wave(at) },
      turn: 9 * Math.cos(TAU * at),
    }),
  },
};

/** La vitesse où les pieds ne glissent pas, sans accélérer l'animation (m/s) */
export const paceOf = ({ cycle, time }: Gait): number => cycle / time;
