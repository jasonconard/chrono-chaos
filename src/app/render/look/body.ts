import type { Fighter } from "../../sim/fighter";
import type { Look } from "../../sim/look";
import { CharacterView } from "../character-view";
import { tailorOf } from "./tailor";

/** Un personnage créé, assemblé et prêt à bouger */
export async function loadLook(look: Look): Promise<CharacterView> {
  const tailor = await tailorOf(look.body);
  const { scene, animations } = await tailor.make(look);
  return CharacterView.of(scene, animations);
}

/** Le corps d'un combattant ; si ses pièces manquent, celui de la troupe dont il bouge comme */
export async function loadBody({
  cast,
  made,
}: Pick<Fighter, "cast" | "made">): Promise<CharacterView> {
  if (made) {
    try {
      return await loadLook(made.look);
    } catch (error) {
      console.error(error);
    }
  }
  return CharacterView.load(`assets/cast/${cast}.glb`);
}
