import {
  Bone,
  Matrix4,
  Object3D,
  Quaternion,
  SkinnedMesh,
  Vector3,
} from "three/webgpu";
import { Gauge } from "./gauge";

/** Le tronc et les pieds, en degrés et en mètres. Tout à zéro : debout, pieds à plat */
export const STILL = {
  /** Bassin : décalage (sa gauche, vers le haut depuis jambes tendues, avant), cap, vers l'avant, penché */
  ...{ x: 0, y: 0, z: 0, turn: 0, lean: 0, tilt: 0 },
  /** Buste, dans l'absolu */
  ...{ twist: 0, bend: 0, roll: 0 },
  /** Tête, dans l'absolu : vers sa gauche, vers le bas, penchée */
  ...{ look: 0, nod: 0, cock: 0 },
  /** Épaules : levées, avancées */
  ...{ shrugL: 0, shrugR: 0, hunchL: 0, hunchR: 0 },
  /** Pieds : vers l'extérieur, en avant, levé (m) ; ouvert, talon levé (degrés, négatif : la pointe) */
  ...{ outL: 0, foreL: 0, liftL: 0, toeL: 0, heelL: 0 },
  ...{ outR: 0, foreR: 0, liftR: 0, toeR: 0, heelR: 0 },
};
export type Body = typeof STILL;
export type BodyKey = keyof Body;
export type Side = "L" | "R";

/** Une main : le point touché par la paume ou visé, son orientation (`frame`), et vers où sort le coude */
export interface Hold {
  readonly at: Vector3;
  readonly turn: Quaternion;
  readonly elbow: Vector3;
}

/** Une main cherche sa place une fois le tronc posé */
export type Arm = (rig: Rig, side: Side) => Hold;

export interface Posture {
  readonly body: Body;
  readonly armL: Arm;
  readonly armR: Arm;
}

const NAMES = [
  ...(["root", "hips", "spine", "chest", "neck", "head"] as const),
  ...(["clavicleL", "upper_armL", "forearmL", "handL"] as const),
  ...(["clavicleR", "upper_armR", "forearmR", "handR"] as const),
  ...(["thighL", "shinL", "footL", "thighR", "shinR", "footR"] as const),
] as const;
export type BoneName = (typeof NAMES)[number];

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const RAD = Math.PI / 180;

/** Du poignet au creux de la main (m) */
const PALM = 0.085;
/** Épaisseur de la main et de l'avant-bras, à garder hors du corps (m) */
const HAND = 0.05;
const FOREARM = 0.045;
/** L'avant-pied et le talon, depuis la cheville (m) : le pied tourne autour d'eux */
const BALL = 0.11;
const HEEL = -0.04;

const turned = (axis: Vector3, degrees: number) =>
  new Quaternion().setFromAxisAngle(axis, degrees * RAD);
/** Cap, puis vers l'avant, puis sur le côté */
const oriented = (yaw: number, pitch: number, roll: number) =>
  turned(Y, yaw).multiply(turned(X, pitch)).multiply(turned(Z, roll));
const between = (from: Vector3, to: Vector3) =>
  new Quaternion().setFromUnitVectors(from, to);

/** Un repère : l'axe (les doigts), puis le côté (la paume) */
export function frame(axis: Vector3, side: Vector3): Quaternion {
  const x = axis.clone().normalize();
  const y = square(side, x);
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(x, y, x.clone().cross(y)),
  );
}

/** Ce qu'il reste de `side` perpendiculairement à `axis` */
function square(side: Vector3, axis: Vector3): Vector3 {
  const out = side.clone().addScaledVector(axis, -side.dot(axis));
  if (out.lengthSq() < 1e-8) {
    out.set(axis.y, axis.z, axis.x).addScaledVector(axis, -axis.y * axis.x);
  }
  return out.normalize();
}

/** Deux segments (cuisse et tibia, bras et avant-bras) jusqu'à un but, pliés vers `pole` */
function fold(from: Vector3, to: Vector3, a: number, b: number, pole: Vector3) {
  const way = to.clone().sub(from);
  const far = Math.min(
    Math.max(way.length(), Math.abs(a - b) + 0.04),
    (a + b) * 0.9985,
  );
  way.normalize();
  const side = square(pole, way);
  const along = (a * a + far * far - b * b) / (2 * a * far);
  const joint = from
    .clone()
    .addScaledVector(way, a * along)
    .addScaledVector(side, a * Math.sqrt(Math.max(0, 1 - along * along)));
  return { joint, end: from.clone().addScaledVector(way, far) };
}

