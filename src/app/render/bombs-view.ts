import { Group, Mesh, Vector3 } from "three/webgpu";
import type { Arrow } from "../sim/arrows";
import { STEP } from "../sim/fixed-loop";
import type { WeaponDef } from "../sim/weapon";
import type { Arsenal } from "./arsenal";

/** Un peu plus grosses que nature, pour les voir venir */
const SIZE = 1.4;
/** Temps pour passer de la main à la vraie trajectoire, qui part de l'œil (s) */
const JOIN = 0.2;

interface Bomb {
  def: WeaponDef | null;
  mesh: Mesh | null;
  readonly from: Vector3;
}

/** Potions et dynamite en vol. Leur modèle n'est créé qu'au premier lancer. */
export class BombsView {
  readonly root = new Group();
  private readonly bombs: readonly Bomb[];

  constructor(
    private readonly arrows: readonly Arrow[],
    private readonly arsenal: Arsenal,
  ) {
    this.bombs = arrows.map(() => ({
      ...{ def: null, mesh: null, from: new Vector3() },
    }));
  }

  /** Elle part : `from`, la main qui la lance */
  launch(arrow: Arrow, from: Vector3): void {
    const bomb = this.bombs[this.arrows.indexOf(arrow)];
    if (!bomb) {
      return;
    }
    if (bomb.def !== arrow.def) {
      bomb.mesh?.removeFromParent();
      bomb.def = arrow.def;
      bomb.mesh = this.arsenal.make(arrow.def.id);
      bomb.mesh.castShadow = true;
      bomb.mesh.scale.setScalar(SIZE);
      this.root.add(bomb.mesh);
    }
    bomb.from.set(from.x - arrow.x, from.y - arrow.y, from.z - arrow.z);
  }

  /** `alpha` : fraction du pas en cours */
  update(alpha: number): void {
    const late = STEP * (1 - alpha);
    this.bombs.forEach(({ def, mesh, from }, i) => {
      if (!mesh) {
        return;
      }
      const { live, x, y, z, vx, vy, vz, age, def: now } = this.arrows[i]!;
      mesh.visible = live && now === def;
      if (!mesh.visible) {
        return;
      }
      const flown = Math.max(0, age - late);
      mesh.position
        .set(x - vx * late, y - vy * late, z - vz * late)
        .addScaledVector(from, Math.max(0, 1 - flown / JOIN));
      mesh.rotation.set(-flown * 11, Math.atan2(-vx, -vz), 0, "YXZ");
    });
  }
}
