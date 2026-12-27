import { InjectionToken } from "@angular/core";
import { CastViewer } from "../../render/cast-viewer";
import type { Catalog } from "../../render/look/catalog";
import { closeShops, tailorOf } from "../../render/look/tailor";
import type { BodyId } from "../../sim/look";

/** Ce que la page demande au personnage affiché */
export type Stage = Pick<
  CastViewer,
  | "wear"
  | "live"
  | "run"
  | "frame"
  | "rotate"
  | "steer"
  | "portrait"
  | "dispose"
>;

/** Tout ce qui vient de Three.js ; remplacé dans les tests */
export interface Studio {
  open(canvas: HTMLCanvasElement): Promise<Stage>;
  /** Échoue si ce corps n'a pas encore de pièces */
  catalog(body: BodyId): Promise<Catalog>;
  close(): void;
}

export const STUDIO = new InjectionToken<Studio>("STUDIO", {
  providedIn: "root",
  factory: () => ({
    open: (canvas) => CastViewer.start(canvas, true),
    catalog: async (body) => (await tailorOf(body)).catalog,
    close: closeShops,
  }),
});
