import { Group, Vector3 } from "three/webgpu";
import { PAIR, Weapon, handOf } from "../sim/weapon";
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

/** Ce que le joueur tient : un revolver, ou un dans chaque main */
export class HandsView {
  readonly root = new Group();
  private last: WeaponView;

  private constructor(
    private readonly right: WeaponView,
    private readonly left: WeaponView,
  ) {
    this.last = right;
    this.root.add(right.root, left.root);
  }

  static async load(url: string): Promise<HandsView> {
    const [right, left] = await WeaponView.loadPair(url);
    return new HandsView(right, left);
  }

  /** La paire se recharge hors de l'écran : seul le revolver simple le montre */
  play(name: WeaponClip, weapon: Weapon): void {
    if (name !== "Reload" || weapon.def !== PAIR) {
      this.right.play(name);
    }
  }

  /** Le deuxième revolver arrive dans la main gauche */
  pick(): void {
    this.left.play("Draw");
  }

  fire(weapon: Weapon): void {
    this.last = handOf(weapon) === "R" ? this.right : this.left;
    this.last.fire();
  }

  update(dt: number, by: Carrier, weapon: Weapon): void {
    const dip = dipOf(weapon);
    this.left.root.visible = weapon.def === PAIR;
    this.right.update(dt, by, dip);
    this.left.update(dt, by, dip);
  }

  /** Bout du canon qui vient de tirer, dans le monde */
  muzzleAt(out: Vector3): Vector3 {
    return this.last.muzzleAt(out);
  }

  dispose(): void {
    this.right.dispose();
    this.left.dispose();
  }
}
