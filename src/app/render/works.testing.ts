import type { Blueprint } from "../craft/blueprint";
import { RESSORTS } from "../craft/sample-works";

const { gadgets = [], wires = [], halls, things = [] } = RESSORTS;

/**
 * La carte des Ressorts et, en plus, tout ce qui surprend : un lustre dans le saloon, une
 * tourelle au milieu de la cour, un ordinateur dans la grange, trois caméras, et un bureau
 * au plafond piégé.
 */
export const MANEGE: Blueprint = {
  ...RESSORTS,
  name: "Le Manège",
  ground: { x: 0, z: 0, w: 48, d: 26 },
  halls: [
    ...halls,
    {
      ...{ x: 36, z: 3, w: 8, d: 7, dress: "saloon" },
      walls: {
        s: [{ at: 3, kind: "door" }],
        w: [{ at: 4, kind: "window" }],
      },
    },
  ],
  things: things.filter(({ piece }) => piece !== "lustre-roue"),
  gadgets: [
    ...gadgets,
    { id: 20, kind: "turret", x: 30, z: 15, to: "w" },
    { id: 21, kind: "lustre", x: 8, z: 7 },
    { id: 22, kind: "ceiling", x: 39, z: 3.175, to: "s" },
    { id: 23, kind: "plate", x: 41.5, z: 6.5 },
    { id: 24, kind: "computer", x: 25, z: 3.175, to: "s" },
    { id: 25, kind: "camera", x: 21.825, z: 8.5, to: "w" },
    { id: 26, kind: "camera", x: 12.4, z: 11.175, to: "s" },
    { id: 27, kind: "camera", x: 35.825, z: 5, to: "w" },
  ],
  wires: [
    ...wires,
    { from: 5, to: 20 },
    { from: 8, to: 21 },
    { from: 23, to: 22 },
  ],
};
