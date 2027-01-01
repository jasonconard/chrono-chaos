import { BoxGeometry, Mesh, MeshBasicMaterial, Object3D } from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { WeaponId } from "../sim/weapon";
import { canModel } from "./can-model";
import { disposeTree } from "./dispose";
import { Hook, Racks } from "./racks";

/** Un point de l'arme : devant la poignée, puis au-dessus (m) */
type Spot = readonly [ahead: number, up: number];

interface Shape {
  readonly muzzle: Spot;
  /** Où se pose la main gauche */
  readonly fore?: Spot;
}

/** Mesures reprises de design/roster/weapons.py, arms2.py, arms3.py, arms4.py et arms5.py */
export const SHAPES: Readonly<Record<WeaponId, Shape>> = {
  revolver: { muzzle: [0.337, 0.103] },
  pair: { muzzle: [0.337, 0.103] },
  bow: { muzzle: [0.42, 0.055] },
  sling: { muzzle: [0.05, 0.16] },
  silenced: { muzzle: [0.4, 0.075] },
  broom: { muzzle: [0.33, 0.085] },
  raygun: { muzzle: [0.36, 0.085] },
  flintlock: { muzzle: [0.375, 0.092] },
  musket: { muzzle: [0.86, 0.075], fore: [0.3, 0.052] },
  steam: { muzzle: [0.66, 0.085], fore: [0.29, 0.04] },
  tommy: { muzzle: [0.6, 0.085], fore: [0.285, -0.005] },
  kalash: { muzzle: [0.64, 0.085], fore: [0.29, 0.045] },
  laser: { muzzle: [0.52, 0.075], fore: [0.26, 0.03] },
  acid: { muzzle: [0.55, 0.075], fore: [0.27, 0.01] },
  minigun: { muzzle: [0.8, 0.02], fore: [0.24, 0.165] },
  crossbow: { muzzle: [0.52, 0.095], fore: [0.27, 0.035] },
  blowgun: { muzzle: [0.95, 0.075], fore: [0.3, 0.045] },
  blunder: { muzzle: [0.6, 0.085], fore: [0.26, 0.045] },
  umbrella: { muzzle: [0.82, 0.075], fore: [0.3, 0.04] },
  sten: { muzzle: [0.56, 0.085], fore: [0.27, 0.045] },
  sawed: { muzzle: [0.6, 0.09], fore: [0.3, 0.03] },
  wand: { muzzle: [0.375, 0.375] },
  potion: { muzzle: [0, -0.15] },
  dynamite: { muzzle: [0, 0.1] },
  shinai: { muzzle: [0, 0.95] },
  khopesh: { muzzle: [0.1, 0.55] },
  trident: { muzzle: [0, 1] },
  axe: { muzzle: [0.1, 0.55] },
  katana: { muzzle: [-0.05, 0.85] },
  bat: { muzzle: [0, 0.72] },
  guitar: { muzzle: [0, 0.75] },
  pan: { muzzle: [0, 0.42] },
  hammer: { muzzle: [0.1, 0.62] },
  launcher: { muzzle: [0.56, 0.095], fore: [0.3, 0.045] },
  rocket: { muzzle: [0.62, 0.14], fore: [0.29, 0.045] },
  pump: { muzzle: [0.86, 0.092], fore: [0.31, 0.046] },
  sniper: { muzzle: [0.98, 0.088], fore: [0.3, 0.045] },
  nine: { muzzle: [0.187, 0.083] },
  ninepair: { muzzle: [0.187, 0.083] },
  uzi: { muzzle: [0.33, 0.085] },
  colt: { muzzle: [0.245, 0.085] },
  mine: { muzzle: [0.06, 0.125] },
  molotov: { muzzle: [0, 0.1] },
  knuckles: { muzzle: [0.09, 0] },
  extinguisher: { muzzle: [-0.05, 0.42] },
  beam: { muzzle: [0.92, 0.09], fore: [0.3, 0.045] },
  ricochet: { muzzle: [0.27, 0.085] },
  mic: { muzzle: [0, 0.2] },
  plush: { muzzle: [0.6, 0.1], fore: [0.3, 0.02] },
  can: { muzzle: [0, 0.06] },
  fists: { muzzle: [0.09, 0] },
};

/** Celles dont le modèle porte un autre nom */
const MODELS: Partial<Record<WeaponId, string>> = {
  ...{ pair: "revolver", sling: "slingshot", ninepair: "nine" },
};

/** Le nom du maillage dans arsenal.glb */
export const modelOf = (id: WeaponId): string => `W_${MODELS[id] ?? id}`;

/** Des poings nus : rien à voir de plus que la main (un grain, caché dedans) */
function noModel(): Mesh {
  const grain = new Mesh(
    new BoxGeometry(0.002, 0.002, 0.002),
    new MeshBasicMaterial({ color: "#5a3a2c" }),
  );
  grain.name = "W_fists";
  return grain;
}

/** Toutes les armes, chargées une fois : chaque copie partage forme et texture */
export class Arsenal {
  /** Les armes tenues et posées, dessinées ensemble : à ajouter à la scène */
  readonly racks = new Racks((name) => {
    const model = this.part(name);
    model.castShadow = true;
    return model;
  });

  private constructor(private readonly scene: Object3D) {}

  static async load(url: string): Promise<Arsenal> {
    const { scene } = await new GLTFLoader().loadAsync(url);
    scene.add(canModel(), noModel());
    return new Arsenal(scene);
  }

  make(id: WeaponId): Mesh {
    return this.part(modelOf(id));
  }

  /** Une place où montrer cette arme, sans dessin de plus (voir racks.ts) */
  hang(id: WeaponId): Hook {
    return this.racks.make(modelOf(id));
  }

  /** Une arme ou un projectile, par le nom de son maillage */
  part(name: string): Mesh {
    const model = this.scene.getObjectByName(name);
    if (!(model instanceof Mesh)) {
      throw new Error(`arsenal.glb : il manque ${name}`);
    }
    return model.clone() as Mesh;
  }

  dispose(): void {
    disposeTree(this.scene);
  }
}
