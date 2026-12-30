import type { MapId } from "../../sim/maps";
import type { Blueprint } from "../blueprint";

/** Les cartes du jeu refaites en modules ; chacune ne se charge que si on la demande */
export const COPIES = {
  town: () => import("./town").then((one) => one.TROU_LES_MOUCHES),
  castle: () => import("./castle").then((one) => one.FROIDECUISSE_BIS),
  alley: () => import("./alley").then((one) => one.BOURBON_ALLEY),
  planet: () => import("./planet").then((one) => one.PLANETE_K),
  tower: () => import("./tower").then((one) => one.TOUR_KUROSAKI),
  // (en attendant la sienne)
  karaoke: () => import("./alley").then((one) => one.BOURBON_ALLEY),
  manor: () => import("./manor").then((one) => one.VILLA_SEPULCRE),
} satisfies Record<MapId, () => Promise<Blueprint>>;
