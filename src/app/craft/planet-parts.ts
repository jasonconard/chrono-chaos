import { partsOf } from "./era-parts";
import { PLANET_LOTS } from "./lots-planet";

export { stamp } from "./era-parts";
/** Les salles, les meubles et les enseignes de la Planète K */
export const { room, thing, leant, pendant, board, lot } = partsOf(
  "planet",
  PLANET_LOTS,
);
