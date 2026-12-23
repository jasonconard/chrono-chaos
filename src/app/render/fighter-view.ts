import { Mesh, Object3D, Quaternion, Vector3 } from "three/webgpu";
import { FIGHT, Fighter, Gag } from "../sim/fighter";
import type { Hit } from "../sim/ray";
import type { Stance } from "../sim/stance";
import { BOW, PAIR, WeaponDef } from "../sim/weapon";
import type { Zone } from "../sim/zones";
import { CharacterView } from "./character-view";
import { Stains } from "./stains";

/** Vitesse des animations qui avancent (m/s), pour que les pieds ne glissent pas */
const PACE: Readonly<Record<string, number>> = { RunAim: 3.2, Sneak: 2.8 };
/** Durée de l'animation de rechargement (s), jouée plus vite ici */
const RELOAD = 2.45;
const RELOAD_BOW = 0.5;
/** Le corps disparaît un peu avant la réapparition (s) */
const VANISH = FIGHT.respawn - 0.25;

/** À un coin, le corps suit les yeux qui se penchent */
const LEAN = 0.85;

const UP = new Vector3(0, 1, 0);
const SIDE = new Vector3(1, 0, 0);

const TITLE: Record<Zone, string> = {
  ...{ head: "Head", torso: "Torso", arm: "Arm", leg: "Leg", foot: "Foot" },
};

/** Le nom de l'animation de réaction (design/roster/gags.py) */
export const gagClip = ({ zone, side }: Pick<Gag, "zone" | "side">): string =>
  `Hit${TITLE[zone]}${zone === "head" || zone === "torso" ? "" : side}`;

/** L'animation des jambes, et du corps entier hors rechargement */
export function legsClip(
  { mode, cover, hidden }: Pick<Stance, "mode" | "cover" | "hidden">,
  grounded: boolean,
  moving: boolean,
): string {
  // (derrière un mur, il reste debout ; derrière une caisse, il se baisse)
  if (cover !== null && cover.hide < 1.2) {
    return hidden ? "Duck" : "Crouch";
  }
  if (!grounded) {
    return "Air";
  }
  if (mode === "slide") {
    return "Slide";
  }
  if (mode === "crouch") {
    return moving ? "Sneak" : "Low";
  }
  return moving ? "RunAim" : "Aim";
}

/** Les animations où il vise : le haut du corps change selon ce qu'il tient */
const AIMING = new Set(["Aim", "RunAim", "Crouch", "Low", "Sneak", "Slide"]);

/** Fin du nom de ces animations (design/roster/gags.py) */
const GRIP = { revolver: "One", pair: "", bow: "Bow" } as const;

/** L'animation du buste */
export const armsClip = (
  legs: string,
  hidden: boolean,
  weapon: WeaponDef["id"],
): string =>
  hidden ? "Duck" : AIMING.has(legs) ? `${legs}${GRIP[weapon]}` : legs;

/** Le bras qui tire la corde */
const PULLING = ["upper_armR", "forearmR", "handR"] as const;

/** Un adversaire à l'écran : suit la simulation et choisit ses animations */
export class FighterView {
  readonly root: Object3D;
  private readonly stains: Stains;
  private readonly wound = new Vector3();
  private readonly aim = new Vector3();
  private readonly before = { x: 0, y: 0, z: 0 };
  /** Écart entre la course et le regard (rad) */
  private stride = 0;
  private kick = 0;
  private gag: Gag | null = null;
  private rolling = false;
  private dead = false;
  private left = false;
  /** Le revolver de la main gauche : seulement avec la paire */
  private readonly first: Object3D | null;
  private readonly second: Object3D | null;
  private readonly bow: Object3D | null;
  /** Sa corde : 1 au repos, 0 tendue à fond */
  private readonly string: Mesh | null;
  private drawn = 0;
  private pull = "";
  private readonly bones: Record<"spine" | "chest" | "head", Object3D>;
  private readonly arm: readonly Object3D[];
  /** La pose laissée par l'animation, avant ce qu'on y ajoute */
  private readonly rest: ReadonlyMap<Object3D, Quaternion>;
  private readonly turn = new Quaternion();

