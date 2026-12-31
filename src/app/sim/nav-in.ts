import { createWorks } from "./movers";
import { highest } from "./ledge";
import { Nav } from "./nav";
import { jumpIn } from "./player";
import type { PaneSpot } from "./glass";
import type { Block, Room } from "./room";
import { type Guard, waysOf } from "./ways";
import type { Works } from "./works";

/** Une vitre qui tient est un mur pour un robot : il tire au travers, il n'y fonce pas */
const barred = (panes: readonly PaneSpot[]): Block[] =>
  panes
    .filter(({ firm }) => firm)
    .map(({ x, y, z, along, wide, high }) => {
      const [dx, dz] = along === "x" ? [wide / 2, EDGE] : [EDGE, wide / 2];
      return {
        look: "wall",
        min: [x - dx, y - high / 2, z - dz],
        max: [x + dx, y + high / 2, z + dz],
      };
    });
/** La moitié de son épaisseur (m) */
const EDGE = 0.05;

/** Les chemins de cette arène, mécanismes compris ; `works` : ceux de la partie en cours */
export const navIn = (
  { blocks, leap, home, panes = [], works: spec, gravity, apart }: Room,
  works: Works | null = createWorks(spec),
  wards: readonly Guard[] = [],
): Nav =>
  new Nav(
    [...blocks, ...barred(panes)],
    ...([leap, home, waysOf(works), wards] as const),
    highest(jumpIn({ gravity })),
    gravity,
    apart,
  );
