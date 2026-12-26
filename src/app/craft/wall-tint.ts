import type { MoverSpot } from "../sim/works";
import type { Place, Side } from "./blueprint";
import { type Paint, dressOf } from "./dresses";
import { type Built, type Cell, GROUND, type Lattice } from "./lattice";

/** La couleur moyenne des matières de mur (cells.ts), avant leur teinte */
const MEANS: Readonly<Record<string, string>> = {
  ...{ clap: "#d6d3cc", batten: "#d7d2c8", trim: "#ebe7e0", tin: "#97796a" },
  ...{ plaster: "#e5dfd4", adobe: "#d49e6a", field: "#9c8d7f", log: "#826145" },
  ...{ brick: "#a06554", stone: "#a79f94", rock: "#bf7046", wood: "#a07047" },
  ...{ paperr: "#812e31", paperg: "#54715b", paperp: "#937ca2" },
  ...{ barrel: "#8d5d33", dark: "#674229", dirtwood: "#736251" },
};
/** Celles dont les planches ou les rangs sont couchés */
const LYING: readonly string[] = ["clap", "log", "brick", "slate"];

const STEP: Readonly<Record<Side, readonly [number, number]>> = {
  ...{ n: [0, -0.5], s: [0, 0.5], w: [-0.5, 0], e: [0.5, 0] },
};

const linear = (v: number) =>
  v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
const shown = (v: number) =>
  v > 0.0031308 ? 1.055 * v ** (1 / 2.4) - 0.055 : v * 12.92;

function tintOf([cell, tint]: Paint): string {
  const mean = MEANS[cell] ?? "#a09080";
  const part = (hex: string, k: number) =>
    linear(parseInt(hex.slice(k, k + 2), 16) / 255);
  return `#${[1, 3, 5]
    .map((k) => Math.round(255 * shown(part(mean, k) * part(tint, k))))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

/**
 * La teinte du mur qu'on voit de ce côté d'un passage, pour un battant qui veut s'y
 * confondre : la façade de la salle, vue de dehors, ou le mur de celle où l'on est.
 */
export function wallTint(
  lattice: Lattice,
  { x, z, level = 0 }: Place,
  to: Side,
): MoverSpot["wall"] {
  const [dx, dz] = STEP[to];
  const cell = (s: 1 | -1) =>
    lattice.cell(level, Math.floor(x + s * dx), Math.floor(z + s * dz));
  const hallOf = (one: Cell | null): Built | undefined =>
    one && one.hall !== GROUND ? lattice.halls[one.hall] : undefined;
  const outdoors = (hall: Built | undefined) =>
    !hall || !!hall.roof || !!dressOf(hall).outside;
  const [mine, other] = [hallOf(cell(1)), hallOf(cell(-1))];
  const out = outdoors(mine);
  const owner = out && !outdoors(other) ? other : (mine ?? other);
  const paint = owner && dressOf(owner).paints[out ? "siding" : "high"];
  return paint && { tint: tintOf(paint), lying: LYING.includes(paint[0]) };
}
