import { Group, Mesh, Vector3 } from "three/webgpu";
import type { Arrow } from "../sim/arrows";
import { PRIZES } from "./prizes-view";
import { STEP } from "../sim/fixed-loop";
import type { WeaponDef, WeaponId } from "../sim/weapon";
import type { Arsenal } from "./arsenal";

/** Un peu plus grosses que nature, pour les voir venir */
const SIZE = 1.4;
/** Temps pour passer de la main à la vraie trajectoire, qui part de l'œil (s) */
const JOIN = 0.2;

/** Ce qui sort du canon ne ressemble pas à l'arme */
const SHELLS: Partial<Record<WeaponId, string>> = {
  ...{ launcher: "P_grenade", rocket: "P_rocket" },
};

/**
 * Le nom de ce qui vole ; nul : l'arme elle-même. `id` : le numéro du tir, qui choisit la
 * peluche
 */
const shellOf = (def: WeaponDef, id: number): string | null =>
  def.id === "plush" ? PRIZES[id % PRIZES.length]! : (SHELLS[def.id] ?? null);

/** Ce qui vole quand cette arme part */
export const projectile = (def: WeaponDef, arsenal: Arsenal, id = 0): Mesh => {
  const shell = shellOf(def, id);
  return shell ? arsenal.part(shell) : arsenal.make(def.id);
};

interface Bomb {
  def: WeaponDef | null;
  shell: string | null;
  mesh: Mesh | null;
  readonly from: Vector3;
}

/** Potions, dynamite, grenades et roquettes en vol. Leur modèle n'est créé qu'au premier lancer. */
export class BombsView {
  readonly root = new Group();
  private readonly bombs: readonly Bomb[];

  constructor(
    private readonly arrows: readonly Arrow[],
    private readonly arsenal: Arsenal,
    /** La traînée de fumée d'une roquette */
    private readonly trail: (at: Vector3) => void,
  ) {
    this.bombs = arrows.map(() => ({
      ...{ def: null, shell: null, mesh: null, from: new Vector3() },
    }));
  }

  /** Elle part : `from`, la main qui la lance */
  launch(arrow: Arrow, from: Vector3): void {
    const bomb = this.bombs[this.arrows.indexOf(arrow)];
    if (!bomb) {
      return;
    }
    const shell = shellOf(arrow.def, arrow.id);
    if (bomb.def !== arrow.def || bomb.shell !== shell) {
      bomb.mesh?.removeFromParent();
      bomb.def = arrow.def;
      bomb.shell = shell;
      bomb.mesh = projectile(arrow.def, this.arsenal, arrow.id);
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
      const {
        live,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        age,
        def: now,
        still,
      } = this.arrows[i]!;
      mesh.visible = live && now === def;
      if (!mesh.visible) {
        return;
      }
      const flown = Math.max(0, age - late);
      mesh.position
        .set(x - vx * late, y - vy * late, z - vz * late)
        .addScaledVector(from, Math.max(0, 1 - flown / JOIN));
      if (def?.flight?.fall === 0) {
        // (le nez du modèle regarde vers +z)
        const up = Math.atan2(vy, Math.hypot(vx, vz));
        mesh.rotation.set(-up, Math.atan2(vx, vz), flown * 9, "YXZ");
        this.trail(mesh.position);
      } else if (!still) {
        mesh.rotation.set(-flown * 11, Math.atan2(-vx, -vz), 0, "YXZ");
      }
    });
  }
}
