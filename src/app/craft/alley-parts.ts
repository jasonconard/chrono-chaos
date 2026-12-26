import { partsOf } from "./era-parts";
import { ALLEY_LOTS } from "./lots-alley";

export { stamp } from "./era-parts";
/** Les salles, les meubles et les enseignes de Bourbon Alley */
export const { room, thing, leant, pendant, board, lot } = partsOf(
  "alley",
  ALLEY_LOTS,
);
