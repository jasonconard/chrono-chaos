import { Group, Mesh, Object3D, Vector3 } from "three/webgpu";
import type { Weapon, WeaponDef, WeaponId } from "../sim/weapon";
import { Arsenal, SHAPES } from "./arsenal";
import { disposeTree } from "./dispose";
import type { HandCharm } from "./hand-charm";
import type { HandKit } from "./hand-kit";
import { Carrier, WeaponMotion } from "./weapon-motion";
import { SHRINK, STILL, muzzleFlash } from "./weapon-view";

interface Pose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Penchée vers l'avant, tournée, puis inclinée de côté (rad) */
  readonly tip: number;
  readonly turn: number;
  readonly roll: number;
}

/** Devant l'œil, au repos, par façon de tenir */
const REST: Readonly<Record<"one" | "rifle" | "melee" | "throw", Pose>> = {
  one: { x: 0.128, y: -0.178, z: -0.35, tip: 0, turn: 0, roll: 0 },
  rifle: { x: 0.125, y: -0.215, z: -0.4, tip: 0.02, turn: 0.05, roll: 0 },
  melee: { x: 0.24, y: -0.27, z: -0.5, tip: -0.35, turn: 0.2, roll: 0.3 },
  throw: { x: 0.2, y: -0.2, z: -0.42, tip: -0.1, turn: 0.1, roll: 0.1 },
};
/** Un poing américain, plus petit qu'une lame : plus près du milieu */
const KNUCKLES: Pose = {
  ...{ x: 0.19, y: -0.17, z: -0.42, tip: 0.1, turn: 0.35, roll: 0.1 },
};
/** Les poings nus : les jointures devant, le dos de la main vers le haut */
const FIST: Pose = {
  ...{ x: 0.17, y: -0.125, z: -0.42, tip: 0.4, turn: 0, roll: 1.3 },
};
/** Celles qui cachent la vue se tiennent plus bas (m) */
const HEAVY: Partial<Record<WeaponId, number>> = {
  ...{ minigun: 0.1, rocket: 0.05, mine: 0.06 },
};
const POSES: Partial<Record<WeaponId, Pose>> = {
  ...{ knuckles: KNUCKLES, fists: FIST },
};
/** Un coup : l'élan, la frappe, puis le retour (parts du geste) */
const SWING = { length: 0.4, hit: 0.32 } as const;
const FLASH = 0.045;
const RISE = 9;

const ease = (k: number) => k * k * (3 - 2 * k);

/**
 * N'importe quelle arme de l'arsenal, tenue par une ou deux mains. Les gestes
 * sont calculés : recul, rechargement, frappe et lancer.
 */
export class GunView {
  readonly root = new Group();
  private readonly model = new Group();
  private readonly motion = new WeaponMotion();
  private readonly muzzle = new Object3D();
  private readonly flash = muzzleFlash();
  private gun: Mesh | null = null;
  private def: WeaponDef | null = null;
  /** De 1, hors de l'écran, à 0 : l'arme qu'on sort */
  private low = 1;
  private swing = 1;
  private side: 1 | -1 = 1;
  private readonly left: Object3D;
  private readonly right: Object3D;
  /** La même main, fermée : rien dedans */
  private readonly fist: Object3D;
  private lit = 0;
  private drawn = 0;
  private age = 0;
  /** Dans une vraie main (casque), plus devant l'œil */
  private loose = false;
  private clasped = true;

  constructor(
    private readonly arsenal: Arsenal,
    kit: HandKit,
    private readonly bonus: HandCharm,
    /** Le deuxième d'une paire est tenu de la main gauche, en miroir */
    side: "R" | "L" = "R",
  ) {
    this.right = kit.make("Grip", side);
    this.fist = kit.make("Fist", side);
    this.left = kit.make("Fore", "L");
    const { left, right, fist } = this;
    this.model.rotation.y = Math.PI;
    this.model.add(right, fist, left, this.muzzle);
    this.muzzle.add(this.flash);
    this.flash.visible = false;
    this.root.add(this.model);
    this.root.scale.setScalar(SHRINK);
    this.root.visible = false;
    for (const hand of [right, fist, left]) {
      this.prepare(hand);
    }
  }

  loosen(on: boolean): void {
    this.loose = on;
    this.root.scale.setScalar(on ? 1 : SHRINK);
    this.clasp(!on);
  }

  /** La main gauche tient l'avant, ou elle est ailleurs */
  clasp(on: boolean): void {
    this.clasped = on;
    this.left.visible = on && !!this.def && !!SHAPES[this.def.id].fore;
  }

  /** L'arme qu'on vient de prendre monte dans l'écran */
  raise(): void {
    this.low = 1;
    this.swing = 1;
  }

  /** `flash` : du feu au bout du canon */
  fire(flash: boolean): void {
    if (this.def?.hold === "melee" || this.def?.hold === "throw") {
      this.swing = 0;
      this.side = this.side > 0 && this.def.melee ? -1 : 1;
      return;
    }
    this.motion.kick();
    if (flash) {
      this.lit = FLASH;
      this.flash.rotation.y = Math.random() * Math.PI;
      this.flash.scale.setScalar(0.85 + Math.random() * 0.4);
    }
  }

