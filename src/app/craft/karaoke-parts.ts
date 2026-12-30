import { partsOf } from "./era-parts";
import { KARAOKE_LOTS } from "./lots-karaoke";

export { stamp } from "./era-parts";
/** Les salles, les meubles et les enseignes de Karaoké-chō */
export const { room, thing, leant, pendant, board, lot } = partsOf(
  "karaoke",
  KARAOKE_LOTS,
);
