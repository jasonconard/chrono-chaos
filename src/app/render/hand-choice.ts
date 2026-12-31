import type { Fighter } from "../sim/fighter";
import { HANDS, type HandStyle, handsOf } from "./hand-styles";
import { tailorOf } from "./look/tailor";

/** Les mains du combattant ; un personnage créé les tient de sa peau et de sa tenue */
export async function styleOf({
  cast,
  made,
}: Pick<Fighter, "cast" | "made">): Promise<HandStyle> {
  if (!made) {
    return HANDS[cast];
  }
  // (sans les fiches des pièces, la manche est grise, et la partie commence)
  const pieces = await tailorOf(made.look.body).then(
    ({ catalog }) => catalog.pieces,
    () => null,
  );
  return handsOf(made.look, (piece) => pieces?.[piece]?.tissus);
}
