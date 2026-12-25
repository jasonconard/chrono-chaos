import { InjectionToken } from "@angular/core";
import type { Blueprint } from "../../craft/blueprint";
import type { Shown } from "../../craft/model";
import { ModelMaker } from "../../render/craft-crew";
import type { Orbit } from "../../render/orbit";
import { ScaleModel } from "../../render/scale-model";

/** La maquette telle que la page la voit ; la caméra se règle par son `Orbit` */
export interface Board extends Pick<
  ScaleModel,
  "ghost" | "picked" | "photo" | "dispose"
> {
  /** La vue a changé : replacer ce qui flotte au-dessus */
  onView: () => void;
  /** Montre cette carte ; rend son poids en triangles, nul si une autre l'a remplacée */
  show(plan: Blueprint, shown: Shown): Promise<number | null>;
}

/** Tout ce qui vient de Three.js ; remplacé dans les tests */
export interface Boards {
  open(canvas: HTMLCanvasElement, orbit: Orbit): Promise<Board>;
}

export const BOARDS = new InjectionToken<Boards>("La maquette", {
  providedIn: "root",
  factory: () => ({
    open: async (canvas, orbit) => {
      const model = await ScaleModel.start(canvas, orbit);
      const maker = new ModelMaker();
      const board: Board = {
        onView: () => undefined,
        show: async (plan, shown) => {
          const made = await maker.ask(plan, shown);
          if (made) {
            model.show(made);
          }
          return made && made.triangles;
        },
        ghost: (ghost) => model.ghost(ghost),
        picked: (rect, side) => model.picked(rect, side),
        photo: () => model.photo(),
        dispose: () => {
          maker.dismiss();
          model.dispose();
        },
      };
      model.onView = () => board.onView();
      return board;
    },
  }),
});
