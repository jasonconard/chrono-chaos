import { Group, InstancedMesh, Mesh, Object3D } from "three/webgpu";

/** Copies d'un même modèle à l'écran, au plus */
const MOST = 64;

/** La place d'un objet : on la déplace, on la cache, on l'accroche à un os comme un maillage */
export class Hook extends Object3D {
  constructor(
    readonly model: string,
    /** La corde d'un arc, plus ou moins tendue ; chaque copie a la sienne */
    readonly morphTargetInfluences: number[] | undefined,
  ) {
    super();
    this.castShadow = true;
  }
}

/** Un modèle, dessiné d'un coup à toutes ses places */
interface Rack {
  readonly mesh: InstancedMesh;
  readonly hooks: Hook[];
  readonly rest: readonly number[] | undefined;
  /** Combien se voient, et combien de celles-là, rangées devant, ont une ombre */
  shown: number;
  shaded: number;
}

/**
 * Des objets pareils, chacun à sa place et animé à part, d'un seul dessin par modèle :
 * les armes de tout le monde et celles posées au sol, des battants de porte. À ajouter à la scène ; rien à appeler ensuite.
 */
export class Racks {
  readonly root: Group;
  private readonly racks = new Map<string, Rack>();

  /** `modelOf` : le maillage d'origine, dont on partage la forme et la matière */
  constructor(private readonly modelOf: (name: string) => Mesh) {
    this.root = new Gathering(() => this.gather());
  }

  make(name: string): Hook {
    const { rest, hooks } = this.rackOf(name);
    const hook = new Hook(name, rest?.slice());
    hooks.push(hook);
    return hook;
  }

  /** Cette place ne servira plus */
  drop(hook: Hook): void {
    hook.removeFromParent();
    const hooks = this.racks.get(hook.model)?.hooks ?? [];
    const at = hooks.indexOf(hook);
    if (at >= 0) {
      hooks.splice(at, 1);
    }
  }

  private rackOf(name: string): Rack {
    let rack = this.racks.get(name);
    if (!rack) {
      const model = this.modelOf(name);
      const mesh = new InstancedMesh(model.geometry, model.material, MOST);
      const rest = model.morphTargetInfluences;
      if (rest) {
        mesh.setMorphAt(0, model);
      }
      mesh.name = name;
      mesh.count = 0;
      mesh.castShadow = model.castShadow;
      mesh.receiveShadow = model.receiveShadow;
      // (dispersées dans toute l'arène)
      mesh.frustumCulled = false;
      const made: Rack = { mesh, rest, hooks: [], shown: 0, shaded: 0 };
      mesh.onBeforeShadow = () => (mesh.count = made.shaded);
      mesh.onAfterShadow = () => (mesh.count = made.shown);
      this.racks.set(name, made);
      this.root.add(mesh);
      rack = made;
    }
    return rack;
  }

  /** Range les places visibles, celles qui ont une ombre d'abord */
  private gather(): void {
    const { parent } = this.root;
    for (const rack of this.racks.values()) {
      rack.shown = 0;
      this.fill(rack, parent, true);
      rack.shaded = rack.shown;
      this.fill(rack, parent, false);
      rack.mesh.count = rack.shown;
      rack.mesh.instanceMatrix.needsUpdate = true;
      if (rack.mesh.morphTexture) {
        rack.mesh.morphTexture.needsUpdate = true;
      }
    }
  }

  private fill(rack: Rack, scene: Object3D | null, shaded: boolean): void {
    for (const hook of rack.hooks) {
      if (hook.castShadow !== shaded || rack.shown >= MOST) {
        continue;
      }
      if (seen(hook, scene)) {
        hook.updateWorldMatrix(true, false);
        rack.mesh.setMatrixAt(rack.shown, hook.matrixWorld);
        if (hook.morphTargetInfluences) {
          rack.mesh.setMorphAt(rack.shown, hook as unknown as Mesh);
        }
        rack.shown++;
      }
    }
  }
}

/** Ni cachée, ni accrochée à quelque chose qui l'est, ni hors de la scène */
function seen(hook: Object3D, scene: Object3D | null): boolean {
  let at: Object3D | null = hook;
  while (at && at !== scene) {
    if (!at.visible) {
      return false;
    }
    at = at.parent;
  }
  return at !== null;
}

/** Se remplit au moment où la scène met ses positions à jour, juste avant l'image */
class Gathering extends Group {
  constructor(private readonly gather: () => void) {
    super();
  }

  override updateMatrixWorld(force?: boolean): void {
    this.gather();
    super.updateMatrixWorld(force);
  }
}
