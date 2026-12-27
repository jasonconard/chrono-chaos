import {
  AnimationClip,
  MathUtils,
  Matrix4,
  Object3D,
  Quaternion,
  QuaternionKeyframeTrack,
  SkinnedMesh,
  Vector3,
  VectorKeyframeTrack,
} from "three/webgpu";
import type { GaitId } from "../sim/gait";
import { type Foot, STYLES, footAt } from "./gaits";

/** Images par foulée */
const KEYS = 20;
/** De la cheville à la pointe et au talon, où le pied tourne (m) */
const BALL = 0.17;
const HEEL = -0.1;
/** Une jambe ne se tend jamais tout à fait */
const STRAIGHT = 0.998;

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

const LEFT = ["thighL", "shinL", "footL"] as const;
const RIGHT = ["thighR", "shinR", "footR"] as const;

interface Rest {
  /** Dans le repère du corps : debout, Y vers le haut, Z devant */
  readonly turn: Quaternion;
  readonly at: Vector3;
}

/** Le corps au repos, quoi qu'il soit en train de faire */
function restOf(root: Object3D): ReadonlyMap<string, Rest> {
  const rest = new Map<string, Rest>();
  root.traverse((object) => {
    if (!(object instanceof SkinnedMesh) || rest.size > 0) {
      return;
    }
    const { bones, boneInverses } = object.skeleton;
    const bind = bones.map((_, i) => boneInverses[i]!.clone().invert());
    // (les plus petits ont tout leur squelette réduit : les clés n'en savent rien)
    const size = new Vector3().setFromMatrixColumn(bind[0]!, 0).length();
    bind.forEach((matrix, i) => {
      const [at, turn, scale] = [
        new Vector3(),
        new Quaternion(),
        new Vector3(),
      ];
      matrix.decompose(at, turn, scale);
      rest.set(bones[i]!.name, { turn, at: at.divideScalar(size) });
    });
  });
  return rest;
}

const about = (axis: Vector3, degrees: number): Quaternion =>
  new Quaternion().setFromAxisAngle(axis, MathUtils.degToRad(degrees));

/** Le bassin ou un pied : le cap, puis la pente, puis le côté */
const facing = (turn: number, lean: number, roll = 0): Quaternion =>
  about(Y, turn).multiply(about(X, lean)).multiply(about(Z, -roll));

