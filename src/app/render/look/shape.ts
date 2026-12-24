import { type SkinnedMesh, Vector3 } from "three/webgpu";
import { type Measure, NOTCH, type Shape } from "../../sim/look";

/**
 * La silhouette choisie : chaque sommet s'écarte de l'axe de son membre, ou s'en approche.
 * L'écart ne dépend que de l'endroit : la peau et le tissu qui la couvre avancent ensemble,
 * et deux pièces qui se touchent se touchent encore.
 */
export type Mold = (point: Vector3, normal: Vector3, share: Share) => void;

/** Ce que ce sommet doit à chaque membre, de 0 à 1 ; le reste est au tronc et à la tête */
export interface Share {
  armL: number;
  armR: number;
  legL: number;
  legR: number;
}

/** Les hauteurs du corps au repos (m), et ses bras */
export interface Body {
  readonly ankle: number;
  readonly knee: number;
  readonly hip: number;
  readonly waist: number;
  readonly chest: number;
  readonly shoulder: number;
  readonly neck: number;
  /** Du milieu du corps à l'axe d'une jambe */
  readonly leg: number;
  /** Le gauche, puis le droit */
  readonly arms: readonly Arm[];
}

interface Arm {
  readonly from: Vector3;
  readonly along: Vector3;
  /** De l'épaule au poignet */
  readonly long: number;
}

/** De combien chaque jauge, à fond, écarte la surface (m) */
const MOST = {
  ...{ corpulence: 0.036, epaules: 0.024, poitrine: 0.034, ventre: 0.045 },
  ...{ hanches: 0.032, bras: 0.02, cuisses: 0.03, mollets: 0.017 },
} as const;
/** On amincit moins qu'on n'épaissit : le corps de départ est déjà mince */
const THIN = 0.5;
/** Un point ne s'approche jamais de l'axe de plus que cette part */
const CORE = 0.4;
/** Ce qu'il garde au moins de sa distance au milieu, entre deux grosses cuisses */
const CLOSE = 0.5;
/** Ce que la tête gagne ou perd à fond */
const HEAD = 0.14;
/** Pour retrouver l'inclinaison de la surface (m) */
const STEP = 0.002;
/** L'anneau où la tête rejoint le haut (COU, dans design/roster/parts.py) */
const NECK = 1.555;

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const bell = (x: number, middle: number, wide: number): number =>
  Math.exp(-(((x - middle) / wide) ** 2));

/** La tête, en part de celle de son corps */
export const headSize = (shape?: Shape): number =>
  1 + ((shape?.tete ?? 0) / NOTCH) * HEAD;

