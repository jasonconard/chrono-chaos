import { createWorks } from "./movers";
import { Nav } from "./nav";
import type { Room } from "./room";
import { waysOf } from "./ways";
import type { Works } from "./works";

/** Les chemins de cette arène, mécanismes compris ; `works` : ceux de la partie en cours */
export const navIn = (
  { blocks, leap, home, works: spec }: Room,
  works: Works | null = createWorks(spec),
): Nav => new Nav(blocks, leap, home, waysOf(works));