/** Les points de la semelle les plus écartés, dans douze directions, depuis la cheville */
function sole(skin: SkinnedMesh, foot: string, ankle: Vector3, scale: number) {
  const { position, skinIndex, skinWeight } = skin.geometry.attributes;
  const bone = skin.skeleton.bones.findIndex(({ name }) => name === foot);
  const far = Array.from({ length: 12 }, () => -Infinity);
  const out = far.map(() => new Vector3(0, -ankle.y, 0));
  const point = new Vector3();
  for (let i = 0; position && i < position.count; i++) {
    point.fromBufferAttribute(position, i).multiplyScalar(scale);
    let held = 0;
    for (let k = 0; k < 4; k++) {
      if (skinIndex?.getComponent(i, k) === bone) {
        held += skinWeight?.getComponent(i, k) ?? 0;
      }
    }
    if (point.y > 0.07 || held < 0.2) {
      continue;
    }
    point.sub(ankle);
    for (let k = 0; k < far.length; k++) {
      const angle = (k * Math.PI) / 6;
      // (le bas du talon plutôt que son arrondi, plus loin mais plus haut)
      const along =
        point.x * Math.sin(angle) + point.z * Math.cos(angle) - 2 * point.y;
      if (along > far[k]!) {
        far[k] = along;
        out[k]!.copy(point);
      }
    }
  }
  return out;
}

/**
 * Pose un squelette de la troupe ou du créateur : les pieds restent où on les met,
 * les mains vont où on les envoie, sans traverser ce corps-ci.
 */
export class Rig {
  readonly bones: Readonly<Record<BoneName, Bone>>;
  readonly gauge: Gauge;
  /** Le tour de chaque semelle, depuis la cheville */
  private readonly soles: Readonly<Record<Side, readonly Vector3[]>>;
  /** Au repos, dans le repère du personnage */
  readonly rest: Readonly<Record<BoneName, Vector3>>;
  private readonly restTurn: Record<BoneName, Quaternion>;
  private readonly turn: Record<BoneName, Quaternion>;
  private readonly place: Record<BoneName, Vector3>;

  constructor(root: Object3D) {
    let skin: SkinnedMesh | null = null;
    root.traverse((object) => {
      if (object instanceof SkinnedMesh) {
        skin ??= object;
      }
    });
    if (!skin) {
      throw new Error("Aucun squelette");
    }
    const { bones, boneInverses } = (skin as SkinnedMesh).skeleton;
    const each = <T>(make: (index: number) => T) =>
      Object.fromEntries(
        NAMES.map((name) => {
          const index = bones.findIndex((bone) => bone.name === name);
          if (index < 0) {
            throw new Error(`Os absent : ${name}`);
          }
          return [name, make(index)];
        }),
      ) as Record<BoneName, T>;
    // (les petits et les grands sont réduits ou agrandis d'un bloc : ici, tous à la même taille)
    const size = new Vector3()
      .setFromMatrixScale(boneInverses[0]!.clone().invert())
      .toArray()[0];
    const matrix = (i: number) =>
      boneInverses[i]!.clone()
        .invert()
        .premultiply(new Matrix4().makeScale(1 / size, 1 / size, 1 / size));
    this.bones = each((i) => bones[i]!);
    this.rest = each((i) => new Vector3().setFromMatrixPosition(matrix(i)));
    this.restTurn = each((i) => {
      const turn = new Quaternion();
      matrix(i).decompose(new Vector3(), turn, new Vector3());
      return turn;
    });
    this.turn = each(() => new Quaternion());
    this.place = each(() => new Vector3());
    this.gauge = new Gauge(root, this.rest.head, 1 / size);
    this.soles = {
      L: sole(skin, "footL", this.rest.footL, 1 / size),
      R: sole(skin, "footR", this.rest.footR, 1 / size),
    };
  }

  /** Un point du corps au repos, là où l'os l'emmène maintenant */
  carry(bone: BoneName, point: Vector3): Vector3 {
    return point
      .clone()
      .sub(this.rest[bone])
      .applyQuaternion(this.turn[bone])
      .add(this.place[bone]);
  }

  aim(bone: BoneName, way: Vector3): Vector3 {
    return way.clone().applyQuaternion(this.turn[bone]).normalize();
  }