  /** `dip` : 1 hors de l'écran, le temps de recharger une paire */
  update(dt: number, by: Carrier, weapon: Weapon, dip = 0): void {
    const { def, drawn, reloading } = weapon;
    this.hold(def);
    const { motion, root } = this;
    motion.update(dt, this.loose ? STILL : by);
    this.age += dt;
    this.low *= Math.exp(-RISE * dt);
    this.swing = Math.min(1, this.swing + dt / SWING.length);
    this.drawn += (drawn - this.drawn) * (1 - Math.exp(-25 * dt));
    this.lit -= dt;
    this.flash.visible = this.lit > 0;
    const { hold } = def;
    const rest = POSES[def.id] ?? REST[kind(hold)];
    // Le rechargement : l'arme descend et se couche, puis revient
    const k = reloading > 0 ? 1 - reloading / def.reload : 0;
    if (this.loose) {
      // (la vraie main fait le geste : il ne reste que le recul, et l'arme qui se couche)
      const tilt = ease(Math.min(1, k / 0.25, (1 - k) / 0.25));
      root.position.set(0, hold === "throw" ? -0.4 * tilt : 0, motion.z);
      root.rotation.set(motion.pitch, 0, hold === "throw" ? 0 : 0.6 * tilt);
      return;
    }
    const paired = hold === "pair";
    const busy = paired ? 0 : ease(Math.min(1, k / 0.25, (1 - k) / 0.25));
    const thrown = hold === "throw";
    const heavy = HEAVY[def.id] ?? 0;
    const down = this.low * 0.42 + busy * (thrown ? 0.5 : 0.13);
    const shake = busy * Math.sin(k * 26) * 0.03;
    const strike = this.blow();
    const back = thrown ? this.drawn : 0;
    // Le coup qu'on arme : la lame recule au-dessus de l'épaule, et tremble à fond
    const arm = def.windup ? this.drawn : 0;
    const tense = drawn === 1 ? Math.sin(this.age * 42) * 0.004 * arm : 0;
    root.position
      .set(
        rest.x + motion.x + strike.x + back * 0.03 + tense - arm * 0.03,
        rest.y +
          motion.y -
          down -
          heavy +
          strike.y +
          back * 0.06 +
          arm * 0.12 +
          shake,
        rest.z + motion.z + strike.z + (back + arm) * 0.13,
      )
      .multiplyScalar(SHRINK);
    root.position.y -= dip * 0.5 * SHRINK;
    root.rotation.set(
      ...([
        rest.tip +
          motion.pitch -
          down * 0.8 +
          strike.tip +
          back * 0.55 +
          arm * 0.5,
        rest.turn + busy * 0.25 + strike.turn,
        rest.roll + busy * (thrown ? 0 : 0.5) + strike.roll - arm * 0.55,
      ] as const),
      "YXZ",
    );
  }

  /** Bout du canon, dans le monde */
  muzzleAt(out: Vector3): Vector3 {
    return this.muzzle.getWorldPosition(out);
  }

  dispose(): void {
    disposeTree(this.root);
  }

  /** L'arme part du côté de l'élan, traverse l'écran et revient */
  private blow(): Pose {
    const { swing, side } = this;
    if (swing >= 1) {
      return { x: 0, y: 0, z: 0, tip: 0, turn: 0, roll: 0 };
    }
    const go = Math.min(1, swing / SWING.hit);
    const out = swing < SWING.hit ? 1 - (1 - go) ** 3 : 0;
    const after = 1 - ease((swing - SWING.hit) / (1 - SWING.hit));
    const k = swing < SWING.hit ? out : after;
    if (this.def?.hold === "throw") {
      return { x: -0.05 * k, y: 0.05 * k, z: -0.2 * k, ...tilt(-1.1 * k, 0) };
    }
    // (un coup vient de la droite, le suivant de la gauche)
    const cross = side > 0 ? 1 : -0.35;
    const sweep = Math.sin(go * Math.PI) * (swing < SWING.hit ? 1 : 0);
    return {
      ...{ x: -0.2 * k * cross + sweep * 0.05, y: 0.06 * k, z: -0.16 * k },
      ...{ tip: -0.3 * k, turn: 0.5 * k * cross, roll: 1.25 * k * cross },
    };
  }

  /** Change de modèle, et place les mains et le bout du canon */
  private hold(def: WeaponDef): void {
    if (def === this.def) {
      return;
    }
    this.def = def;
    this.gun?.removeFromParent();
    this.gun = this.arsenal.make(def.id);
    this.prepare(this.gun);
    this.model.add(this.gun);
    const { muzzle, fore } = SHAPES[def.id];
    this.muzzle.position.set(0, muzzle[1], muzzle[0]);
    this.left.visible = !!fore && this.clasped;
    this.fist.visible = def.id === "fists";
    this.right.visible = !this.fist.visible;
    if (fore) {
      this.left.position.set(0, fore[1], fore[0]);
    }
  }

  private prepare(part: Object3D): void {
    this.bonus.wear(part);
    part.traverse((object) => {
      object.receiveShadow = object instanceof Mesh;
      object.frustumCulled = false;
    });
  }
}

const tilt = (tip: number, roll: number) => ({ tip, turn: 0, roll });

const kind = (hold: WeaponDef["hold"]) =>
  hold === "rifle" || hold === "melee" || hold === "throw" ? hold : "one";
