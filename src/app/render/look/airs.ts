import { type BufferGeometry, Vector3 } from "three/webgpu";

/**
 * Les mesures du dessin, écrites par design/roster/parts_visage.py (m). L'œil : son milieu (ox, oz), sa demi-largeur, puis la courbe du haut (oh, coupée à cap),
 * celle du bas (ob) et la pente
 */
export interface EyeTrace {
  readonly ox: number;
  readonly oz: number;
  readonly ow: number;
  readonly oh: number;
  readonly cap: number;
  readonly ob: number;
  readonly tilt: number;
}

/** La bouche : demi-largeur, courbure, coin relevé, épaisseur des lèvres, dents et hauteur */
export interface MouthTrace {
  readonly mw: number;
  readonly mc: number;
  readonly ms: number;
  readonly lu: number;
  readonly ll: number;
  readonly dents: number;
  readonly mz: number;
  /** La bouche de travers des morts-vivants : ce qu'elle monte vers la gauche du personnage (m/m) */
  readonly slant?: number;
}

export interface Traces {
  readonly eye: EyeTrace;
  readonly mouth: MouthTrace;
  /** Là où commencent les sourcils (m), s'ils ne sont pas à la hauteur ordinaire */
  readonly brow?: number;
}

/** Là où commencent les sourcils : la paupière ne les emporte pas (m) */
export const BROW = 1.7655;

/** Ce qui bouge dans la géométrie ; le reste se dessine sur la peau (skin.ts) */
export const AIRS = [
  ...(["lidL", "lidR", "wide", "browUp", "browTilt"] as const),
  ...(["smileL", "smileR", "jaw"] as const),
] as const;
export type Air = (typeof AIRS)[number];
/** Des yeux en globe roulent pour de vrai : leur regard est un mouvement de plus */
export const MOVES = [...AIRS, "gaze"] as const;
export type Move = (typeof MOVES)[number];

/** Le dessin d'un visage : 1800 pixels par mètre, son milieu et son haut (parts_visage.py) */
export const DRAWN = { size: 512, scale: 1800, middle: 256, top: 32 } as const;
export const TOP = 1.826;
/** La tête, une fois à l'échelle du corps */
export const GROWN = 1.045;

/** Ce que descend le menton, bouche grande ouverte, et la hauteur où la peau s'étire (m) */
const DROP = 0.0125;
const LIP = 0.004;
/** Où les paupières se rejoignent, entre la courbe du haut et celle du bas */
export const MEET = 0.8;
/** Ce que gagne un œil écarquillé, en part de sa hauteur, et au plus (m) */
export const WIDE = { share: 0.22, most: 0.0042 } as const;

