import { Vector3 } from "three/webgpu";
import { GESTES, type GesteId, type PoseId } from "../../sim/idles";
import {
  type Arm,
  type Body,
  type BodyKey,
  type BoneName,
  type Hold,
  type Posture,
  type Rig,
  type Side,
  frame,
  STILL,
} from "./rig";

type Triple = readonly [number, number, number];

const { sin, cos, PI, min, max, abs } = Math;
const wave = (t: number, every: number) => sin((2 * PI * t) / every);
const smooth = (t: number) => t * t * (3 - 2 * t);
const ramp = (from: number, to: number, t: number) =>
  smooth(min(1, max(0, (t - from) / (to - from))));

// --- les mains -------------------------------------------------------------
// Tout est écrit pour la main gauche (x : vers l'extérieur) ; la droite est son miroir.

const mirrored = ([x, y, z]: Triple, side: Side) =>
  new Vector3(side === "L" ? x : -x, y, z);

function hold(
  rig: Rig,
  side: Side,
  bone: BoneName,
  at: Vector3,
  ways: readonly [Triple, Triple, Triple],
): Hold {
  const [dir, palm, elbow] = ways.map((way) =>
    rig.aim(bone, mirrored(way, side)),
  ) as [Vector3, Vector3, Vector3];
  return { at: rig.carry(bone, at), turn: frame(dir, palm), elbow };
}

/** Une main dans l'air ; `x` compte pour une carrure de 17 cm, et s'élargit avec elle */
const free =
  (
    bone: BoneName,
    [x, y, z]: Triple,
    dir: Triple,
    palm: Triple,
    elbow: Triple,
  ): Arm =>
  (rig, side) => {
    const broad = abs(rig.rest[`upper_arm${side}`].x) - 0.17;
    const wide = x + broad * min(1, max(0, x / 0.17));
    const at = mirrored([wide, y, z], side);
    return hold(rig, side, bone, at, [dir, palm, elbow]);
  };

/** Une main sur le corps, à cette hauteur ; `angle` : 0 devant, 90 de son côté (degrés) */
const touch =
  (
    bone: BoneName | "thigh",
    y: number,
    angle: number,
    gap: number,
    dir: Triple,
    palm: Triple,
    elbow: Triple,
  ): Arm =>
  (rig, side) => {
    // (devant un gros ventre, la main ne va pas aussi loin de l'autre côté)
    const short = angle < 0 ? min(1, 0.2 / rig.gauge.at(y, 0)) : 1;
    const turn = ((side === "L" ? angle : -angle) * short * PI) / 180;
    const far = rig.gauge.at(y, turn) + gap;
    const at = new Vector3(sin(turn) * far, y, cos(turn) * far);
    return hold(rig, side, bone === "thigh" ? `thigh${side}` : bone, at, [
      dir,
      palm,
      elbow,
    ]);
  };

/** Un ventre qui cache les cuisses : c'est lui qu'on époussette (m) */
const BELLY = 0.25;

/** Devant la bouche */
const mouth =
  (gap: number, dir: Triple, palm: Triple, elbow: Triple): Arm =>
  (rig, side) => {
    const at = rig.gauge.mouth.clone();
    at.z += gap;
    at.y -= 0.03;
    return hold(rig, side, "head", at, [dir, palm, elbow]);
  };

const mixArm =
  (a: Arm, b: Arm, u: number): Arm =>
  (rig, side) => {
    const from = a(rig, side);
    const to = b(rig, side);
    return {
      at: from.at.lerp(to.at, u),
      turn: from.turn.slerp(to.turn, u),
      elbow: from.elbow.lerp(to.elbow, u),
    };
  };

const KEYS = Object.keys(STILL) as BodyKey[];

export function mix(a: Posture, b: Posture, u: number): Posture {
  if (u <= 0 || a === b) {
    return a;
  }
  if (u >= 1) {
    return b;
  }
  const body = { ...a.body };
  for (const key of KEYS) {
    body[key] += (b.body[key] - a.body[key]) * u;
  }
  const arm = (key: "armL" | "armR") =>
    a[key] === b[key] ? a[key] : mixArm(a[key], b[key], u);
  return { body, armL: arm("armL"), armR: arm("armR") };
}

