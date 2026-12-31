import { Matrix4, type Object3D, Quaternion, Vector3 } from "three/webgpu";

/**
 * Les six doigts de Veuve Filandre (design/roster/chars/filandre.py), du côté gauche.
 * Comme dans Blender : x vers sa gauche, y vers l'arrière, z vers le haut (m).
 */
const FINGERS = [
  [0.085, 0.14, 1.365, 0.44, -0.15, 1.86, 0.86, -0.7, 1.06, 0.69, -0.53, 0.19],
  [0.1, 0.165, 1.28, 0.62, 0.19, 1.84, 1.18, 0.28, 1.02, 0.93, 0.245, 0.19],
  [0.085, 0.175, 1.195, 0.44, 0.62, 1.72, 0.82, 1.23, 0.98, 0.65, 1, 0.19],
] as const;

export const STEPS = {
  /** L'os s'arrête un peu avant la pointe de l'ongle (m) */
  nail: 0.085,
  /** Un ongle lève quand il est resté aussi loin de sa place (m) ; au-delà, il la rejoint d'un coup */
  ...{ slack: 0.34, lost: 1.6 },
  /** Durée d'un pas (s), plus courte si elle court, et sa hauteur (m) */
  ...{ time: 0.2, quick: 0.11, lift: 0.3 },
  /** Il se pose en avant de sa place : autant de secondes de marche */
  lead: 0.13,
} as const;

/**
 * Repliés dans son dos, comme une règle de menuisier : chaque phalange revient sur la
 * précédente, un peu plus en arrière. Un doigt par rayon de l'éventail (rad, depuis le haut)
 */
const FOLD = {
  fan: [0.2, 0.62, 1.04],
  /** Vers l'arrière, une phalange après l'autre */
  back: [0.16, 0.12, 0.1],
  /** Il se replie, ou s'ouvre (s) ; il remue d'autant (rad) */
  ...{ time: 0.45, stir: 0.055 },
} as const;

/** Un geste où ses doigts ont un rôle ; les autres fois, ils la portent */
export type Knack = "Loom" | "Weave" | "Claw" | "Plunge" | "Flop" | "Rise";

const Z = new Vector3(0, 0, 1);
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Une rampe douce de `a` à `b` */
const ss = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const dir = new Vector3();
const lean = new Vector3();
const spot = new Vector3();

/**
 * Les articulations d'un doigt, de sa racine `a` à son ongle `e` ; `out` : le sens où il
 * s'écarte d'elle ; `fold` : de combien sa dernière phalange penche ; `up` : -1 s'il
 * agrippe par-dessous. Trop loin, il se tend, et l'ongle s'arrête avant.
 */
export function bend(
  [root, knee, wrist, tip]: readonly [Vector3, Vector3, Vector3, Vector3],
  [first, second, last]: readonly [number, number, number],
  out: Vector3,
  fold = 0.5,
  up = 1,
): void {
  lean.copy(out).multiplyScalar(fold).addScaledVector(Z, up).normalize();
  wrist.copy(tip).addScaledVector(lean, last);
  dir.subVectors(wrist, root);
  const most = (first + second) * 0.995;
  const least = Math.abs(first - second) * 1.005 + 1e-3;
  const far = Math.max(least, Math.min(most, dir.length() || least));
  dir.normalize();
  wrist.copy(root).addScaledVector(dir, far);
  const along = (first * first - second * second + far * far) / (2 * far);
  const high = Math.sqrt(Math.max(0, first * first - along * along));
  lean.copy(out).multiplyScalar(0.35).add(Z);
  lean.addScaledVector(dir, -lean.dot(dir)).normalize();
  knee.copy(root).addScaledVector(dir, along).addScaledVector(lean, high);
  tip.sub(wrist).normalize().multiplyScalar(last).add(wrist);
}

