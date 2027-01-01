import {
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three/webgpu";
import type { Actions } from "../input/actions";
import type { PadLike } from "../input/gamepad";
import { SHAPES } from "../render/arsenal";
import { eyeOf } from "../sim/player";
import type { Ray } from "../sim/ray";
import { trace } from "../sim/trace";
import type { WeaponDef } from "../sim/weapon";
import type { World } from "../sim/world";
import { lineOfFire } from "./aim";
import { Swing, stretchOf, turnOf } from "./gestures";

/** L'arme et les mains dessinées (render/hands-view.ts), vues d'ici */
export interface Arms {
  readonly root: Object3D;
  /** Ce que porte chaque main, dans la pièce */
  readonly grips: { readonly right: Object3D; readonly left: Object3D };
  /** Laquelle d'une paire tire ; nulle : chacune son tour */
  turn: "R" | "L" | null;
  loosen(on: boolean): void;
  /** La deuxième main est sur l'arme, ou sur la corde */
  clasp(on: boolean): void;
  /** Un menu est ouvert : les mains pointent, sans arme */
  stow(on: boolean): void;
}

/** Une vraie main : sa paume, et là où pointe sa manette */
export interface Palm {
  readonly at: Vector3;
  readonly grip: Quaternion;
  readonly ray: Quaternion;
}

export const createPalm = (): Palm => ({
  ...{ at: new Vector3(), grip: new Quaternion(), ray: new Quaternion() },
});

const PAD = { trigger: 0, squeeze: 1 } as const;
/** Si près de l'avant du fusil, ou de la corde, la main la saisit (m) */
const REACH = { fore: 0.26, string: 0.42 } as const;
/** Le coup parti, on garde la visée le temps que la simulation le voie (s) */
const LINGER = 0.09;
/** Le point rouge des fusils de précision, à un mètre (m) */
const DOT = 0.0035;
const AHEAD = new Vector3(0, 0, -1);
/** Une lame sort du poing par le pouce, alors que le modèle la dresse */
const UPRIGHT = new Quaternion().setFromUnitVectors(
  new Vector3(0, 1, 0),
  AHEAD,
);

const down = (pad: PadLike | null, button: number) =>
  pad?.buttons[button]?.pressed ?? false;
const strung = ({ hold }: WeaponDef) =>
  hold === "bow" || hold === "sling" ? hold : null;

/** Tient l'arme dans les vraies mains : chaque façon de tenir a son geste */
export class Wielder {
  /** À poser dans la scène */
  readonly dot = new Mesh(
    new SphereGeometry(1, 8, 6),
    new MeshBasicMaterial({ color: 0xff2020, fog: false, toneMapped: false }),
  );
  /** La main gauche est prise : ni manette, ni panneau */
  busy = false;
  /** La main droite tire la corde, ou tient l'arme : sa manette ne se voit pas */
  hidden = true;
  /** Où pointe l'arme, dans la carte */
  ray: Ray | null = null;
  /** La corde, tendue par les vraies mains (0 à 1) ; nulle ailleurs */
  pull: number | null = null;
  private readonly swing = new Swing();
  private def: WeaponDef | null = null;
  /** La deuxième main tient l'arme, ou la corde */
  private held = false;
  private squeezed = false;
  private fired = false;
  /** Garde la visée, ou relâche le coup armé, encore un instant (s) */
  private after = 0;
  private freed = 0;
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly turn = new Quaternion();
  private readonly eye = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly arms: Arms,
    private readonly world: World,
    readonly palms: { readonly left: Palm; readonly right: Palm },
  ) {
    this.dot.visible = false;
  }

  /** Pose l'arme dans les mains, et rend ce que veut dire leur geste */
  step(
    dt: number,
    left: PadLike | null,
    right: PadLike | null,
    actions: Readonly<Actions>,
    /** La gâchette gauche a déjà un usage : une porte */
    taken: boolean,
  ): Readonly<Actions> {
    const { weapon } = this.world.me;
    const { def } = weapon;
    const { arms, palms } = this;
    if (def !== this.def) {
      this.def = def;
      this.held = false;
      this.after = this.freed = 0;
      this.swing.reset();
    }
    const { grips } = arms;
    grips.right.position.copy(palms.right.at);
    grips.right.quaternion.copy(palms.right.ray);
    grips.left.position.copy(palms.left.at);
    grips.left.quaternion.copy(palms.left.ray);
    this.pull = null;
    this.busy = false;
    this.hidden = true;
    arms.turn = null;
    let { fire } = actions;
    const string = strung(def);
    if (string) {
      fire = this.draw(dt, string, fire);
    } else if (def.hold === "pair") {
      const other = down(left, PAD.trigger) && !taken;
      arms.turn = turnOf(other, fire, weapon);
      this.busy = true;
      fire ||= other;
    } else if (def.melee) {
      fire = this.strike(dt, def, fire);
    } else {
      this.support(def, down(left, PAD.squeeze));
    }
    arms.clasp(this.held);
    return fire === actions.fire ? actions : { ...actions, fire };
  }

  /** Assis à un poste : plus rien en main, et le tir part du canon */
  sit(ray: Ray | null, mouth: Vector3, rig: Object3D): void {
    const { arms, a } = this;
    this.busy = this.hidden = false;
    this.pull = null;
    this.ray = ray;
    this.def = null;
    if (ray) {
      // (la traînée des balles part de la main : elle est au bout du canon)
      const { right } = arms.grips;
      right.position.copy(rig.worldToLocal(a.copy(mouth)));
    }
    this.mark(ray, this.world.me.weapon.def.range);
  }

  /** La pièce posée dans la carte : d'où part le coup, et vers où. `gaze` : le regard, ici */
  aim(rig: Object3D, gaze: Vector3): void {
    const { arms, world, a, b, eye } = this;
    const { me, room } = world;
    const { weapon } = me;
    const { def } = weapon;
    const [ahead, up] = SHAPES[def.id].muzzle;
    const side = strung(def) || arms.turn === "L" ? "left" : "right";
    const grip = arms.grips[side];
    rig.updateMatrixWorld();
    grip.localToWorld(a.set(0, up, -ahead));
    eyeOf(me.body, eye);
    if (def.melee) {
      // (un coup part de l'épaule : entre le bout de l'arme et ce qu'on regarde)
      a.sub(eye).normalize();
      b.copy(gaze).transformDirection(rig.matrixWorld);
      b.add(a).normalize();
      const { x, y, z } = eye;
      this.ray = { x, y, z, dx: b.x, dy: b.y, dz: b.z };
    } else {
      b.copy(AHEAD).transformDirection(grip.matrixWorld);
      this.ray = lineOfFire(eye, a, b, room.blocks);
    }
    this.spot(def, me.alive && weapon.drawn > 0);
  }

  /** Un fusil de précision montre où il vise : zoomer toute la vue donnerait la nausée */
  private spot(def: WeaponDef, aiming: boolean): void {
    this.mark(def.scope && aiming ? this.ray : null, def.range);
  }

  /** Le point rouge, là où ce rayon touche ; nul : aucun */
  mark(ray: Ray | null, range: number): void {
    const { dot, world } = this;
    const hit = ray && trace(world, world.me, ray, range);
    dot.visible = hit !== null;
    if (hit) {
      dot.position.set(hit.x, hit.y, hit.z);
      dot.scale.setScalar(DOT * Math.max(1, hit.t));
    }
  }

  /** La main gauche saisit l'avant du fusil : il pointe d'une main vers l'autre */
  private support({ id }: WeaponDef, squeeze: boolean): void {
    const { fore } = SHAPES[id];
    const { palms, a, b, turn } = this;
    const { quaternion } = this.arms.grips.right;
    const fresh = squeeze && !this.squeezed;
    this.squeezed = squeeze;
    if (!fore || !squeeze) {
      this.held = false;
      return;
    }
    // (de la poignée à l'avant, comme la manette seule le placerait)
    a.set(0, fore[1], -fore[0]).applyQuaternion(quaternion);
    b.copy(palms.left.at).sub(palms.right.at);
    this.held ||= fresh && a.distanceTo(b) < REACH.fore;
    this.busy = this.held;
    if (this.held && b.length() > 0.1) {
      turn.setFromUnitVectors(a.normalize(), b.normalize());
      quaternion.premultiply(turn);
    }
  }

  /** L'arc est à gauche ; la main droite prend la corde, recule, et lâche */
  private draw(dt: number, kind: "bow" | "sling", trigger: boolean): boolean {
    const { palms, a, b, turn } = this;
    const { quaternion } = this.arms.grips.left;
    b.copy(palms.left.at).sub(palms.right.at);
    const apart = b.length();
    const fresh = trigger && !this.fired;
    this.fired = trigger;
    if (this.held && !trigger) {
      this.after = LINGER;
    }
    this.held = trigger && (this.held || (fresh && apart < REACH.string));
    this.after = Math.max(0, this.after - (this.held ? 0 : dt));
    this.busy = true;
    this.hidden = this.held;
    this.pull = this.held ? stretchOf(kind, apart) : 0;
    if ((this.held || this.after > 0) && apart > 0.1) {
      a.copy(AHEAD).applyQuaternion(quaternion);
      turn.setFromUnitVectors(a, b.normalize());
      quaternion.premultiply(turn);
    }
    return this.held;
  }

  /** On frappe pour de vrai ; tenir la gâchette avant arme un coup plus fort */
  private strike(dt: number, def: WeaponDef, trigger: boolean): boolean {
    const { palms, a, arms } = this;
    const { quaternion } = arms.grips.right;
    const [ahead, up] = SHAPES[def.id].muzzle;
    if (def.id !== "knuckles" && def.id !== "fists") {
      quaternion.copy(palms.right.grip).multiply(UPRIGHT);
    }
    a.set(0, up, -ahead).applyQuaternion(quaternion).add(palms.right.at);
    this.freed = Math.max(0, this.freed - dt);
    if (this.swing.step(dt, a, Math.hypot(ahead, up))) {
      this.freed = trigger ? LINGER : 0;
      return !trigger;
    }
    return trigger && this.freed === 0;
  }
}
