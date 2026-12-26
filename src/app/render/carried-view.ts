import { type BufferGeometry, Group, Mesh } from "three/webgpu";
import { STOREY, type Thing } from "../craft/blueprint";
import { type Kit, readKit } from "../craft/kit";
import { type Layout, covers, erasOf, layoutOf } from "../craft/sheets";
import { type Zone, weld } from "../craft/weld";
import type { Coats } from "./coats";
import { discard } from "./dispose";
import { fetchKit, kitFiles } from "./kit-files";

/**
 * Les objets qu'on tient, dessinés à part : ils suivent le doigt sans attendre que la
 * maquette entière soit refaite.
 */
export class CarriedView {
  readonly root = new Group();
  /** L'image de la maquette : elle sert aussi ici, si elle a tout ce qu'il faut */
  base: Layout = layoutOf(["town"]);
  /** Celle des objets dessinés */
  worn: readonly Layout[] = [];
  private kit: Kit = new Map();
  /** Les fichiers du kit demandés, chacun une seule fois, et ceux qui sont là */
  private readonly asked = new Map<string, Promise<void>>();
  private readonly here = new Set<string>();
  private things: readonly Thing[] = [];
  private gone = false;

  constructor(
    private readonly coats: Pick<Coats, "get" | "fetch">,
    private readonly form: (zone: Zone) => BufferGeometry,
    /** À redessiner : de quoi les dessiner vient d'arriver */
    private readonly wake: () => void,
  ) {}

  show(things: readonly Thing[]): void {
    this.things = things;
    if (!this.draw()) {
      void this.load();
    }
  }

  dispose(): void {
    this.gone = true;
    this.clear();
  }

  /** Ce qu'il faut pour les dessiner */
  private needs() {
    const eras = erasOf({ things: this.things });
    return {
      files: kitFiles(eras, false),
      layout: covers(this.base, eras) ? this.base : layoutOf(eras),
    };
  }

  /** (souvent déjà dans le cache du navigateur : la maquette en vient) */
  private async load(): Promise<void> {
    const { files, layout } = this.needs();
    try {
      await Promise.all([
        this.coats.fetch(layout),
        ...files.map((name) => this.bring(name)),
      ]);
      if (!this.gone && this.draw()) {
        this.wake();
      }
    } catch (error) {
      // (il reste le contour de l'objet)
      console.warn(error);
    }
  }

  private bring(name: string): Promise<void> {
    let coming = this.asked.get(name);
    if (!coming) {
      coming = fetchKit([name]).then((file) => {
        this.kit = new Map([...this.kit, ...readKit(file)]);
        this.here.add(name);
      });
      this.asked.set(name, coming);
      coming.catch(() => this.asked.delete(name));
    }
    return coming;
  }

  /** Faux : il manque une image ou des pièces */
  private draw(): boolean {
    this.clear();
    if (this.things.length === 0) {
      return true;
    }
    const { files, layout } = this.needs();
    const coat = this.coats.get(layout);
    if (!coat || files.some((name) => !this.here.has(name))) {
      return false;
    }
    const placed = this.things
      .filter(({ piece }) => this.kit.has(piece))
      .map(({ piece, x, z, y = 0, level = 0, turn = 0, scale = 1 }) => ({
        ...{ piece, x, z, y: level * STOREY + y, turn },
        ...{ scale: [scale, scale, scale] as const, dress: null },
      }));
    // (un seul maillage, où qu'ils soient)
    for (const zone of weld(placed, this.kit, Infinity, layout)) {
      const mesh = new Mesh(this.form(zone), coat.matter);
      mesh.frustumCulled = false;
      this.root.add(mesh);
    }
    this.worn = [layout];
    return true;
  }

  private clear(): void {
    ([...this.root.children] as Mesh[]).forEach(discard);
    this.worn = [];
  }
}