const smooth = (from: number, to: number, at: number): number => {
  const t = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** La hauteur ouverte de l'œil, à `e` de son milieu (de -1 à 1) */
export function openingOf(eye: EyeTrace, e: number): number {
  const bow = (by: number, power: number) =>
    Math.max(0, 1 - Math.abs(by) ** power) ** 0.62;
  return (
    Math.min(eye.oh * bow(e * 0.98 - 0.04, 2.4), eye.cap) + eye.ob * bow(e, 2.2)
  );
}

type Spots = BufferGeometry["attributes"][string];

/** Où tombe un sommet dans le dessin : x depuis le milieu, z la hauteur, avant la mise à l'échelle (m) */
export function placeOf(uv: Spots, i: number): { x: number; z: number } {
  const { size, scale, middle, top } = DRAWN;
  return {
    x: (uv.getX(i) * size - middle) / scale,
    z: TOP - (uv.getY(i) * size - top) / scale,
  };
}

/** Ce qu'un sommet de la peau fait dans chaque air, en mesures du dessin : x, vers le haut, vers l'avant */
function moveOf(
  air: Air,
  x: number,
  z: number,
  { mouth: { mz }, brow = BROW }: Traces,
): readonly [number, number, number] {
  const far = Math.abs(x);
  const side = Math.sign(x);
  if (air === "browUp" || air === "browTilt") {
    const from = z - brow;
    const held =
      smooth(-0.0085, 0.0045, from) * (1 - smooth(0.0245, 0.0545, from));
    const share = held * (1 - smooth(0.06, 0.085, far));
    if (air === "browUp") {
      return [0, 0.0075 * share, 0];
    }
    const inner = 1 - smooth(0.014, 0.036, far);
    const outer = smooth(0.034, 0.056, far);
    return [
      -side * 0.0022 * inner * share * smooth(0, 0.01, far),
      (0.003 * outer - 0.006 * inner) * share,
      0.0012 * inner * share,
    ];
  }
  if (air === "smileL" || air === "smileR") {
    const mine = air === "smileR" ? side > 0 : side < 0;
    if (!mine) {
      return [0, 0, 0];
    }
    const corner = smooth(0.004, 0.027, far) * (1 - smooth(0.034, 0.062, far));
    const near = Math.exp(-(((z - mz) / 0.0135) ** 2));
    const by = corner * near;
    return [side * 0.0022 * by, 0.0062 * by, 0.0008 * by];
  }
  return [0, 0, 0];
}

/** Le menton descend tout entier, la mâchoire de moins en moins jusqu'à l'oreille ; pas la nuque */
const chinAt = (x: number, across: number): number =>
  (1 - smooth(0.04, 0.095, across)) * (1 - smooth(0.085, 0.12, Math.abs(x)));

/** Cils, sourcils, moustache ou barbe : posés sur la peau (face.ts) */
export interface Posed {
  readonly geometry: BufferGeometry;
  readonly lashes: boolean;
}

interface Airs {
  /** Un déplacement par air, pour la tête puis ce qu'elle porte (m) */
  readonly shifts: readonly Float32Array[];
  /** Par sommet : 1 sur la peau, puis ce que la mâchoire le fait descendre, et ferait sous la lèvre (dessin, m) */
  readonly skin: Float32Array;
}

/** Les mouvements d'une tête moulée ; les volumes suivent la peau à laquelle ils sont accrochés */
export function airsOf(
  head: BufferGeometry,
  posed: readonly Posed[],
  traces: Traces,
): Airs {
  const uv = head.attributes["uv"]!;
  const count = uv.count;
  const total = posed.reduce(
    (sum, { geometry }) => sum + geometry.attributes["position"]!.count,
    count,
  );
  const shifts = AIRS.map(() => new Float32Array(total * 3));
  const skin = new Float32Array(total * 3);
  const rest = head.attributes["position"]!;
  let under = Infinity;
  for (let i = 0; i < count; i++) {
    under = Math.min(under, placeOf(uv, i).z);
  }
  for (let i = 0; i < count; i++) {
    const { x, z } = placeOf(uv, i);
    AIRS.forEach((air, k) => {
      const [across, up, out] = moveOf(air, x, z, traces);
      shifts[k]!.set([across * GROWN, up * GROWN, out * GROWN], i * 3);
    });
    // (sous le menton, tous les sommets sont au même endroit)
    const share = z < under + 1e-4 ? 1 : chinAt(x, Math.abs(rest.getX(i)));
    const low = Math.min(1, Math.max(0, (traces.mouth.mz - z) / LIP));
    const [here, chin] = [-DROP * share * low, -DROP * share];
    skin.set([1, here, chin], i * 3);
    shifts[AIRS.indexOf("jaw")]!.set(
      [0, here * GROWN, 0.25 * here * GROWN],
      i * 3,
    );
  }

  const find = finder(head);
  let start = count;
  for (const { geometry, lashes } of posed) {
    const { _ancre: anchors, _part: shares } = geometry.attributes;
    const many = geometry.attributes["position"]!.count;
    for (let i = 0; i < many; i++) {
      const at = (start + i) * 3;
      let x = 0;
      let z = 0;
      for (let k = 0; k < 4; k++) {
        const share = shares!.array[i * 4 + k]! / 65535;
        const from = anchors!.array[i * 4 + k]!;
        const place = placeOf(uv, from);
        x += share * place.x;
        z += share * place.z;
        for (const shift of shifts) {
          for (let axis = 0; axis < 3; axis++) {
            shift[at + axis] =
              shift[at + axis]! + share * shift[from * 3 + axis]!;
          }
        }
      }
      // (un visage de la troupe a trop peu de sommets pour porter un sourcil bien droit)
      for (const air of ["browUp", "browTilt"] as const) {
        const by = moveOf(air, x, z, traces).map((one) => one * GROWN);
        shifts[AIRS.indexOf(air)]!.set(by, at);
      }
      if (lashes) {
        const e = (Math.abs(x) - traces.eye.ox) / traces.eye.ow;
        const tall = Math.abs(e) < 1 ? openingOf(traces.eye, e) : 0;
        const lid = AIRS.indexOf(x > 0 ? "lidR" : "lidL");
        glide(x, z, -MEET * tall, find).toArray(shifts[lid]!, at);
        const up = widened(traces.eye) * tall;
        glide(x, z, up, find).toArray(shifts[AIRS.indexOf("wide")]!, at);
      }
    }
    start += many;
  }
  return { shifts, skin };
}

const before = new Vector3();
const after = new Vector3();

/** La part de sa hauteur que gagne cet œil en s'écarquillant : les grands yeux ronds, à peine */
export function widened(eye: EyeTrace): number {
  return Math.min(WIDE.share, WIDE.most / openingOf(eye, 0));
}

/** Ce que bouge un cil pour monter de `up` dans le dessin, en suivant l'arrondi du visage */
function glide(
  x: number,
  z: number,
  up: number,
  find: (x: number, z: number, into: Vector3) => boolean,
): Vector3 {
  if (!up || !find(x, z, before) || !find(x, z + up, after)) {
    return after.set(0, 0, 0);
  }
  return after.sub(before);
}

/** Retrouve le point de la peau dessiné en (x, z) */
function finder(head: BufferGeometry) {
  const uv = head.attributes["uv"]!;
  const skin = head.attributes["position"]!;
  const order = head.index!;
  const spots = Array.from({ length: uv.count }, (_, i) => placeOf(uv, i));
  return (x: number, z: number, into: Vector3): boolean => {
    for (let i = 0; i < order.count; i += 3) {
      const corners = [0, 1, 2].map((k) => order.getX(i + k));
      const [a, b, c] = corners.map((at) => spots[at]!) as [Spot, Spot, Spot];
      const area = cross(a, b, c);
      if (Math.abs(area) < 1e-12) {
        continue;
      }
      const here = { x, z };
      const shares = [
        cross(here, b, c) / area,
        cross(a, here, c) / area,
        cross(a, b, here) / area,
      ];
      if (shares.every((share) => share >= -1e-6)) {
        into.set(0, 0, 0);
        corners.forEach((at, k) => {
          into.x += shares[k]! * skin.getX(at);
          into.y += shares[k]! * skin.getY(at);
          into.z += shares[k]! * skin.getZ(at);
        });
        return true;
      }
    }
    return false;
  };
}

type Spot = Readonly<{ x: number; z: number }>;

const cross = (a: Spot, b: Spot, c: Spot): number =>
  (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
