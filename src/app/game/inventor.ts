import { InjectionToken } from "@angular/core";
import type { Blueprint } from "../craft/blueprint";
import { anyWish } from "../craft/invent";
import { ModelMaker } from "../render/craft-crew";

/** Tire une carte neuve hors du fil principal ; remplacé dans les tests */
export type Inventor = (seed: number) => Promise<Blueprint>;

export const INVENTOR = new InjectionToken<Inventor>("Les cartes inventées", {
  providedIn: "root",
  factory: () => async (seed) => {
    const maker = new ModelMaker();
    try {
      return (await maker.invent(anyWish(seed), seed))!;
    } finally {
      maker.dismiss();
    }
  },
});
