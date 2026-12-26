import type { Material, Texture } from "three/webgpu";
import type { Layout } from "../craft/sheets";
import { fetchSheet } from "./kit-sheet";

/** Une matière du kit, et l'image dont elle vient */
export interface Coat {
  readonly layout: Layout;
  readonly matter: Material;
  readonly map: Texture;
}

const keyOf = ({ eras }: Layout) => eras.join();
const free = ({ matter, map }: Coat): void => {
  matter.dispose();
  map.dispose();
};

/**
 * Les matières d'une maquette : une par mélange d'univers. Un maillage garde celle pour
 * laquelle il est fait ; une autre se charge à côté, sans rien changer à l'écran.
 */
export class Coats {
  private readonly ready = new Map<string, Coat>();
  private readonly asked = new Map<string, Promise<Coat>>();
  private gone = false;

  constructor(
    private readonly make: (map: Texture) => Material,
    /** Remplacé dans les tests */
    private readonly load: (layout: Layout) => Promise<Texture> = fetchSheet,
  ) {}

  /** Nulle : elle n'est pas encore là */
  get(layout: Layout): Coat | null {
    return this.ready.get(keyOf(layout)) ?? null;
  }

  fetch(layout: Layout): Promise<Coat> {
    const key = keyOf(layout);
    let coming = this.asked.get(key);
    if (!coming) {
      coming = this.load(layout).then((map) => this.put(layout, map));
      this.asked.set(key, coming);
      coming.catch(() => this.asked.delete(key));
    }
    return coming;
  }

  /** Range une matière faite de cette image, déjà là */
  put(layout: Layout, map: Texture): Coat {
    const coat = { layout, matter: this.make(map), map };
    if (this.gone) {
      free(coat);
    } else {
      this.ready.set(keyOf(layout), coat);
      this.asked.set(keyOf(layout), Promise.resolve(coat));
    }
    return coat;
  }

  /** Libère toutes les autres ; à n'appeler qu'une fois leurs maillages partis */
  keep(layouts: readonly Layout[]): void {
    const kept = new Set(layouts.map(keyOf));
    for (const [key, coat] of [...this.ready]) {
      if (!kept.has(key)) {
        this.ready.delete(key);
        this.asked.delete(key);
        free(coat);
      }
    }
  }

  dispose(): void {
    this.gone = true;
    this.keep([]);
  }
}