const HANG = free(
  "chest",
  [0.27, 0.86, 0.05],
  [-0.02, -1, 0.14],
  [-1, 0, -0.15],
  [0.5, 0, -1],
);
/** Le bras s'ouvre sur le côté avant de monter, sans quoi la main se retourne d'un coup */
const OPEN = free(
  "chest",
  [0.44, 1.3, 0.24],
  [0.7, 0.1, 0.6],
  [-0.5, -0.3, 0.7],
  [0.6, -0.7, -0.5],
);
/** La main passe devant, à distance, avant de croiser le corps */
const FRONT = free(
  "chest",
  [0.16, 1.24, 0.42],
  [-0.7, 0.3, 0.6],
  [-0.6, -0.2, -0.8],
  [1, -0.7, 0],
);
const FIST = touch(
  "hips",
  1.06,
  78,
  0.02,
  [-0.55, -0.45, 0.6],
  [-0.75, -0.2, -0.6],
  [1, 0, -0.35],
);

// --- les poses, en boucle lente --------------------------------------------

const body = (more: Partial<Body>): Body => ({ ...STILL, ...more });

/** `t` : le temps qui passe ; les périodes ne tombent jamais ensemble, rien ne se répète à l'identique */
export const STANCES: Record<PoseId, (t: number) => Posture> = {
  detendue: (t) => ({
    body: body({
      ...{ x: 0.022 + 0.012 * wave(t, 9), tilt: 1.5, twist: -3 },
      ...{ bend: 1, roll: -1.5, look: 3 * wave(t, 11), nod: 2, cock: -2 },
      ...{ outL: 0.01, foreL: -0.02, toeL: 8, outR: 0.05, foreR: 0.06 },
      toeR: 16,
    }),
    armL: HANG,
    armR: free(
      "chest",
      [0.28, 0.88, 0.09],
      [-0.05, -1, 0.3],
      [-1, 0, -0.2],
      [0.5, 0, -1],
    ),
  }),
  fiere: (t) => ({
    body: body({
      ...{ bend: -5, nod: -6 + wave(t, 7), twist: 2 * wave(t, 10) },
      ...{ look: 6 * wave(t, 12), hunchL: -5, hunchR: -5, z: 0.01 },
      ...{ outL: 0.09, outR: 0.09, toeL: 16, toeR: 16 },
    }),
    armL: FIST,
    armR: FIST,
  }),
  bagarreuse: (t) => {
    // il sautille d'un pied sur l'autre, sans quitter le sol
    const hop = abs(wave(t, 1.5));
    const jab = 0.02 * wave(t, 1.5);
    return {
      body: body({
        ...{ x: 0.02 * wave(t, 3), y: -0.055 + 0.02 * hop, z: 0.02, turn: -22 },
        ...{ lean: 5, twist: -26, bend: 12, look: -4, nod: 6, cock: 3 },
        ...{ shrugL: 6, shrugR: 6, hunchL: 8, hunchR: 8 },
        ...{ outL: 0.05, foreL: 0.15, toeL: -8, outR: 0.09, foreR: -0.14 },
        ...{ toeR: 38, heelR: 10 },
      }),
      armL: free(
        "chest",
        [0.13, 1.45, 0.4 + jab],
        [-0.3, 0.75, 0.6],
        [-0.8, -0.1, -0.6],
        [0.6, -1, 0.1],
      ),
      armR: free(
        "chest",
        [0.12, 1.42, 0.27 - jab],
        [-0.3, 0.9, 0.35],
        [-0.8, -0.1, -0.6],
        [0.6, -1, 0],
      ),
    };
  },
  timide: (t) => ({
    body: body({
      ...{ y: -0.002, turn: 3 * wave(t, 6), twist: 7 * wave(t, 6), bend: 6 },
      ...{ look: -12 + 5 * wave(t, 8), nod: 15, cock: 5, shrugL: 6, shrugR: 6 },
      ...{ hunchL: 8, hunchR: 8, toeL: -8, toeR: -8, foreR: 0.02 },
    }),
    armL: touch(
      "hips",
      0.95,
      10,
      0.02,
      [-0.75, -0.6, 0.1],
      [0, -0.2, -1],
      [1, -0.2, -0.5],
    ),
    armR: touch(
      "hips",
      0.97,
      8,
      0.07,
      [-0.8, -0.5, 0.1],
      [0, -0.2, -1],
      [1, -0.2, -0.5],
    ),
  }),
  heroique: (t) => ({
    body: body({
      ...{ y: -0.004, z: 0.03, turn: -12, twist: -16, bend: -7, look: 24 },
      ...{ nod: -9 + wave(t, 8), hunchL: -6, hunchR: -4 },
      ...{ outL: 0.07, foreL: 0.14, toeL: 6, outR: 0.09, foreR: -0.08 },
      toeR: 34,
    }),
    armL: FIST,
    armR: touch(
      "chest",
      1.42,
      -26,
      0.01,
      [-0.85, 0.5, 0.1],
      [0, 0, -1],
      [1, -0.5, 0.1],
    ),
  }),
  nonchalante: (t) => ({
    body: body({
      ...{ x: 0.045, tilt: 3, lean: -4, twist: 5, bend: -4 },
      ...{ roll: -4, look: -10 + 4 * wave(t, 10), nod: -4, cock: -8 },
      ...{ hunchL: 6, hunchR: 6, outL: 0.01, toeL: 10, outR: 0.07 },
      ...{ foreR: 0.15, toeR: 30, heelR: -2 - 5 * max(0, wave(t, 4)) },
    }),
    armL: touch(
      "hips",
      0.97,
      50,
      0,
      [-0.5, -0.8, 0.2],
      [-0.4, 0, -0.9],
      [1, 0, -0.7],
    ),
    armR: free(
      "chest",
      [0.29, 0.87, 0.02],
      [0, -1, 0.1],
      [-1, 0, -0.1],
      [0.5, 0, -1],
    ),
  }),
};