/** Les jambes et le bassin de cette course, pour ce squelette ; nul s'il est incomplet */
export function gaitClip(root: Object3D, id: GaitId): AnimationClip | null {
  const rest = restOf(root);
  const need = ["root", "hips", ...LEFT, ...RIGHT];
  if (!need.every((name) => rest.has(name))) {
    return null;
  }
  const style = STYLES[id];
  const get = (name: string): Rest => rest.get(name)!;
  const base = get("root");
  const back = base.turn.clone().invert();
  const turns = new Map<string, number[]>(need.map((name) => [name, []]));
  const hips: number[] = [];
  const times: number[] = [];
  const last = new Map<string, Quaternion>();
  const key = (name: string, turn: Quaternion): void => {
    const before = last.get(name);
    if (before && before.dot(turn) < 0) {
      turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
    }
    last.set(name, turn);
    turns.get(name)!.push(turn.x, turn.y, turn.z, turn.w);
  };

  for (let i = 0; i <= KEYS; i++) {
    const at = i / KEYS;
    times.push(at * style.time);
    const { up, side, ahead, lean, roll, turn } = style.pelvis(at);
    const bend = facing(turn, lean, roll);
    const seat = get("hips");
    const place = seat.at.clone().add(new Vector3(side, up, ahead));
    const pelvis = bend.clone().multiply(seat.turn);
    key("root", base.turn.clone());
    key("hips", back.clone().multiply(pelvis));
    place.sub(base.at).applyQuaternion(back);
    hips.push(place.x, place.y, place.z);
    place.applyQuaternion(base.turn).add(base.at);

    for (const [names, sign, late, leg] of [
      [LEFT, 1, 0, style.left],
      [RIGHT, -1, 0.5, style.right ?? style.left],
    ] as const) {
      const [thigh, shin, foot] = names.map(get) as [Rest, Rest, Rest];
      const step = footAt(style, leg, at + late);
      const socket = thigh.at.clone().sub(seat.at);
      const hip = socket.applyQuaternion(bend).add(place);
      const sole = facing(step.turn * sign, step.toe);
      const ankle = ankleOf(step, sign, foot.at.y);
      // (vers où le genou pointe ; bendKnee le met d'équerre avec la jambe)
      const out = new Vector3(0.12 * sign, 0, 1).applyQuaternion(
        facing(step.turn * sign, Math.min(step.toe, 0)),
      );
      const upper = thigh.at.distanceTo(shin.at);
      const lower = shin.at.distanceTo(foot.at);
      const knee = bendKnee({ hip, ankle, upper, lower, out });
      const high = swing(thigh, shin.at, hip, knee, out);
      const low = swing(shin, foot.at, knee, ankle, out);
      const planted = sole.multiply(foot.turn);
      key(names[0], pelvis.clone().invert().multiply(high));
      key(names[1], high.clone().invert().multiply(low));
      key(names[2], low.clone().invert().multiply(planted));
    }
  }
  return new AnimationClip(gaitName(id), style.time, [
    new VectorKeyframeTrack("hips.position", times, hips),
    ...need.map(
      (name) =>
        new QuaternionKeyframeTrack(
          `${name}.quaternion`,
          times,
          turns.get(name)!,
        ),
    ),
  ]);
}

export const gaitName = (id: GaitId): string => `Gait-${id}`;

/** La cheville, quand le pied tourne sur sa pointe ou sur son talon ; `high` : à plat */
function ankleOf(
  { side, ahead, up, turn, toe }: Foot,
  sign: number,
  high: number,
): Vector3 {
  const pivot = new Vector3(0, 0, toe > 0 ? BALL : HEEL);
  return new Vector3(0, high, 0)
    .sub(pivot)
    .applyQuaternion(about(X, toe))
    .add(pivot)
    .applyQuaternion(about(Y, turn * sign))
    .add(new Vector3(side * sign, up, ahead));
}

/** Le genou, plié vers `out` ; la cheville se rapproche si la jambe est trop courte */
function bendKnee(limb: {
  readonly hip: Vector3;
  readonly ankle: Vector3;
  readonly upper: number;
  readonly lower: number;
  readonly out: Vector3;
}): Vector3 {
  const { hip, ankle, upper, lower, out } = limb;
  const along = ankle.clone().sub(hip);
  const far = Math.min(along.length(), (upper + lower) * STRAIGHT);
  along.normalize();
  ankle.copy(hip).addScaledVector(along, far);
  out.addScaledVector(along, -out.dot(along)).normalize();
  const cos = (upper ** 2 + far ** 2 - lower ** 2) / (2 * upper * far);
  return hip
    .clone()
    .addScaledVector(along, upper * cos)
    .addScaledVector(out, upper * Math.sqrt(Math.max(0, 1 - cos * cos)));
}

/** L'os tourné vers sa nouvelle direction, le genou restant devant */
function swing(
  { turn, at }: Rest,
  end: Vector3,
  from: Vector3,
  to: Vector3,
  front: Vector3,
): Quaternion {
  const before = frame(end.clone().sub(at), Z);
  const after = frame(to.clone().sub(from), front);
  return after.multiply(before.invert()).multiply(turn);
}

const frame = (along: Vector3, front: Vector3): Quaternion => {
  const y = along.clone().normalize();
  const x = new Vector3().crossVectors(y, front).normalize();
  const z = new Vector3().crossVectors(x, y);
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(x, y, z),
  );
};
