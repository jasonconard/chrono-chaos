import { Mesh, type Object3D, Vector3 } from "three/webgpu";
import { attribute, float, sin, uniform, vec3 } from "three/tsl";
import type { Fighter } from "../sim/fighter";
import { depthOf, phaseOf } from "../sim/grudge";

/** Au bout d'une mèche : de combien elle ondule, et sa vibration plus vive (m) */
const DANCE = { wide: 0.17, high: 0.11, deep: 0.15, quick: 0.035 } as const;
/** Ce qu'une vitesse fait traîner (s), et jusqu'où (m) */
const TRAIL = { move: 0.075, turn: 0.05, most: 0.5 } as const;
/** Sa victoire : ils se dressent d'autant (m) */
const LIFT = 0.62;
/** Le ressort qui les ramène : il les laisse dépasser un peu */
const SPRING = { pull: 34, drag: 5.5 } as const;
/** Elles s'agitent davantage selon ce qu'elle fait */
const MOOD = { calm: 1, dive: 1.7, surge: 2, stunned: 0.45 } as const;

const clamp = (v: number, most: number): number =>
  Math.max(-most, Math.min(most, v));

/**
 * Les cheveux de Dame Rancune dansent comme sous l'eau. Le modèle dit où en est chaque
 * sommet le long de sa mèche (« _meche », design/roster/chars/rancune.py) : la carte
 * graphique fait le reste, sans un os de plus.
 */
export class Tresses {
  static of(root: Object3D): Tresses | null {
    let found = false;
    root.traverse((object) => {
      found ||=
        object instanceof Mesh && !!object.geometry.attributes["_meche"];
    });
    return found ? new Tresses() : null;
  }

  /** Où elles traînent, dans le repère de son corps (m) */
  readonly trail = new Vector3();
  private readonly speed = new Vector3();
  private readonly before = new Vector3();
  private turned: number | null = null;
  private readonly time = uniform(0);
  private readonly mood = uniform(1);
  private readonly drawn = uniform(this.trail);

  private constructor() {}

  /** Le déplacement d'un sommet : rien à la racine, tout à la pointe */
  get sway() {
    const { time, mood } = this;
    const meche = attribute<"vec3">("_meche", "vec3");
    const [along, own] = [meche.x, meche.y.mul(Math.PI * 2)];
    // (l'onde part de la tête et descend jusqu'aux pointes)
    const wave = (pace: number, folds: number, late: number) =>
      sin(time.mul(pace).sub(along.mul(folds)).add(own.mul(late)).add(late));
    const quick = wave(5.3, 11, 3).mul(DANCE.quick);
    const dance = vec3(
      wave(1.55, 4.6, 1).mul(DANCE.wide).add(quick),
      wave(1.15, 3.8, 2).mul(DANCE.high).add(quick),
      wave(1.35, 5.2, 1.6).mul(DANCE.deep),
    );
    const loose = along.mul(along).mul(float(1.4).sub(along.mul(0.4)));
    return dance.mul(mood).mul(loose).add(this.drawn.mul(loose));
  }

  /** `lift` : ils se dressent, de 0 à 1 */
  update(
    dt: number,
    who: Pick<Fighter, "stunt">,
    root: Object3D,
    lift = 0,
  ): void {
    const { trail, speed, before } = this;
    const yaw = root.rotation.y;
    const { x, y, z } = root.position;
    const [dx, dy, dz] = [x - before.x, y - before.y, z - before.z];
    const spun = Math.atan2(
      Math.sin(yaw - (this.turned ?? yaw)),
      Math.cos(yaw - (this.turned ?? yaw)),
    );
    const jump = this.turned === null || Math.hypot(dx, dz) > 1;
    before.set(x, y, z);
    this.turned = yaw;
    const step = Math.min(dt, 0.05);
    if (step <= 0) {
      return;
    }
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const rate = jump ? 0 : 1 / dt;
    // (elles restent en arrière de ce qu'elle fait)
    const aside = -(dx * cos - dz * sin) * rate * TRAIL.move;
    const ahead = -(dx * sin + dz * cos) * rate * TRAIL.move;
    // (elle s'enfonce : ses cheveux montent)
    const up = -dy * rate * TRAIL.move + depthOf(who) * 0.25;
    const most = TRAIL.most;
    const goal = {
      x: clamp(aside + (jump ? 0 : spun * rate * TRAIL.turn), most),
      y: clamp(up + lift * LIFT, most + lift * LIFT),
      z: clamp(ahead, most),
    };
    for (const axis of ["x", "y", "z"] as const) {
      const pull = (goal[axis] - trail[axis]) * SPRING.pull;
      speed[axis] += (pull - speed[axis] * SPRING.drag) * step;
      trail[axis] = clamp(
        trail[axis] + speed[axis] * step,
        (most + lift * LIFT) * 1.3,
      );
    }
    const phase = phaseOf(who);
    const dazed = (who.stunt?.daze ?? null) !== null;
    const wild = dazed ? MOOD.stunned : lift > 0 ? MOOD.dive : MOOD.calm;
    const want =
      phase === null ? wild : phase === "surge" ? MOOD.surge : MOOD.dive;
    this.mood.value += (want - this.mood.value) * (1 - Math.exp(-6 * step));
    this.time.value += step * (0.75 + 0.25 * this.mood.value);
  }
}