/** La boucle de `cower` (s) */
export const COWER = 2.64;

/** Il respire, quoi qu'il fasse */
export function breathe(posture: Posture, t: number): Posture {
  const breath = wave(t, 3.6);
  const { body } = posture;
  return {
    ...posture,
    body: {
      ...body,
      y: body.y - 0.001 + 0.001 * breath,
      bend: body.bend - 0.9 * breath,
      nod: body.nod - 0.4 * wave(t - 0.4, 3.6),
      shrugL: body.shrugL + 1.4 * breath,
      shrugR: body.shrugR + 1.4 * breath,
    },
  };
}

/**
 * Il se tapit, les mains sur les oreilles, et tremble : pour les figurants d'une carte, quand
 * un tir passe (extras/). `robed` : en jupe ou en robe, on se penche sans plier les genoux,
 * et le tissu tombe droit.
 */
export function cower(t: number, robed = false): Posture {
  const breath = wave(t, COWER / 2);
  const ears = free(
    "head",
    [0.125, 1.66, -0.01],
    [-0.1, 0.75, -0.65],
    [-1, 0, 0.1],
    [0.7, -0.6, 0.75],
  );
  const low = robed
    ? { y: -0.02, z: -0.12, lean: 14, bend: 62, nod: 50 }
    : { y: -0.4, z: -0.1, lean: 24, bend: 36, nod: 30 };
  return {
    body: body({
      ...low,
      ...{ x: 0.004 * wave(t, COWER / 8), y: low.y + 0.006 * breath },
      ...{ bend: low.bend - 1.5 * breath, shrugL: 12, shrugR: 12 },
      ...{ hunchL: 8, hunchR: 8, outL: -0.02, outR: -0.02, foreR: 0.05 },
    }),
    armL: ears,
    armR: ears,
  };
}

// --- les gestes ------------------------------------------------------------

/** Ce qu'un geste change à la pose : `head` la remplace, `add` s'y ajoute, le reste demeure */
interface Change {
  readonly head?: Triple;
  readonly add?: Partial<Body>;
  readonly armL?: Arm;
  readonly armR?: Arm;
}
type Key = readonly [time: number, change: Change];

function changed(base: Posture, { head, add, armL, armR }: Change): Posture {
  const body = { ...base.body };
  if (head) {
    [body.look, body.nod, body.cock] = head;
  }
  for (const key of KEYS) {
    body[key] += add?.[key] ?? 0;
  }
  return { body, armL: armL ?? base.armL, armR: armR ?? base.armR };
}