/** Où le geste veut cet ongle, à `t` s (design/roster/doigts.py) ; `rest` : sa place */
export function reachFor(
  knack: Knack,
  t: number,
  /** 0 devant, 2 derrière ; `side` : 1 à sa gauche, -1 à sa droite */
  k: number,
  side: number,
  rest: Vector3,
  nail: Vector3,
): void {
  const i = k + (side > 0 ? 0 : 3);
  const beat = Math.sin(2 * Math.PI * ((t - 0.2) / 0.42));
  const to = (x: number, y: number, z: number, by: number) =>
    void nail.lerp(spot.set(x, y, z), by);
  if (knack === "Loom" && k === 0 && side > 0) {
    // (elle pianote d'impatience)
    nail.z += 0.16 * Math.max(0, beat) * ss(1.7, 1.8, t) * (1 - ss(2.9, 3, t));
  } else if (knack === "Weave" && k === 0) {
    const [u, back] = [ss(0.18, 0.48, t), 1 - ss(1.2, 1.5, t)];
    const q = ss(0.7, 0.8, t) * back;
    to(
      side * (0.95 - 0.3 * q),
      ...([-0.7 - 0.65 * q, 1.85 - 0.55 * q] as const),
      u * back,
    );
  } else if (knack === "Claw" && k === 0 && side < 0) {
    const q = ss(0.18, 0.28, t);
    const u = ss(0.02, 0.18, t) * (1 - ss(0.4, 0.6, t));
    to(side * (0.8 - 0.75 * q), -0.7 - 0.6 * q, 1.8 - q, u);
  } else if (knack === "Plunge") {
    // (ils tiennent le fil, s'ouvrent, puis encaissent la chute)
    const high = 3.25 - 0.13 * k - (side > 0 ? 0.06 : 0);
    const held = 1 - ss(1.04, 1.18, t);
    const open = ss(0.6, 0.98, t);
    to(
      mix(side * 0.035, rest.x * 0.8, open),
      mix(0.1 + 0.035 * (k - 1), rest.y * 0.8, open),
      mix(high, 0.75, open),
      held,
    );
    const crush = ss(1.1, 1.2, t) * (1 - ss(1.4, 1.9, t));
    spot.set(rest.x, rest.y, 0).normalize();
    nail.addScaledVector(spot, 0.28 * crush);
  } else if (knack === "Flop") {
    const w = Math.sin(2 * Math.PI * (t / 0.46 + i * 0.29));
    to(
      side * (0.42 + 0.12 * w),
      ...([-0.1 + 0.34 * (k - 1) + 0.06 * w, 1.28 + 0.16 * w] as const),
      ss(0, 0.22, t) * (1 - ss(2.5, 2.8, t)),
    );
  } else if (knack === "Rise") {
    // (un par un, hors de terre)
    const u = ss(0.05 + 0.07 * i, 0.2 + 0.07 * i, t);
    nail.z += -0.9 * (1 - u) + 0.35 * Math.sin(Math.PI * u);
  }
}

interface Finger {
  readonly bones: readonly Object3D[];
  /** Racine et articulations au repos, puis celles du moment */
  readonly still: readonly [Vector3, Vector3, Vector3, Vector3];
  readonly now: readonly [Vector3, Vector3, Vector3, Vector3];
  readonly sizes: readonly [number, number, number];
  /** Au repos : l'orientation des os, la place de l'ongle, le sens où il s'écarte */
  readonly turns: readonly Quaternion[];
  readonly rest: Vector3;
  readonly out: Vector3;
  readonly k: number;
  readonly side: number;
  /** Planté là, dans le monde ; parti de `from` depuis `since` s, s'il fait un pas */
  readonly at: Vector3;
  readonly from: Vector3;
  since: number | null;
}

/** Les doigts qui la portent : posés à part de l'animation, là où elle se trouve vraiment */
export class Fingers {
  static of(root: Object3D): Fingers | null {
    const [base, chest] = ["root", "chest"].map((n) => root.getObjectByName(n));
    if (!base?.parent || !chest || !root.getObjectByName("doigt1a")) {
      return null;
    }
    return new Fingers(root, base, chest);
  }

  /** Vrai une seule image : un ongle vient de se planter, là */
  tapped: Vector3 | null = null;
  private readonly fingers: readonly Finger[];
  /** Du repère de Blender à celui du parent des os, au repos */
  private readonly home = new Matrix4();
  private readonly homeTurn = new Quaternion();
  /** Du repère du buste à celui de Blender, au repos */
  private readonly bust = new Matrix4();
  private readonly world = new Matrix4();
  private readonly back = new Matrix4();
  private readonly carry = new Matrix4();
  private readonly inside = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly swing = new Quaternion();
  private readonly goal = new Vector3();
  private readonly was = new Vector3();
  private readonly speed = new Vector3();
  private readonly one = new Vector3();
  private readonly two = new Vector3();
  private readonly past = new Vector3();
  private fresh = true;
  /** De 0, sur ses doigts, à 1, repliés */
  private shut: number | null = null;
  private time = 0;

