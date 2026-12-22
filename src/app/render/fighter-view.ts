import { Object3D, Quaternion, Vector3 } from "three/webgpu";
import { FIGHT, Fighter, Gag } from "../sim/fighter";
import type { Hit } from "../sim/ray";
import type { Zone } from "../sim/zones";
import { CharacterView } from "./character-view";
import { Stains } from "./stains";

/** Vitesse de l'animation de course (m/s) */
const RUN = 3.2;
/** Durée de l'animation de rechargement (s), jouée plus vite ici */
const RELOAD = 2.45;
/** Le corps disparaît un peu avant la réapparition (s) */
const VANISH = FIGHT.respawn - 0.25;

const UP = new Vector3(0, 1, 0);
const SIDE = new Vector3(1, 0, 0);

const TITLE: Record<Zone, string> = {
  ...{ head: "Head", torso: "Torso", arm: "Arm", leg: "Leg", foot: "Foot" },
};

/** Le nom de l'animation de réaction (design/roster/gags.py) */
export const gagClip = ({ zone, side }: Pick<Gag, "zone" | "side">): string =>
  `Hit${TITLE[zone]}${zone === "head" || zone === "torso" ? "" : side}`;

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
  private dead = false;
  private left = false;
  private readonly bones: Record<"spine" | "chest" | "head", Object3D>;
  private readonly rest = {
    spine: new Quaternion(),
    chest: new Quaternion(),
  };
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
    this.wound.set(x - body.x, y - body.y, z - body.z).add(position);
    this.stains.add(this.wound, this.aim.set(-nx, -ny, -nz));
  }

  clean(): void {
    this.stains.clear();
  }

  fire(): void {
    this.kick = 1;
    this.left = !this.left;
  }

  /** `alpha` : fraction du pas en cours ; `winner` : la partie est finie */
  update(dt: number, alpha: number, winner: boolean | null): void {
    const { fighter, root, before, body, bones, rest } = this;
    const { x, y, z, yaw, pitch } = fighter.body;
    const jump = Math.hypot(x - before.x, z - before.z) > 1.5;
    const k = jump ? 1 : alpha;
    root.position.set(
      before.x + (x - before.x) * k,
      before.y + (y - before.y) * k,
      before.z + (z - before.z) * k,
    );
    // (le mélangeur n'écrit que ce qui change : on lui rend sa pose)
    bones.spine.quaternion.copy(rest.spine);
    bones.chest.quaternion.copy(rest.chest);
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
    // Clignote pendant sa protection
    const blink = fighter.safe > 0 && Math.floor(fighter.safe * 14) % 2 === 0;
    root.visible = !blink && (fighter.alive || fighter.since < VANISH);
  }

  headAt(out: Vector3): Vector3 {
    return this.bones.head.getWorldPosition(out);
  }

  /** Bout du revolver qui vient de tirer */
  muzzleAt(out: Vector3): Vector3 {
    const { yaw, pitch } = this.fighter.body;
    const side = this.left ? -0.12 : 0.12;
    const ahead = 0.95;
    const { x, y, z } = this.root.position;
    return out.set(
      x + Math.cos(yaw) * side - Math.sin(yaw) * ahead,
      y + 1.38 + Math.sin(pitch) * 0.7,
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
    const { vx, vz, yaw, grounded } = fighter.body;
    const speed = Math.hypot(vx, vz);
    let goal = 0;
    let pace = 1;
    if (speed > 0.4) {
      goal = wrap(Math.atan2(-vx, -vz) - yaw);
      pace = speed / RUN;
      // Vers l'arrière : la course se joue à l'envers
      if (Math.abs(goal) > 1.75) {
        goal = wrap(goal + Math.PI);
        pace = -pace;
      }
    }
    this.stride += (goal - this.stride) * (1 - Math.exp(-12 * dt));
    const legs = !grounded ? "Air" : speed > 0.4 ? "RunAim" : "Aim";
    if (weapon.reloading > 0) {
      const fast = RELOAD / weapon.def.reload;
      body.gesture("Reload", legs, fast, legs === "RunAim" ? pace : 1);
    } else {
      body.play(legs, legs, legs === "RunAim" ? pace : 1);
    }
    return true;
  }

  private keepPose(): void {
    this.rest.spine.copy(this.bones.spine.quaternion);
    this.rest.chest.copy(this.bones.chest.quaternion);
  }
}

const wrap = (angle: number) =>
  angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));