const both = (arm: Arm) => ({ armL: arm, armR: arm });

const GUIDES: Record<GesteId, (t: number) => readonly Key[]> = {
  epousseter: (t) => {
    const brush = wave(t - 0.5, 0.5);
    const sweep = wave(t - 2.1, 0.62);
    const top = (y: number, angle: number): Arm =>
      touch(
        "chest",
        y - 0.035 * brush,
        angle + 7 * brush,
        0,
        [-0.9, 0.3, 0.1],
        [0, 0, -1],
        [0.9, -0.8, 0.3],
      );
    const down = (way: number): Arm => {
      const move = 0.05 * sweep * way;
      const ways: readonly [Triple, Triple, Triple] = [
        [-0.05, -1, 0.25],
        [-0.3, 0, -1],
        [1, 0.1, -0.5],
      ];
      const thigh = touch("thigh", 0.78 + move, 50, 0, ...ways);
      const belly = touch("hips", 1.02 + move, 50, 0, ...ways);
      return (rig, side) =>
        (rig.gauge.at(1, 0) > BELLY ? belly : thigh)(rig, side);
    };
    const bent = { lean: 16, bend: 26, z: -0.05, y: -0.01 };
    return [
      [0.32, { head: [8, 12, 2], add: { bend: 2 }, armR: FRONT }],
      [0.62, { head: [18, 24, 4], add: { bend: 4 }, armR: top(1.4, -54) }],
      [1.5, { head: [14, 26, 4], add: { bend: 5 }, armR: top(1.34, -52) }],
      [1.8, { head: [6, 30, 2], add: { lean: 8, bend: 14 }, armR: FRONT }],
      [2.15, { head: [0, 38, 0], add: bent, armL: down(1), armR: down(-1) }],
      [3.4, { head: [0, 40, 0], add: bent, armL: down(1), armR: down(-1) }],
    ];
  },
  regarder: () => [
    [0.5, { head: [52, -2, 3], add: { twist: 12, x: 0.01 } }],
    [1.35, { head: [56, 2, 3], add: { twist: 13, x: 0.01 } }],
    [1.95, { head: [-52, -2, -3], add: { twist: -12, x: -0.01 } }],
    [2.75, { head: [-56, 2, -3], add: { twist: -13, x: -0.01 } }],
    // un doute : il revient voir
    [3.1, { head: [38, 6, 6], add: { twist: 9, bend: 6, z: 0.02 } }],
    [3.8, { head: [40, 6, 6], add: { twist: 9, bend: 6, z: 0.02 } }],
  ],
  etirer: (t) => {
    const side = wave(t - 1, 2.4);
    const out = free(
      "chest",
      [0.52, 1.52, 0.22],
      [0.8, 0.5, 0.3],
      [0, -0.4, 1],
      [0.6, -0.8, -0.3],
    );
    const up = free(
      "chest",
      [0.18, 2.12, 0.0],
      [-0.1, 1, 0],
      [-0.3, 0, 1],
      [1, 0, -0.2],
    );
    const tall = { bend: -9, shrugL: 14, shrugR: 14 };
    const add = { ...tall, roll: 6 * side, heelL: 12, heelR: 12 };
    return [
      [0.55, { head: [0, -4, 0], ...both(out) }],
      [1.2, { head: [0, -16, 3 * side], add, ...both(up) }],
      [2.6, { head: [0, -18, 3 * side], add, ...both(up) }],
      [3.15, { head: [0, 4, 0], add: { bend: 3 }, ...both(out) }],
    ];
  },
  epaules: (t) => {
    const u = ramp(0.1, 0.5, t) * (1 - ramp(2.4, 2.9, t));
    const a = (2 * PI * (t - 0.1)) / 1.25;
    const add = {
      ...{ shrugL: 10 - 15 * cos(a), hunchL: -13 * sin(a) },
      ...{ shrugR: 10 - 15 * cos(a + 0.5), hunchR: -13 * sin(a + 0.5) },
      ...{ bend: -3 * sin(a) },
    };
    const some = Object.fromEntries(
      Object.entries(add).map(([key, value]) => [key, value * u]),
    );
    const change = { head: [0, -3, 7 * wave(t, 2.5)] as Triple, add: some };
    return [
      [0.4, change],
      [2.5, change],
    ];
  },
  chaussures: (t) => {
    const swivel = wave(t - 1, 1.3);
    const add = {
      ...{ bend: 11, lean: 3, x: -0.02, z: -0.015, heelL: -17, foreL: 0.05 },
      ...{ toeL: 14 * swivel, twist: 5 },
    };
    return [
      [0.6, { head: [8, 34, 4], add: { ...add, heelL: 0, toeL: 0 } }],
      [1, { head: [10, 38, 6], add }],
      [2.6, { head: [4, 38, -4], add }],
      [3, { head: [-6, 36, -4], add: { bend: 11, twist: -4 } }],
      [3.4, { head: [-6, 34, -4], add: { bend: 10, twist: -4 } }],
    ];
  },
  col: (t) => {
    const tug = max(0, wave(t - 0.6, 0.75)) * ramp(0.5, 0.7, t);
    const collar = touch(
      "chest",
      1.49 - 0.035 * tug,
      24 + 13 * tug,
      0.01 + 0.04 * tug,
      [-0.55, 0.8, 0],
      [-0.4, 0, -1],
      [1, -0.7, 0.1],
    );
    const add = { bend: -3, hunchL: -4, hunchR: -4 };
    return [
      [0.6, { head: [0, -6, 0], add, ...both(collar) }],
      [1.3, { head: [9, -13, -3], add, ...both(collar) }],
      [2.1, { head: [-9, -13, 3], add, ...both(collar) }],
      [2.4, { head: [0, -4, 0], add, ...both(collar) }],
    ];
  },
  bras: (t) => {
    const under = touch(
      "chest",
      1.21,
      -30,
      0,
      [-1, 0.15, 0.05],
      [0, 0, -1],
      [0.9, -1, 0.35],
    );
    const over = touch(
      "chest",
      1.27,
      -34,
      0.055,
      [-1, 0.25, -0.1],
      [0, 0, -1],
      [0.9, -1, 0.45],
    );
    const no = 7 * wave(t - 2, 0.8) * ramp(2, 2.3, t) * (1 - ramp(3.3, 3.6, t));
    const add = { bend: -4, x: -0.015, twist: -4 };
    return [
      [0.45, { head: [0, 2, 0], ...both(FRONT) }],
      [0.95, { head: [-6, -3, 6], add, armL: under, armR: over }],
      [3.85, { head: [-6 + no, -4, 7], add, armL: under, armR: over }],
      [4.3, { head: [0, 0, 0], ...both(FRONT) }],
    ];
  },
  saluer: (t) => {
    const swing = wave(t - 0.5, 0.46);
    const hand = free(
      "chest",
      [0.36 + 0.075 * swing, 1.72, 0.16],
      [0.1 + 0.55 * swing, 1, 0.05],
      [0, 0, 1],
      [0.8, -1, -0.1],
    );
    const up = { bend: -2, roll: 3, x: 0.01, shrugR: 4 };
    return [
      [0.32, { head: [0, -2, 3], armR: OPEN }],
      [0.65, { head: [0, -4, 6], add: up, armR: hand }],
      [2.1, { head: [0, -3, 8], add: up, armR: hand }],
      [2.42, { head: [0, -2, 3], armR: OPEN }],
    ];
  },
  doigts: (t) => {
    const press = (at: number) =>
      ramp(at, at + 0.1, t) * (1 - ramp(at + 0.16, at + 0.5, t));
    const one = press(0.95);
    const two = press(1.75);
    const fist = touch(
      "chest",
      1.23 + 0.02 * one,
      4,
      0.13 - 0.03 * one,
      [-0.55, 0.1, 0.5],
      [-0.75, -0.2, -0.55],
      [1, -0.55, -0.1],
    );
    const cover = touch(
      "chest",
      1.25 + 0.02 * two,
      0,
      0.19 - 0.03 * two,
      [-0.7, 0.2, 0.3],
      [-0.3, -0.15, -0.9],
      [1, -0.55, -0.1],
    );
    const hard = { bend: 5, shrugL: 7 + 5 * one, shrugR: 7 + 5 * two };
    const arms = { armL: fist, armR: cover };
    return [
      [0.6, { head: [0, 10, 0], add: hard, ...arms }],
      [1.05, { head: [0, 8, 12 * one], add: hard, ...arms }],
      [1.7, { head: [0, 8, 0], add: hard, ...arms }],
      [1.95, { head: [0, 4, -20 * two], add: hard, ...arms }],
      [2.6, { head: [0, 2, 0], add: hard, ...arms }],
    ];
  },
  pied: (t) => {
    const on = ramp(0.4, 0.6, t) * (1 - ramp(3, 3.2, t));
    const tap = -16 * on * max(0, wave(t - 0.4, 0.42));
    const add = { x: 0.03, tilt: 2, roll: -3, heelR: tap, foreR: 0.04 };
    return [
      [0.5, { head: [-14, -4, 6], add, ...both(FIST) }],
      [1.6, { head: [-18, -6, 8], add, ...both(FIST) }],
      [2, { head: [26, -2, -4], add, ...both(FIST) }],
      [3, { head: [26, 2, -6], add, ...both(FIST) }],
    ];
  },
  bailler: (t) => {
    const hand = mouth(0.045, [-0.95, 0.25, 0.05], [0, 0, -1], [0.8, -1, 0.25]);
    const stretch = free(
      "chest",
      [0.5, 1.6, 0.02],
      [0.5, 0.85, -0.1],
      [-0.5, 0.2, 1],
      [0.5, -0.9, -0.3],
    );
    const big = { bend: -9, shrugL: 10, shrugR: 6, hunchL: -5 };
    const wake =
      12 * wave(t - 3, 0.3) * ramp(2.95, 3.05, t) * (1 - ramp(3.3, 3.5, t));
    return [
      [0.6, { head: [0, -4, 0], add: { bend: -3 }, armR: hand }],
      [0.95, { head: [-2, -13, 2], add: { bend: -6 }, armR: hand, armL: OPEN }],
      [1.4, { head: [-4, -20, 4], add: big, armR: hand, armL: stretch }],
      [2.2, { head: [-4, -22, 5], add: big, armR: hand, armL: stretch }],
      [2.55, { head: [-2, -6, 2], add: { bend: -2 }, armR: hand, armL: OPEN }],
      [2.9, { head: [0, 8, 0], add: { bend: 3 }, armR: hand }],
      [3.3, { head: [wake, 6, 0], add: { bend: 2 } }],
    ];
  },
};