  pose({ body, armL, armR }: Posture): void {
    this.trunk(body);
    this.leg("L", body);
    this.leg("R", body);
    this.arm("L", armL(this, "L"));
    this.arm("R", armR(this, "R"));
    this.write();
  }

  private put(bone: BoneName, turn: Quaternion, parent: BoneName): void {
    this.turn[bone].copy(turn);
    this.place[bone].copy(this.carry(parent, this.rest[bone]));
  }

  private trunk(body: Body): void {
    const { rest, turn, place } = this;
    turn.root.identity();
    place.root.copy(rest.root);
    turn.hips.copy(oriented(body.turn, body.lean, body.tilt));
    place.hips.copy(rest.hips).add(new Vector3(body.x, 0, body.z));
    // (aussi haut que les deux jambes le permettent : les pieds restent au sol)
    place.hips.y +=
      body.y + Math.min(this.slack("L", body), this.slack("R", body));
    const chest = oriented(body.twist, body.bend, body.roll);
    const head = oriented(body.look, body.nod, body.cock);
    this.put("spine", turn.hips.clone().slerp(chest, 0.5), "hips");
    this.put("chest", chest, "spine");
    this.put("neck", chest.clone().slerp(head, 0.5), "chest");
    this.put("head", head, "neck");
    for (const [side, way] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      const up = turned(Z, way * body[`shrug${side}`]);
      const fore = turned(Y, -way * body[`hunch${side}`]);
      this.put(
        `clavicle${side}`,
        chest.clone().multiply(fore).multiply(up),
        "chest",
      );
    }
  }

  private ankle(side: Side, body: Body) {
    const way = side === "L" ? 1 : -1;
    const rest = this.rest[`foot${side}`];
    const heel = body[`heel${side}`];
    const yaw = turned(Y, way * body[`toe${side}`]);
    const turn = yaw.clone().multiply(turned(X, heel));
    const pivot = new Vector3(0, -rest.y, heel > 0 ? BALL : HEEL);
    const at = pivot
      .clone()
      .negate()
      .applyQuaternion(turn)
      .add(pivot.applyQuaternion(yaw))
      .add(rest)
      .add(
        new Vector3(
          way * body[`out${side}`],
          body[`lift${side}`],
          body[`fore${side}`],
        ),
      );
    // (une semelle ne plie pas : la pointe ou le talon ne doit pas entrer dans le sol)
    const lowest = Math.min(
      ...this.soles[side].map(
        (point) => at.y + point.clone().applyQuaternion(turn).y,
      ),
    );
    at.y -= Math.min(0, lowest);
    return { at, turn, yaw };
  }

  private lengths(side: Side): [number, number] {
    const { rest } = this;
    return [
      rest[`thigh${side}`].distanceTo(rest[`shin${side}`]),
      rest[`shin${side}`].distanceTo(rest[`foot${side}`]),
    ];
  }

  /** De combien le bassin peut monter avant de décoller ce pied (négatif : il doit descendre) */
  private slack(side: Side, body: Body): number {
    const hip = this.carry("hips", this.rest[`thigh${side}`]);
    const { at } = this.ankle(side, body);
    const [a, b] = this.lengths(side);
    const flat = Math.hypot(hip.x - at.x, hip.z - at.z);
    return (
      at.y + Math.sqrt(Math.max(0, ((a + b) * 0.9985) ** 2 - flat ** 2)) - hip.y
    );
  }

  private leg(side: Side, body: Body): void {
    const { rest, turn } = this;
    const [thigh, shin, foot] = [
      `thigh${side}`,
      `shin${side}`,
      `foot${side}`,
    ] as const;
    const from = this.carry("hips", rest[thigh]);
    const { at, turn: sole, yaw } = this.ankle(side, body);
    const [a, b] = this.lengths(side);
    const pole = Z.clone().applyQuaternion(yaw.clone().slerp(turn.hips, 0.5));
    const { joint, end } = fold(from, at, a, b, pole);
    const lead = (start: BoneName, stop: BoneName, way: Vector3) =>
      frame(way, pole).multiply(
        frame(rest[stop].clone().sub(rest[start]), Z).invert(),
      );
    this.put(thigh, lead(thigh, shin, joint.clone().sub(from)), "hips");
    this.put(shin, lead(shin, foot, end.sub(joint)), thigh);
    this.put(foot, sole, shin);
  }

