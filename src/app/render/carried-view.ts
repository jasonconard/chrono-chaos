import { type BufferGeometry, Group, type Material, Mesh } from "three/webgpu";
import { STOREY, type Thing } from "../craft/blueprint";
import { type Kit, readKit } from "../craft/kit";
import { type Zone, weld } from "../craft/weld";
import { discard } from "./dispose";
import { KIT } from "./kit-files";

/**
 * Les objets qu'on tient, dessinés à part : ils suivent le doigt sans attendre que la
 * maquette entière soit refaite.
 */
export class CarriedView {
  readonly root = new Group();
  private kit: Kit | null = null;
  private things: readonly Thing[] = [];
  private gone = false;

  constructor(
    private readonly paint: Material,
    private readonly form: (zone: Zone) => BufferGeometry,
    /** À redessiner : le kit vient d'arriver */
    private readonly wake: () => void,
  ) {}

  show(things: readonly Thing[]): void {
    this.things = things;
    if (this.kit) {
      this.draw(this.kit);
    } else if (things.length > 0) {
      void this.load();
    }
  }

  dispose(): void {
    this.gone = true;
    this.clear();
  }

  /** (déjà dans le cache du navigateur : la maquette en vient) */
  private async load(): Promise<void> {
    try {
      const answer = await fetch(`${KIT}.glb`);
      const kit = readKit(await answer.arrayBuffer());
      if (!this.gone && !this.kit) {
        this.kit = kit;
        this.draw(kit);
        this.wake();
      }
    } catch (error) {
      // (il reste le contour de l'objet)
      console.warn(error);
    }
  }

  private draw(kit: Kit): void {
    this.clear();
    const placed = this.things
      .filter(({ piece }) => kit.has(piece))
      .map(({ piece, x, z, y = 0, level = 0, turn = 0, scale = 1 }) => ({
        ...{ piece, x, z, y: level * STOREY + y, turn },
        ...{ scale: [scale, scale, scale] as const, dress: null },
      }));
    // (un seul maillage, où qu'ils soient)
    for (const zone of weld(placed, kit, Infinity)) {
      const mesh = new Mesh(this.form(zone), this.paint);
      mesh.frustumCulled = false;
      this.root.add(mesh);
    }
  }

  private clear(): void {
    ([...this.root.children] as Mesh[]).forEach(discard);
  }
}
