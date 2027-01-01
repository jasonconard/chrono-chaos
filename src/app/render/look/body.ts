import { type CastId, isWatchman } from "../../sim/cast";
import type { Fighter } from "../../sim/fighter";
import type { Look } from "../../sim/look";
import { CharacterView } from "../character-view";
import type { Showing } from "./live-face";
import { tailorOf } from "./tailor";
import { wake } from "./troupe-face";

/** Un personnage créé, assemblé et prêt à bouger */
export async function loadLook(look: Look): Promise<CharacterView> {
  const tailor = await tailorOf(look.body);
  const { scene, animations } = await tailor.make(look);
  return CharacterView.of(scene, animations);
}

/** Un personnage des menus : `face` montre à chaque image l'air calculé par sim/expression.ts */
export interface Living {
  readonly view: CharacterView;
  /** Nul si ses pièces ne savent pas s'animer */
  readonly face: Showing | null;
}

/** Comme `loadLook`, avec un visage qui vit ; plus lourd, donc jamais en partie */
export async function loadLiving(look: Look): Promise<Living> {
  const tailor = await tailorOf(look.body);
  const { scene, animations, face } = await tailor.make(look, true);
  return { view: CharacterView.of(scene, animations), face };
}

/** Un personnage de la troupe, visage vivant compris ; sans lui s'il n'en a pas, ou s'il manque */
export async function loadTroupe(cast: CastId): Promise<Living> {
  const view = await CharacterView.load(`assets/cast/${cast}.glb`);
  try {
    return { view, face: await wake(view.root, cast) };
  } catch (error) {
    console.error(error);
    return { view, face: null };
  }
}

/**
 * Le corps d'un combattant ; si ses pièces manquent, celui de la troupe dont il bouge comme.
 * `bare` : un garde en service, tête nue (headgear-view.ts lui met sa casquette ou son casque)
 */
export async function loadBody(
  { cast, made }: Pick<Fighter, "cast" | "made">,
  bare = false,
): Promise<CharacterView> {
  if (made) {
    try {
      return await loadLook(made.look);
    } catch (error) {
      console.error(error);
    }
  }
  const from = bare && isWatchman(cast) ? "cast/nue" : "cast";
  return CharacterView.load(`assets/${from}/${cast}.glb`);
}
