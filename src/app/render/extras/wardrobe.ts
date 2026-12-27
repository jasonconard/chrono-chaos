import {
  type BufferGeometry,
  type Material,
  Mesh,
  NearestFilter,
  type Object3D,
  type Texture,
  type Vector3,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { BeastId } from "../../craft/extras";
import type { Extra } from "../../craft/extras-at";
import type { CastId } from "../../sim/cast";
import { disposeTree } from "../dispose";
import { LiveFace, type Showing } from "../look/live-face";
import { wake } from "../look/troupe-face";
import { mannerOf } from "./manners";
import { darker, share } from "./presence";
import { type Repertoire, rehearse } from "./rehearse";

/** Un personnage prêt à servir, autant de fois qu'il faut */
export interface Role {
  /** Jamais montré lui-même : chacun en porte un double */
  readonly model: Object3D;
  readonly repertoire: Repertoire;
  readonly matter: Material;
  /** Son visage bouge ; sinon il est masqué, ou n'en a pas */
  readonly alive: boolean;
  /** Le même, à l'ombre de l'étage qu'on regarde (scale-model.ts) */
  readonly dim: Material;
}

/** Un morceau de bête, qui tourne autour de `pivot` */
export interface Limb {
  /** « tete », « aile-g »…, et avec le nom de sa bête : « poule_tete » */
  readonly name: string;
  readonly key: string;
  readonly geometry: BufferGeometry;
  readonly pivot: Vector3;
}
export interface Menagerie {
  readonly limbs: Readonly<Record<BeastId, readonly Limb[]>>;
  readonly map: Texture;
}

/** Combien de personnages garder au plus, quand l'éditeur en essaie beaucoup */
const KEPT = 10;
/** Ce qu'il reste d'une couleur sous l'étage qu'on regarde */
const DEEP = 0.5;

const open = async (url: string): Promise<Object3D> =>
  (await new GLTFLoader().loadAsync(url)).scene;

type Stir = (model: Object3D, id: CastId) => Promise<Showing | null>;
const still: Stir = () => Promise.resolve(null);

/** Les modèles des figurants : chacun n'est chargé que si une carte en a besoin, et une fois */
export class Wardrobe {
  private readonly roles = new Map<CastId, Role>();
  private beasts: Menagerie | null = null;
  private readonly coming = new Map<string, Promise<void>>();
  private gone = false;

  /** `load` et `stir`, qui réveille un visage : pour les essais */
  constructor(
    private readonly load = open,
    private readonly stir: Stir = load === open ? wake : still,
  ) {}

  /** Tout ce qu'il faut pour ceux-là ; celui dont le fichier manque ne se montrera pas */
  async bring(all: readonly Extra[]): Promise<void> {
    const wanted = new Set(
      all.flatMap((one) =>
        this.has(one)
          ? []
          : one.kind === "person"
            ? `cast/${one.id}`
            : "kit/vie",
      ),
    );
    await Promise.all([...wanted].map((name) => this.fetch(name)));
  }

  /** Le modèle de celui-ci est-il là ? */
  has(one: Extra): boolean {
    return one.kind === "person" ? this.roles.has(one.id) : !!this.beasts;
  }

  role(id: CastId): Role | null {
    return this.roles.get(id) ?? null;
  }

  get menagerie(): Menagerie | null {
    return this.beasts;
  }

  /** Oublie les personnages qui ne servent plus, s'il y en a trop */
  tidy(worn: ReadonlySet<CastId>): void {
    for (const [id, role] of this.roles) {
      if (this.roles.size <= KEPT) {
        return;
      }
      if (!worn.has(id)) {
        this.roles.delete(id);
        drop(role);
      }
    }
  }

  dispose(): void {
    this.gone = true;
    this.roles.forEach(drop);
    this.roles.clear();
    if (this.beasts) {
      const { limbs, map } = this.beasts;
      Object.values(limbs)
        .flat()
        .forEach(({ geometry }) => geometry.dispose());
      map.dispose();
      this.beasts = null;
    }
  }

  private fetch(name: string): Promise<void> {
    let coming = this.coming.get(name);
    if (!coming) {
      coming = this.load(`assets/${name}.glb`)
        .then((scene) => this.keep(name, scene))
        .catch((error: unknown) => console.warn(error))
        .finally(() => this.coming.delete(name));
      this.coming.set(name, coming);
    }
    return coming;
  }

  private async keep(name: string, scene: Object3D): Promise<void> {
    const [shelf, id] = name.split("/") as [string, CastId];
    const person = shelf === "cast";
    // (sans la fiche de son visage, il garde celui du modèle)
    const face =
      person && !this.gone
        ? await this.stir(scene, id).catch(() => null)
        : null;
    if (this.gone) {
      disposeTree(scene);
      return;
    }
    if (person) {
      this.roles.set(id, roleOf(id, scene, face));
    } else {
      this.beasts = menagerieOf(scene);
    }
  }
}

function roleOf(id: CastId, model: Object3D, face: Showing | null): Role {
  let matter: Material | null = null;
  model.traverse((object) => {
    if (object instanceof Mesh) {
      matter ??= object.material as Material;
    }
  });
  if (face instanceof LiveFace && face.knobs) {
    share(face.knobs);
  }
  const dim = darker(matter!, DEEP);
  const repertoire = rehearse(model, mannerOf(id));
  return { model, repertoire, matter: matter!, dim, alive: !!face };
}

function drop({ model, dim }: Role): void {
  dim.dispose();
  disposeTree(model);
}

/** Les morceaux de chaque bête : « poule_corps », « poule_aile-g » (design/kit/vie.py) */
function menagerieOf(scene: Object3D): Menagerie {
  const limbs: Partial<Record<BeastId, Limb[]>> = {};
  let map: Texture | null = null;
  scene.traverse((object) => {
    if (object instanceof Mesh) {
      const [beast, name] = object.name.split("_") as [BeastId, string];
      const { geometry, position } = object;
      const pivot = position.clone();
      (limbs[beast] ??= []).push({ name, key: object.name, geometry, pivot });
      const { map: image } = object.material as { map: Texture };
      map ??= image;
    }
  });
  // (de gros carrés, comme sur le décor)
  map!.magFilter = NearestFilter;
  return { limbs: limbs as Menagerie["limbs"], map: map! };
}