  /** Repousse un point hors du tronc : vers où, et de combien */
  private away(point: Vector3, margin: number): Vector3 {
    const { turn, place, rest, gauge } = this;
    const out = new Vector3();
    const local = (bone: "chest" | "hips") =>
      point
        .clone()
        .sub(place[bone])
        .applyQuaternion(turn[bone].clone().invert())
        .add(rest[bone]);
    const high = local("chest");
    const upper = Math.min(1, Math.max(0, (high.y - 1) / 0.15));
    for (const [bone, weight] of [
      ["chest", upper],
      ["hips", 1 - upper],
    ] as const) {
      if (weight > 0) {
        const inside = bone === "chest" ? high : local("hips");
        const depth = gauge.depth(inside, margin);
        if (depth > 0) {
          const way = new Vector3(inside.x, 0, inside.z).normalize();
          out.addScaledVector(way.applyQuaternion(turn[bone]), depth * weight);
        }
      }
    }
    return out;
  }

  private arm(side: Side, hold: Hold): void {
    const { rest, turn } = this;
    const [collar, upper, fore, hand] = [
      `clavicle${side}`,
      `upper_arm${side}`,
      `forearm${side}`,
      `hand${side}`,
    ] as const;
    const way = side === "L" ? 1 : -1;
    const from = this.carry(collar, rest[upper]);
    const dir = X.clone().applyQuaternion(hold.turn);
    const palm = Y.clone().applyQuaternion(hold.turn);
    const wrist = hold.at.clone().addScaledVector(dir, -PALM);
    for (let i = 0; i < 2; i++) {
      const center = wrist.clone().addScaledVector(dir, PALM * 0.8);
      const one = this.away(center, HAND);
      const two = this.away(wrist, HAND * 0.8);
      wrist.add(one.lengthSq() > two.lengthSq() ? one : two);
    }

    const a = rest[upper].distanceTo(rest[fore]);
    const b = rest[fore].distanceTo(rest[hand]);
    const pole = hold.elbow.clone().normalize();
    let bent = fold(from, wrist, a, b, pole);
    // (le coude s'écarte tant que l'avant-bras entre dans le corps)
    for (let i = 0; i < 4; i++) {
      const out = new Vector3();
      for (const t of [0, 0.35, 0.7]) {
        const point = bent.joint.clone().lerp(bent.end, t);
        out.add(this.away(point, FOREARM));
      }
      if (out.lengthSq() < 1e-6) {
        break;
      }
      pole.addScaledVector(out, 7);
      bent = fold(from, wrist, a, b, pole);
    }

    const axis = rest[fore].clone().sub(rest[upper]).normalize();
    const upTo = bent.joint.clone().sub(from).normalize();
    const foreTo = bent.end.clone().sub(bent.joint).normalize();
    const held = turn[collar];
    const lift = between(axis.clone().applyQuaternion(held), upTo).multiply(
      held,
    );
    this.put(upper, lift, collar);
    const bend = between(axis.clone().applyQuaternion(lift), foreTo).multiply(
      lift,
    );
    // (la paume, bras au repos : vers la cuisse)
    const inner = square(new Vector3(-way, -1, 0), axis);
    const turnHand = hold.turn.clone().multiply(frame(axis, inner).invert());
    // l'avant-bras prend une part de la torsion du poignet
    const now = inner.clone().applyQuaternion(bend);
    const want = square(
      palm.clone().applyQuaternion(between(dir, foreTo)),
      foreTo,
    );
    const twist = Math.atan2(
      foreTo.dot(now.clone().cross(want)),
      now.dot(want),
    );
    const share = 60 * RAD * Math.sin(twist);
    this.put(
      fore,
      new Quaternion().setFromAxisAngle(foreTo, share).multiply(bend),
      upper,
    );
    this.put(hand, turnHand, fore);
  }

  /** Vers les os : chacun dans le repère de son parent */
  private write(): void {
    const { bones, turn, restTurn, place } = this;
    const whole = (name: BoneName) =>
      turn[name].clone().multiply(restTurn[name]);
    for (const name of NAMES) {
      const bone = bones[name];
      const parent = bone.parent?.name as BoneName | undefined;
      if (parent && parent in turn) {
        const back = whole(parent).invert();
        bone.quaternion.copy(back.clone().multiply(whole(name)));
        if (name === "hips") {
          bone.position
            .copy(place.hips)
            .sub(place[parent])
            .applyQuaternion(back);
        }
      } else {
        bone.quaternion.copy(whole(name));
        bone.position.copy(place[name]);
      }
    }
  }
}