  private constructor(
    root: Object3D,
    private readonly base: Object3D,
    private readonly chest: Object3D,
  ) {
    // (un double hérite de la pose du moment : celle du modèle est notée à part)
    const still = (object: Object3D): Matrix4 => {
      object.updateMatrix();
      object.userData["home"] ??= object.matrix.toArray();
      return new Matrix4().fromArray(object.userData["home"] as number[]);
    };
    this.home.copy(still(base));
    this.homeTurn.setFromRotationMatrix(this.home);
    const chain: Object3D[] = [];
    for (let o: Object3D | null = chest; o && o !== base; o = o.parent) {
      chain.unshift(o);
    }
    chain.forEach((bone) => this.bust.multiply(still(bone)));
    this.bust.invert();
    this.fingers = [-1, 1].flatMap((side, s) =>
      FINGERS.map((list, k) => {
        const joint = (i: number) =>
          new Vector3(list[i * 3]! * side, list[i * 3 + 1], list[i * 3 + 2]);
        const points = [joint(0), joint(1), joint(2), joint(3)] as const;
        const [a, g, c, e] = points;
        const bones = ["a", "b", "c"].map((part) =>
          root.getObjectByName(`doigt${s * 3 + k + 1}${part}`)!,
        );
        return {
          ...{ bones, k, side, since: null, still: points },
          now: [a.clone(), g.clone(), c.clone(), e.clone()] as const,
          sizes: [a.distanceTo(g), g.distanceTo(c), c.distanceTo(e)] as const,
          turns: bones.map((bone) =>
            new Quaternion().setFromRotationMatrix(still(bone)),
          ),
          rest: new Vector3(e.x, e.y, STEPS.nail),
          out: new Vector3(e.x - a.x, e.y - a.y, 0).normalize(),
          ...{ at: new Vector3(), from: new Vector3() },
        };
      }),
    );
  }

  /** Où est planté chaque ongle, dans le monde */
  get nails(): readonly Vector3[] {
    return this.fingers.map(({ at }) => at);
  }

  /** Racine, articulations et ongle de chacun, dans le repère de Blender */
  get joints(): readonly (readonly Vector3[])[] {
    return this.fingers.map(({ now }) => now);
  }

  /**
   * Après l'animation ; `knack` : son geste, commencé depuis `t` s ; `folded` : elle marche
   * sur ses jambes, les doigts repliés dans le dos
   */
  update(dt: number, knack: Knack | null, t: number, folded = false): void {
    const goal = folded ? 1 : 0;
    const by = dt / FOLD.time;
    this.shut ??= goal;
    this.shut += Math.max(-by, Math.min(by, goal - this.shut));
    this.time += dt;
    const { base, world, back, carry, fingers, was, speed, one } = this;
    const frame = base.parent!;
    this.chest.updateWorldMatrix(true, false);
    world.multiplyMatrices(frame.matrixWorld, this.home);
    back.copy(world).invert();
    this.tapped = null;
    one.setFromMatrixPosition(world);
    const jump = this.fresh || one.distanceTo(was) > STEPS.lost;
    if (dt > 0) {
      speed.subVectors(one, was).divideScalar(dt);
    }
    if (jump) {
      speed.setScalar(0);
    }
    was.copy(one);
    this.fresh = false;
    for (const finger of fingers) {
      this.walk(finger, dt, jump);
    }
    // (la racine suit le buste, l'ongle reste où il est)
    carry.multiplyMatrices(back, this.chest.matrixWorld).multiply(this.bust);
    this.inside.copy(base.matrixWorld).invert().multiply(world);
    this.swing.setFromRotationMatrix(this.inside);
    for (const finger of fingers) {
      this.pose(finger, knack, t);
    }
    if (this.shut > 0.5) {
      this.tapped = null;
    }
  }