  constructor(
    readonly body: CharacterView,
    readonly fighter: Fighter,
  ) {
    this.root = body.root;
    this.stains = new Stains(body.root);
    const bone = (name: string) => {
      const found = body.root.getObjectByName(name);
      if (!found) {
        throw new Error(`${fighter.cast}.glb : il manque l'os ${name}`);
      }
      return found;
    };
    this.bones = {
      ...{ spine: bone("spine"), chest: bone("chest"), head: bone("head") },
    };
    this.arm = PULLING.map(bone);
    this.rest = new Map(
      [this.bones.spine, this.bones.chest, ...this.arm].map((part) => [
        part,
        new Quaternion(),
      ]),
    );
    // (GLTFLoader retire le point de « weapon.L »)
    const held = (hand: string, bow: boolean) =>
      body.root
        .getObjectByName(hand)
        ?.children.find(({ name }) => name.startsWith("W_bow") === bow) ?? null;
    this.first = held("weaponR", false);
    this.second = held("weaponL", false);
    this.bow = held("weaponL", true);
    let string: Mesh | null = null;
    this.bow?.traverse((object) => {
      const morphs = object instanceof Mesh && object.morphTargetInfluences;
      string = morphs ? (object as Mesh) : string;
    });
    this.string = string;
    this.keepPose();
    this.remember();
  }

  /** Avant chaque pas de simulation */
  remember(): void {
    const { x, y, z } = this.fighter.body;
    Object.assign(this.before, { x, y, z });
  }

  /** Marque l'endroit touché, donné par la simulation */
  stain({ x, y, z, nx, ny, nz }: Hit): void {
    const { body } = this.fighter;
    const { position } = this.root;
    // (l'image a un peu de retard sur la simulation)
    const { leanX, leanZ } = body.stance;
    this.wound
      .set(x - body.x - leanX * LEAN, y - body.y, z - body.z - leanZ * LEAN)
      .add(position);
    this.stains.add(this.wound, this.aim.set(-nx, -ny, -nz));
  }

  clean(): void {
    this.stains.clear();
  }

  fire(): void {
    this.kick = this.fighter.weapon.def === BOW ? 0.5 : 1;
    this.left = this.pair && !this.left;
  }

  private get pair(): boolean {
    return this.fighter.weapon.def === PAIR;
  }

  /** `alpha` : fraction du pas en cours ; `winner` : la partie est finie */
  update(dt: number, alpha: number, winner: boolean | null): void {
    const { fighter, root, before, body, bones } = this;
    const { x, y, z, yaw, pitch, stance } = fighter.body;
    const jump = Math.hypot(x - before.x, z - before.z) > 1.5;
    const k = jump ? 1 : alpha;
    root.position.set(
      before.x + (x - before.x) * k + stance.leanX * LEAN,
      before.y + (y - before.y) * k,
      before.z + (z - before.z) * k + stance.leanZ * LEAN,
    );
    // (le mélangeur n'écrit que ce qui change : on lui rend sa pose)
    this.rest.forEach((pose, bone) => bone.quaternion.copy(pose));
    const upright = this.choose(dt, winner);
    body.update(dt);
    this.keepPose();

    root.rotation.y = yaw + Math.PI + this.stride;
    this.kick *= Math.exp(-14 * dt);
    if (upright) {
      const half = this.turn.setFromAxisAngle(UP, -this.stride / 2);
      bones.spine.quaternion.premultiply(half);
      bones.chest.quaternion.premultiply(half);
      const lean = -pitch * 0.85 - this.kick * 0.16;
      bones.chest.quaternion.premultiply(
        this.turn.setFromAxisAngle(SIDE, lean),
      );
    }
    this.arms(dt, upright);
    // Clignote pendant sa protection
    const blink = fighter.safe > 0 && Math.floor(fighter.safe * 14) % 2 === 0;
    root.visible = !blink && (fighter.alive || fighter.since < VANISH);
  }

