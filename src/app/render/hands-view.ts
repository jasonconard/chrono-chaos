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
import { HandCharm, type Charmed } from "./hand-charm";
import { HandKit } from "./hand-kit";
import type { HandStyle } from "./hand-styles";
import type { Carrier } from "./weapon-motion";
import { HOLD, SHRINK, WeaponClip, WeaponView } from "./weapon-view";

/** Temps pour sortir les deux armes de l'écran, et pour les y ramener (s) */
const DIP = 0.35;

/** 0 : armes levées ; 1 : hors de l'écran, le temps de recharger la paire */
export function dipOf({ def, reloading }: Weapon): number {
  if (def.hold !== "pair" || reloading <= 0) {
    return 0;
  }
  const k = Math.min(1, reloading / DIP, (def.reload - reloading) / DIP);
  return k * k * (3 - 2 * k);
}

/** Celles qui ont leur propre modèle animé ; les autres sont des `GunView` */
const SPECIAL: readonly WeaponDef[] = [REVOLVER, PAIR, BOW, SLING];

/** Zoom à partir duquel on ne voit plus que par la lunette */
const SIGHTED = 0.72;

/** Ce que le joueur tient */
export class HandsView {
  readonly root = new Group();
  /** Ce que porte chaque main. Devant l'œil, tout est à sa place d'origine. */
  readonly grips = { right: new Group(), left: new Group() };
  loose = false;
  private stowed = false;
  /** Laquelle d'une paire tire ; nulle : chacune son tour */
  turn: "R" | "L" | null = null;
  private last: WeaponView;
  /** Celui des deux pistolets qui vient de tirer */
  private shot: GunView;
  /** Tout ce qui se voit ; `root` et sa lumière, eux, restent toujours affichés */
  private readonly arms = new Group();
  private readonly mirror = new Group();
  private held: Weapon["def"] | null = null;

  private constructor(
    private readonly right: WeaponView,
    private readonly left: WeaponView,
    private readonly bow: BowView,
    private readonly sling: BowView,
    private readonly gun: GunView,
    /** Le deuxième pistolet d'une paire, en miroir */
    private readonly twin: GunView,
    private readonly bonus: HandCharm,
  ) {
    this.last = right;
    this.shot = gun;
    this.mirror.scale.x = -1;
    this.mirror.add(twin.root);
    this.grips.right.add(right.root, gun.root);
    this.grips.left.add(left.root, this.mirror, bow.root, sling.root);
    this.arms.add(this.grips.right, this.grips.left);
    this.loosen(false);
    this.root.add(this.arms, right.light);
  }

  static async load(
    folder: string,
    arsenal: Arsenal,
    style: HandStyle,
  ): Promise<HandsView> {
    const kit = await HandKit.load(`${folder}/mains.glb`, style);
    const [[right, left], bow, sling] = await Promise.all([
      WeaponView.loadPair(`${folder}/revolver.glb`, kit),
      BowView.load(`${folder}/bow.glb`, "bow", kit),
      BowView.load(`${folder}/sling.glb`, "sling", kit),
    ]);
    const bonus = new HandCharm();
    const gun = new GunView(arsenal, kit, bonus);
    const twin = new GunView(arsenal, kit, bonus, "L");
    for (const { root } of [right, left, bow, sling]) {
      bonus.wear(root);
    }
    return new HandsView(right, left, bow, sling, gun, twin, bonus);
  }

  /** Dans de vraies mains (casque), ou devant l'œil */
  loosen(on: boolean): void {
    const { right, left, bow, sling, gun, twin, grips } = this;
    this.loose = on;
    this.turn = null;
    this.stowed = false;
    for (const view of [right, left, bow, sling, gun, twin]) {
      view.loosen(on);
    }
    for (const grip of [grips.right, grips.left]) {
      grip.position.set(0, 0, 0);
      grip.quaternion.identity();
    }
    right.light.position
      .set(HOLD.x, HOLD.y + 0.3, HOLD.z - 1.2)
      .multiplyScalar(SHRINK);
  }

  /** Au casque : la deuxième main est sur l'arme, ou sur la corde */
  clasp(on: boolean): void {
    this.gun.clasp(on);
    this.bow.clasp(on);
    this.sling.clasp(on);
  }

  /** Au casque, un menu ouvert : les mains pointent, sans arme */
  stow(on: boolean): void {
    this.stowed = on;
  }

  /** La paire se recharge hors de l'écran : seul le revolver simple le montre */
  play(name: WeaponClip, weapon: Weapon): void {
    const drawn = this.drawnBy(weapon.def);
    if (!SPECIAL.includes(weapon.def)) {
      if (name === "Draw") {
        this.gun.raise();
        this.twin.raise();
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
    this.shoot(weapon, flash);
    if (this.loose && flash) {
      // (l'éclair éclaire là où est vraiment l'arme)
      const { position } = this.right.light;
      this.root.worldToLocal(this.muzzleAt(position));
    }
  }

  private shoot(weapon: Weapon, flash: boolean): void {
    const hand = this.turn ?? handOf(weapon);
    if (!SPECIAL.includes(weapon.def)) {
      this.shot = hand === "R" ? this.gun : this.twin;
      this.shot.fire(flash);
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
    this.last = hand === "R" ? this.right : this.left;
    this.last.fire();
  }

  /** Mort, contaminé, devant un écran : plus de mains, mais toujours autant de lumières */
  show(on: boolean): void {
    this.arms.visible = on && !this.stowed;
    if (!this.arms.visible) {
      this.right.light.intensity = 0;
    }
  }

  /** `keep` : part de l'image gardée par le zoom ; l'arme, elle, ne grossit pas */
  update(dt: number, by: Carrier, weapon: Weapon, keep: number): void {
    const dip = this.loose ? 0 : dipOf(weapon);
    const drawn = this.drawnBy(weapon.def);
    this.held = weapon.def;
    this.root.scale.z = 1 / keep;
    this.left.root.visible = weapon.def === PAIR;
    const other = !SPECIAL.includes(weapon.def);
    const both = other && weapon.def.hold === "pair";
    // (l'œil dans la lunette, l'arme sort du champ)
    const sighted = weapon.def.scope && keep < SIGHTED;
    this.gun.root.visible = other && !sighted;
    this.mirror.visible = this.twin.root.visible = both;
    if (other) {
      this.gun.update(dt, by, weapon, dip);
    }
    if (both) {
      this.twin.update(dt, by, weapon, dip);
    }
    this.right.show(!drawn && !other);
    this.bow.show(drawn === this.bow);
    this.sling.show(drawn === this.sling);
    drawn?.update(dt, by, weapon);
    this.right.update(dt, by, dip);
    this.left.update(dt, by, dip);
  }

  /** Son bonus se voit sur ses mains et sur son arme */
  charm(dt: number, me: Charmed): void {
    this.bonus.update(dt, me);
  }

  /** Bout du canon qui vient de tirer, dans le monde */
  muzzleAt(out: Vector3): Vector3 {
    return (this.other ? this.shot : this.last).muzzleAt(out);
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
    this.twin.dispose();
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