  /** Mêle à sa pose celle d'un doigt replié, sans changer la longueur des phalanges */
  private tuck({ now, sizes, k, side }: Finger): void {
    const { carry, one, two, time } = this;
    const shut = ss(0, 1, this.shut!);
    const stir = FOLD.stir * Math.sin(time * 1.7 + k * 0.9 + side * 0.4);
    const fan = FOLD.fan[k]! + stir * (1 + k * 0.5);
    const from = this.past.copy(now[0]);
    for (let i = 0; i < 3; i++) {
      two.subVectors(now[i + 1]!, from).normalize();
      from.copy(now[i + 1]!);
      // (une sur deux revient sur ses pas)
      const sense = i === 1 ? -1 : 1;
      const wide = fan + (i === 0 ? 0 : 0.1);
      one.set(side * Math.sin(wide) * sense, 0, Math.cos(wide) * sense);
      one.y = FOLD.back[i]!;
      one.transformDirection(carry);
      two.lerp(one, shut);
      if (two.lengthSq() < 1e-4) {
        two.copy(one);
      }
      now[i + 1]!.copy(now[i]!).addScaledVector(two.normalize(), sizes[i]!);
    }
  }

  /** L'ongle reste planté, puis rejoint sa place d'un bond : jamais deux voisins à la fois */
  private walk(finger: Finger, dt: number, jump: boolean): void {
    const { at, from, rest, k, side } = finger;
    const { goal, world, speed } = this;
    goal.copy(rest).setZ(0).applyMatrix4(world);
    if (jump) {
      at.copy(goal);
      finger.since = null;
      return;
    }
    const pace = speed.length();
    goal.addScaledVector(speed, Math.min(STEPS.lead, 0.5 / (pace || 1)));
    const far = at.distanceTo(goal);
    if (finger.since === null) {
      const team = (k + (side > 0 ? 1 : 0)) % 2;
      const busy = this.fingers.some(
        (one) =>
          one.since !== null && (one.k + (one.side > 0 ? 1 : 0)) % 2 !== team,
      );
      if (far < STEPS.slack || (busy && far < STEPS.slack * 3.8)) {
        return;
      }
      from.copy(at);
      finger.since = 0;
    }
    finger.since += dt;
    const time = mix(STEPS.time, STEPS.quick, clamp((pace - 1.5) / 3));
    const u = clamp(finger.since / time);
    at.lerpVectors(from, goal, u * u * (3 - 2 * u));
    if (u >= 1) {
      finger.since = null;
      this.tapped = at;
    }
  }

  private pose(finger: Finger, knack: Knack | null, t: number): void {
    const { still, now, sizes, turns, rest, out, bones, k, side } = finger;
    const { back, carry, turn, one, two, inside, swing } = this;
    const [root, , , tip] = now;
    root.copy(still[0]).applyMatrix4(carry);
    tip.copy(finger.at).applyMatrix4(back);
    tip.z += STEPS.nail;
    if (finger.since !== null) {
      const pace = this.speed.length();
      const time = mix(STEPS.time, STEPS.quick, clamp((pace - 1.5) / 3));
      tip.z += STEPS.lift * Math.sin(Math.PI * clamp(finger.since / time));
    }
    let [fold, up] = [0.5, 1];
    if (knack) {
      reachFor(knack, t, k, side, rest, tip);
      if (knack === "Flop") {
        fold = mix(0.5, -0.35, ss(0.05, 0.22, t) * (1 - ss(2.5, 2.75, t)));
      } else if (knack === "Plunge") {
        up = 2 * ss(0.62, 0.9, t) - 1;
        up = Math.abs(up) > 0.05 ? up : 0.05;
      }
    }
    bend(now, sizes, out, fold, up);
    if (this.shut! > 0) {
      this.tuck(finger);
    }
    for (let i = 0; i < 3; i++) {
      one.subVectors(still[i + 1]!, still[i]!).normalize();
      two.subVectors(now[i + 1]!, now[i]!).normalize();
      const bone = bones[i]!;
      turn.setFromUnitVectors(one, two).multiply(turns[i]!);
      bone.quaternion.copy(swing).multiply(turn);
      bone.position.copy(now[i]!).applyMatrix4(inside);
    }
  }
}