  /** Ce qu'il a en main, et le bras qui tend l'arc */
  private arms(dt: number, upright: boolean): void {
    const { first, second, bow, string, body } = this;
    const { def, drawn } = this.fighter.weapon;
    const archer = def === BOW;
    if (first) {
      first.visible = !archer;
    }
    if (second) {
      second.visible = this.pair;
    }
    if (bow) {
      bow.visible = archer;
    }
    this.drawn += (drawn - this.drawn) * (1 - Math.exp(-25 * dt));
    if (string?.morphTargetInfluences) {
      string.morphTargetInfluences[0] = 1 - this.drawn;
    }
    if (archer && upright && this.drawn > 0.01) {
      const pose = body.pose(`${this.pull}Pull`);
      this.arm.forEach((bone) => {
        const goal = pose.get(bone.name);
        if (goal) {
          bone.quaternion.slerp(goal, this.drawn);
        }
      });
    }
  }

  headAt(out: Vector3): Vector3 {
    return this.bones.head.getWorldPosition(out);
  }

  /** Bout du revolver qui vient de tirer */
  muzzleAt(out: Vector3): Vector3 {
    const { yaw, pitch, stance } = this.fighter.body;
    const side = !this.pair ? 0 : this.left ? -0.12 : 0.12;
    const ahead = 0.95;
    const { x, y, z } = this.root.position;
    return out.set(
      x + Math.cos(yaw) * side - Math.sin(yaw) * ahead,
      y + 1.38 - stance.drop * 0.85 + Math.sin(pitch) * 0.7,
      z - Math.sin(yaw) * side - Math.cos(yaw) * ahead,
    );
  }

  dispose(): void {
    this.body.dispose();
  }

  /** Vrai si le buste suit le regard */
  private choose(dt: number, winner: boolean | null): boolean {
    const { fighter, body } = this;
    const { alive, gag, weapon } = fighter;
    if (!alive) {
      if (!this.dead) {
        this.dead = true;
        body.act(`Die${TITLE[fighter.fatal]}`);
      }
      this.gag = null;
      this.stride = 0;
      return false;
    }
    this.dead = false;
    if (gag) {
      this.rolling = false;
      if (gag !== this.gag) {
        this.gag = gag;
        body.act(gagClip(gag));
      }
      this.stride *= Math.exp(-20 * dt);
      return false;
    }
    this.gag = null;
    if (winner !== null) {
      this.stride = 0;
      body.play(winner ? "Dance" : "Idle");
      return false;
    }
    const { vx, vz, yaw, grounded, stance } = fighter.body;
    if (stance.mode === "roll") {
      if (!this.rolling) {
        this.rolling = true;
        body.act(stance.side > 0 ? "RollR" : "RollL");
      }
      this.stride *= Math.exp(-20 * dt);
      return false;
    }
    this.rolling = false;
    const speed = Math.hypot(vx, vz);
    const moving = speed > 0.4;
    const legs = legsClip(stance, grounded, moving);
    this.pull = AIMING.has(legs) ? legs : "Aim";
    const stride = PACE[legs];
    let goal = 0;
    let pace = 1;
    if (moving) {
      goal = wrap(Math.atan2(-vx, -vz) - yaw);
      pace = stride ? speed / stride : 1;
      // Vers l'arrière : la course se joue à l'envers
      if (Math.abs(goal) > 1.75) {
        goal = wrap(goal + Math.PI);
        pace = stride ? -pace : 1;
      }
    }
    this.stride += (goal - this.stride) * (1 - Math.exp(-12 * dt));
    const { hidden } = stance;
    if (weapon.reloading > 0) {
      const archer = weapon.def === BOW;
      const fast = (archer ? RELOAD_BOW : RELOAD) / weapon.def.reload;
      body.gesture(archer ? "ReloadBow" : "Reload", legs, fast, pace);
    } else {
      const arms = armsClip(legs, hidden, weapon.def.id);
      body.play(legs, arms, pace, arms === "Duck" ? 1 : pace);
    }
    return !hidden;
  }

  private keepPose(): void {
    this.rest.forEach((pose, bone) => pose.copy(bone.quaternion));
  }
}

const wrap = (angle: number) =>
  angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));
