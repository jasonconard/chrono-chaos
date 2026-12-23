import { Group, Vector3 } from "three/webgpu";
import {
  BOW,
  PAIR,
  REVOLVER,
  SLING,
  Weapon,
  WeaponDef,
  handOf,
} from "../sim/weapon";
import type { Arsenal } from "./arsenal";
import { BowView } from "./bow-view";
import { GunView } from "./gun-view";
import type { Carrier } from "./weapon-motion";
import { WeaponClip, WeaponView } from "./weapon-view";

/** Temps pour sortir les deux armes de l'écran, et pour les y ramener (s) */
const DIP = 0.35;

/** 0 : armes levées ; 1 : hors de l'écran, le temps de recharger la paire */
export function dipOf({ def, reloading }: Weapon): number {
  if (def !== PAIR || reloading <= 0) {
    return 0;
  }
  const k = Math.min(1, reloading / DIP, (def.reload - reloading) / DIP);
  return k * k * (3 - 2 * k);
}

/** Celles qui ont leur propre modèle, mains comprises ; les autres sont des `GunView` */
const SPECIAL: readonly WeaponDef[] = [REVOLVER, PAIR, BOW, SLING];

/** Ce que le joueur tient */
export class HandsView {
  readonly root = new Group();
  private last: WeaponView;
  private held: Weapon["def"] | null = null;

  private constructor(
    private readonly right: WeaponView,
    private readonly left: WeaponView,
    private readonly bow: BowView,
    private readonly sling: BowView,
    private readonly gun: GunView,
  ) {
    this.last = right;
    this.root.add(right.root, left.root, bow.root, sling.root, gun.root);
  }

  static async load(folder: string, arsenal: Arsenal): Promise<HandsView> {
    const [[right, left], bow, sling, gun] = await Promise.all([
      WeaponView.loadPair(`${folder}/revolver.glb`),
      BowView.load(`${folder}/bow.glb`, "bow"),
      BowView.load(`${folder}/sling.glb`, "sling"),
      GunView.load(`${folder}/hands.glb`, arsenal),
    ]);
    return new HandsView(right, left, bow, sling, gun);
  }

  /** La paire se recharge hors de l'écran : seul le revolver simple le montre */
  play(name: WeaponClip, weapon: Weapon): void {
    const drawn = this.drawnBy(weapon.def);
    if (!SPECIAL.includes(weapon.def)) {
      if (name === "Draw") {
        this.gun.raise();
      }
    } else if (drawn) {
      drawn.play(name);
    } else if (name !== "Reload" || weapon.def !== PAIR) {
      this.right.play(name);
      if (name === "Draw") {
        this.left.play(name);
      }
    }
  }

  /** L'arme ramassée arrive : le deuxième revolver dans la main gauche, ou l'arc */
  pick(weapon: Weapon): void {
    if (weapon.def === PAIR && this.held === REVOLVER) {
      this.left.play("Draw");
    } else {
      this.play("Draw", weapon);
    }
  }

  /** `flash` : du feu au bout du canon */
  fire(weapon: Weapon, flash = true): void {
    if (!SPECIAL.includes(weapon.def)) {
      this.gun.fire(flash);
      if (flash) {
        this.right.blaze();
      }
      return;
    }
    const drawn = this.drawnBy(weapon.def);
    if (drawn) {
      drawn.fire();
      return;
    }
    this.last = handOf(weapon) === "R" ? this.right : this.left;
    this.last.fire();
  }

  /** `keep` : part de l'image gardée par le zoom ; l'arme, elle, ne grossit pas */
  update(dt: number, by: Carrier, weapon: Weapon, keep: number): void {
    const dip = dipOf(weapon);
    const drawn = this.drawnBy(weapon.def);
    this.held = weapon.def;
    this.root.scale.z = 1 / keep;
    this.left.root.visible = weapon.def === PAIR;
    const other = !SPECIAL.includes(weapon.def);
    this.gun.root.visible = other;
    if (other) {
      this.gun.update(dt, by, weapon);
    }
    this.right.show(!drawn && !other);
    this.bow.show(drawn === this.bow);
    this.sling.show(drawn === this.sling);
    drawn?.update(dt, by, weapon);
    this.right.update(dt, by, dip);
    this.left.update(dt, by, dip);
  }

  /** Bout du canon qui vient de tirer, dans le monde */
  muzzleAt(out: Vector3): Vector3 {
    return (this.other ? this.gun : this.last).muzzleAt(out);
  }

  /** D'où part la flèche ou le caillou, dans le monde */
  tipAt(out: Vector3): Vector3 {
    if (this.other) {
      return this.gun.muzzleAt(out);
    }
    return (this.drawnBy(this.held) ?? this.bow).tipAt(out);
  }

  private get other(): boolean {
    return this.held !== null && !SPECIAL.includes(this.held);
  }

  dispose(): void {
    this.gun.dispose();
    this.bow.dispose();
    this.sling.dispose();
    this.right.dispose();
    this.left.dispose();
  }

  /** L'arme à tendre qui correspond, s'il en tient une */
  private drawnBy(def: WeaponDef | null): BowView | null {
    return def === BOW ? this.bow : def === SLING ? this.sling : null;
  }
}
