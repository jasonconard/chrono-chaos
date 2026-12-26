import { InjectionToken } from "@angular/core";
import type { Blueprint } from "../../craft/blueprint";
import type { Fault, Report } from "../../craft/check";
import type { Wish } from "../../craft/invent";
import type { Shown } from "../../craft/model";
import { reliefOf } from "../../craft/relief";
import { ModelMaker } from "../../render/craft-crew";
import type { Orbit } from "../../render/orbit";
import { ScaleModel } from "../../render/scale-model";

/** La maquette telle que la page la voit ; la caméra se règle par son `Orbit` */
export interface Board extends Pick<
  ScaleModel,
  "ghost" | "picked" | "carry" | "photo" | "dispose"
> {
  /** La vue a changé : replacer ce qui flotte au-dessus */
  onView: () => void;
  /** Montre cette carte ; rend son poids en triangles, nul si une autre l'a remplacée */
  show(plan: Blueprint, shown: Shown): Promise<number | null>;
  /** Ce qui manque à cette carte ; nul si une autre demande l'a remplacée */
  inspect(plan: Blueprint): Promise<Report | null>;
  /** La carte réparée, de ce défaut ou de tous ; nul si rien n'a pu changer */
  repair(plan: Blueprint, fault: Fault | null): Promise<Blueprint | null>;
  /** Une carte neuve, pas encore montrée ; nulle si une autre l'a remplacée */
  invent(wish: Wish, seed: number): Promise<Blueprint | null>;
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
            await model.show(made, reliefOf(plan));
          }
          return made && made.triangles;
        },
        ghost: (ghost) => model.ghost(ghost),
        picked: (rect, side) => model.picked(rect, side),
        carry: (things, marks) => model.carry(things, marks),
        inspect: (plan) => maker.inspect(plan),
        repair: (plan, fault) => maker.repair(plan, fault),
        invent: (wish, seed) => maker.invent(wish, seed),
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
