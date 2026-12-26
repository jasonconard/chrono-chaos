import type { MapId } from "../../sim/maps";
import type { Blueprint } from "../blueprint";

/** Les cartes du jeu refaites en modules (l'étape 9) ; chacune ne se charge que si on la demande */
export const COPIES: Readonly<
  Partial<Record<MapId, () => Promise<Blueprint>>>
> = {
  town: () => import("./town").then((one) => one.TROU_LES_MOUCHES),
  castle: () => import("./castle").then((one) => one.FROIDECUISSE_BIS),
  tower: () => import("./tower").then((one) => one.TOUR_KUROSAKI),
  manor: () => import("./manor").then((one) => one.VILLA_SEPULCRE),
};