/** Ce geste à cet instant, depuis cette pose : il en part et il y revient */
export function gesture(id: GesteId, at: number, base: Posture): Posture {
  const steps: readonly Key[] = [
    [0, {}],
    ...GUIDES[id](at),
    [GESTES[id].time, {}],
  ];
  const next = steps.findIndex(([time]) => at < time);
  if (next <= 0) {
    return base;
  }
  const [from, a] = steps[next - 1]!;
  const [to, b] = steps[next]!;
  return mix(
    changed(base, a),
    changed(base, b),
    smooth((at - from) / (to - from)),
  );
}

/** D'une pose à l'autre : un pied puis l'autre, levés le temps du pas */
export function step(from: Posture, to: Posture, u: number): Posture {
  const out = mix(from, to, smooth(min(1, max(0, u))));
  const legs = { ...out.body };
  for (const [side, start] of [
    ["L", 0],
    ["R", 0.5],
  ] as const) {
    const v = min(1, max(0, (u - start) / 0.5));
    let far = 0;
    for (const key of ["out", "fore"] as const) {
      const [a, b] = [from.body[`${key}${side}`], to.body[`${key}${side}`]];
      legs[`${key}${side}`] = a + (b - a) * smooth(v);
      far += abs(b - a);
    }
    for (const key of ["toe", "heel"] as const) {
      const [a, b] = [from.body[`${key}${side}`], to.body[`${key}${side}`]];
      legs[`${key}${side}`] = a + (b - a) * smooth(v);
      far += abs(b - a) / 400;
    }
    legs[`lift${side}`] += min(0.05, far * 0.6) * sin(PI * v);
  }
  return { ...out, body: legs };
}