/** Nul si la silhouette est celle du corps (la taille se règle à part, d'un bloc) */
export function moldOf(shape: Shape, body: Body): Mold | null {
  const plain = (Object.keys(shape) as Measure[]).every(
    (one) => one === "taille" || !shape[one],
  );
  if (plain) {
    return null;
  }
  const push = (measure: keyof typeof MOST): number => {
    const part = (shape[measure] ?? 0) / NOTCH;
    return part * MOST[measure] * (part < 0 ? THIN : 1);
  };
  const { ankle, knee, hip, waist, chest, shoulder, neck } = body;
  const all = push("corpulence");
  const [wide, bust] = [push("epaules"), push("poitrine")];
  const [belly, hips] = [push("ventre"), push("hanches")];
  const [thighs, calves] = [push("cuisses"), push("mollets")];
  const arms = push("bras");
  const head = headSize(shape) - 1;
  const crotch = hip - 0.12;

  /** L'écart autour de l'axe à cette hauteur : sur les côtés, puis devant ou derrière */
  const girth = { side: 0, front: 0 };
  const measure = (y: number, ahead: boolean): void => {
    const low = smooth(ankle + 0.04, ankle + 0.22, y);
    const top = 1 - smooth(shoulder - 0.06, neck - 0.03, y);
    const thigh = smooth(knee - 0.05, knee + 0.17, y);
    const upper = 1 - smooth(crotch, waist, y);
    const calf = bell(y, (knee + ankle) / 2 + 0.05, 0.16);
    const fat = all * (0.4 + 0.45 * thigh + 0.35 * bell(y, waist, 0.17)) * top;
    const both = (fat + thighs * thigh * upper + calves * calf) * low;
    const trunk = bell(y, waist + 0.02, 0.13) * belly;
    const seat = bell(y, hip - 0.02, 0.12) * hips;
    const back = bell(y, shoulder - 0.09, 0.12) * wide * top;
    girth.side = both + trunk * 0.75 + seat + back;
    girth.front =
      both + trunk * (ahead ? 1.15 : 0.35) + seat * 0.55 + back * 0.4;
  };
  /** La part dont ce point s'éloigne de son axe, sur un ovale */
  const spread = (x: number, z: number): number => {
    const far = x * x + z * z || 1;
    const amount = (girth.side * x * x + girth.front * z * z) / far;
    return Math.max(amount / Math.sqrt(far), -CORE);
  };

  const arm = new Vector3();
  const alongArm = (point: Vector3, limb: Arm, share: number, out: Vector3) => {
    arm.copy(point).sub(limb.from);
    const t = arm.dot(limb.along);
    arm.addScaledVector(limb.along, -t);
    const part = t / limb.long;
    const amount =
      (1 - smooth(0.7, 0.97, part)) *
      (arms * (0.55 + 0.45 * bell(part, 0.28, 0.24)) +
        all * 0.42 +
        wide * 0.6 * (1 - smooth(0.05, 0.45, part)));
    const away = arm.length() || 1;
    out.addScaledVector(arm, Math.max(amount / away, -CORE) * share);
  };

  /** L'écart à cet endroit, écrit dans `out` */
  const shift = (point: Vector3, share: Share, out: Vector3): void => {
    const { x, y, z } = point;
    out.set(0, 0, 0);
    const rest = Math.max(0, 1 - share.armL - share.armR);
    if (rest) {
      measure(y, z > 0);
      // (une jupe tient aux deux jambes à la fois : son milieu s'écarte du milieu du corps)
      const below = 1 - smooth(crotch - 0.05, hip, y);
      const own = Math.abs(share.legL - share.legR) * below;
      const axis = x < 0 ? -body.leg : body.leg;
      const around = spread(x, z) * (1 - own);
      const leg = own ? spread(x - axis, z) * own : 0;
      out.x = (x * around + (x - axis) * leg) * rest;
      out.z = z * (around + leg) * rest;
      if (own > 0.5) {
        // (jamais de l'autre côté ; chacun garde sa place, la peau sous le tissu)
        const side = x < 0 ? -1 : 1;
        out.x = side * Math.max(out.x * side, -Math.abs(x) * (1 - CLOSE));
      }
      if (bust) {
        const ahead = smooth(0.01, 0.07, z) * bell(y, chest + 0.02, 0.075);
        // (d'un seul tenant au milieu, comme un tissu tendu : sinon il perce une cravate)
        const middle = Math.max(0, Math.abs(x) - 0.075);
        out.z += bust * ahead * bell(middle, 0, 0.055) * rest;
      }
      if (head) {
        const grown = head * smooth(neck + 0.01, neck + 0.085, y) * rest;
        out.x += x * grown;
        out.y += (y - neck) * grown;
        out.z += z * grown;
      }
    }
    if (share.armL) {
      alongArm(point, body.arms[0]!, share.armL, out);
    }
    if (share.armR) {
      alongArm(point, body.arms[1]!, share.armR, out);
    }
  };

  const near = new Vector3();
  const move = new Vector3();
  const first = new Vector3();
  const second = new Vector3();
  const after = new Vector3();
  /** Ce que devient un petit pas sur la surface */
  const follow = (way: Vector3, point: Vector3, share: Share): void => {
    way.multiplyScalar(STEP);
    shift(near.copy(point).add(way), share, after);
    way.add(after).sub(move);
  };
  return (point, normal, share) => {
    first.set(-normal.z, 0, normal.x);
    if (first.lengthSq() < 1e-4) {
      first.set(1, 0, 0);
    }
    first.normalize();
    second.crossVectors(normal, first);
    shift(point, share, move);
    follow(first, point, share);
    follow(second, point, share);
    first.cross(second);
    if (first.dot(normal) > 0) {
      normal.copy(first).normalize();
    }
    point.add(move);
  };
}

/** Les mesures d'un corps, prises sur son squelette au repos */
export function bodyOf({ skeleton }: SkinnedMesh): Body {
  const at = (name: string): Vector3 => {
    const i = skeleton.bones.findIndex((bone) => bone.name === name);
    if (i < 0) {
      throw new Error(`Os absent : ${name}`);
    }
    const place = skeleton.boneInverses[i]!.clone().invert();
    return new Vector3().setFromMatrixPosition(place);
  };
  const leg = at("thighL");
  const armOf = (side: string): Arm => {
    const from = at(`upper_arm${side}`);
    const along = at(`hand${side}`).sub(from);
    const long = along.length();
    return { from, along: along.divideScalar(long), long };
  };
  return {
    ankle: at("footL").y,
    knee: at("shinL").y,
    hip: leg.y,
    waist: at("spine").y,
    chest: at("chest").y,
    shoulder: at("upper_armL").y,
    neck: NECK,
    leg: Math.abs(leg.x),
    arms: [armOf("L"), armOf("R")],
  };
}

const LIMBS: readonly (readonly [RegExp, keyof Share])[] = [
  [/^(upper_arm|forearm|hand|weapon)L$/, "armL"],
  [/^(upper_arm|forearm|hand|weapon)R$/, "armR"],
  [/^(thigh|shin|foot)L$/, "legL"],
  [/^(thigh|shin|foot)R$/, "legR"],
];

/** Le membre que porte cet os ; nul pour le tronc et la tête */
export const limbOf = (bone: string): keyof Share | null =>
  LIMBS.find(([name]) => name.test(bone))?.[1] ?? null;
