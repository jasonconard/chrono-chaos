import type { Laid, MoverSpot } from "../sim/works";
import type { Place, Side } from "./blueprint";
import { type Paint, dressOf } from "./dresses";
import { type Built, type Cell, GROUND, type Lattice } from "./lattice";

/** La couleur moyenne des matières de mur (cells.ts), avant leur teinte */
const MEANS: Readonly<Record<string, string>> = {
  ...{ clap: "#d6d3cc", batten: "#d7d2c8", trim: "#ebe7e0", tin: "#97796a" },
  ...{ plaster: "#e5dfd4", adobe: "#d49e6a", field: "#9c8d7f", log: "#826145" },
  ...{ brick: "#a06554", stone: "#a79f94", rock: "#bf7046", wood: "#a07047" },
  ...{ paperr: "#812e31", paperg: "#54715b", paperp: "#937ca2" },
  ...{ limestone: "#cfc3ab" },
  ...{ barrel: "#8d5d33", dark: "#674229", dirtwood: "#736251" },
  // La tour
  ...{ "tower/plaster": "#d5d2c9", "tower/plasterboard": "#c3c5be" },
  ...{ "tower/panel": "#dbd9d1", "tower/ribbon": "#475769" },
  ...{ "tower/marble": "#d1cabd", "tower/concrete": "#989896" },
  ...{ "tower/tilewhite": "#dfe3e1", "tower/metaldark": "#464c53" },
  ...{ "tower/walnut": "#563220", "tower/wood": "#a5774c" },
  // Le château
  ...{ "castle/ashlar": "#8f94a9", "castle/keep": "#a39db0" },
  ...{ "castle/field": "#8a7d84", "castle/dungeon": "#6b6a7e" },
  ...{ "castle/limestone": "#c5bab2", "castle/tower": "#8b80a8" },
  ...{ "castle/mossy": "#838f97", "castle/stucco": "#e2d4b7" },
  ...{ "castle/timber": "#bfb096", "castle/books": "#725a51" },
  ...{ "castle/velvet": "#88303d", "castle/wood": "#9d714b" },
  // La villa
  ...{ "manor/brick": "#654654", "manor/brickd": "#553f4f" },
  ...{ "manor/lime": "#a39b91", "manor/limed": "#84807d" },
  ...{ "manor/concr": "#a19d97", "manor/panelo": "#b56039" },
  ...{ "manor/damask": "#662232", "manor/stripes": "#72535f" },
  ...{ "manor/books": "#65513b", "manor/roses": "#8d3a49" },
  ...{ "manor/circles": "#ac784b", "manor/plaster": "#b6ab8e" },
  ...{ "manor/lilac": "#725d83", "manor/tilew": "#dad6cb" },
  ...{ "manor/plankd": "#664738", "manor/labw": "#c8cebd" },
  ...{ "manor/dungeon": "#5b5660", "manor/soil": "#4a382e" },
  ...{ "manor/leafy": "#5b7a56", "manor/batsb": "#4a5a86" },
  ...{ "manor/tartan": "#694233", "manor/kids": "#93a4b4" },
  // La Planète K
  ...{ "planet/form": "#aba495", "planet/formd": "#6e6a68" },
  ...{ "planet/concrete": "#a29682", "planet/vaultw": "#7f878b" },
  ...{ "planet/tarpw": "#868152", "planet/hull": "#618d93" },
  ...{ "planet/ribs": "#748585", "planet/ribsd": "#5a4b55" },
  ...{ "planet/flesh": "#714966", "planet/strata": "#c46942" },
  // Bourbon Alley
  ...{ "alley/brick": "#81403a", "alley/brick2": "#6d4f41" },
  ...{ "alley/brick3": "#53505e", "alley/brickp": "#c7b697" },
  ...{ "alley/brickc": "#b7a489", "alley/limestone": "#b7aea3" },
  ...{ "alley/marble": "#d0cac1", "alley/plaster": "#b19979" },
  ...{ "alley/mould": "#838971", "alley/stripes": "#7c896c" },
  ...{ "alley/damask": "#772534", "alley/flowers": "#b19973" },
  ...{ "alley/deco": "#665947", "alley/velvet": "#711e32" },
  ...{ "alley/satin": "#c3b5c3", "alley/subway": "#ccd8ce" },
  ...{ "alley/tilew": "#bdc3c1", "alley/greenp": "#2c5743" },
  ...{ "alley/redp": "#73272d" },
  // Karaoké-chō
  ...{ "karaoke/tilea": "#475074", "karaoke/tileb": "#845747" },
  ...{ "karaoke/tilec": "#9e988b", "karaoke/tiled": "#392b47" },
  ...{ "karaoke/tilew": "#d2dadd", "karaoke/tilek": "#292636" },
  ...{ "karaoke/tilep": "#bd5c8b", "karaoke/tileblue": "#78afcf" },
  ...{ "karaoke/tileg": "#78af99", "karaoke/concrete": "#7f7d86" },
  ...{ "karaoke/concrete2": "#666473", "karaoke/plaster": "#b3a793" },
  ...{ "karaoke/pale": "#dfd6c0", "karaoke/panelw": "#bfc7ce" },
  ...{ "karaoke/night": "#2c2151", "karaoke/velvetr": "#832235" },
  ...{ "karaoke/velvetp": "#55378c", "karaoke/asanoha": "#844534" },
  ...{ "karaoke/seigaiha": "#699dbd", "karaoke/slat": "#a77b4c" },
  ...{ "karaoke/slatd": "#4a3229", "karaoke/hinoki": "#d5ae78" },
  ...{ "karaoke/woodr": "#75372e", "karaoke/brick": "#7e423a" },
  ...{ "karaoke/brick2": "#555160", "karaoke/slab": "#9d9592" },
  ...{ "karaoke/shoji": "#d4c2a3", "karaoke/corrug": "#727b88" },
};
/** Comment elles sont posées ; le reste, en planches debout */
const LAID: Readonly<Record<Exclude<Laid, "standing">, readonly string[]>> = {
  lying: [
    ...["clap", "log", "brick", "slate", "manor/brick", "manor/brickd"],
    ..."brick brick2 brick3 brickp brickc subway"
      .split(" ")
      .map((cell) => `alley/${cell}`),
    ..."tilea tileb brick brick2 hinoki woodr slab"
      .split(" ")
      .map((cell) => `karaoke/${cell}`),
    ...["planet/form", "planet/formd", "planet/vaultw", "planet/strata"],
  ],
  blocks: [
    ...["limestone", "field"],
    ..."ashlar keep field dungeon limestone tower mossy"
      .split(" ")
      .map((cell) => `castle/${cell}`),
    ...["manor/lime", "manor/limed", "manor/dungeon", "alley/limestone"],
  ],
  smooth: [
    ...["plaster", "plasterboard", "panel", "ribbon", "marble", "concrete"].map(
      (cell) => `tower/${cell}`,
    ),
    ...["tower/tilewhite", "tower/metaldark"],
    ...["castle/stucco", "castle/velvet", "castle/timber"],
    ..."concr damask stripes roses circles plaster lilac tilew labw soil leafy batsb tartan kids"
      .split(" ")
      .map((cell) => `manor/${cell}`),
    ..."marble plaster mould stripes damask flowers deco velvet satin tilew"
      .split(" ")
      .map((cell) => `alley/${cell}`),
    ..."tilec tiled tilew tilek tilep tileblue tileg concrete concrete2 plaster pale panelw night velvetr velvetp asanoha seigaiha shoji"
      .split(" ")
      .map((cell) => `karaoke/${cell}`),
    ..."concrete tarpw hull ribs ribsd flesh"
      .split(" ")
      .map((cell) => `planet/${cell}`),
  ],
};
const laidOf = (cell: string): Laid =>
  (["lying", "blocks", "smooth"] as const).find((laid) =>
    LAID[laid].includes(cell),
  ) ?? "standing";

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
  return paint && { tint: tintOf(paint), laid: laidOf(paint[0]) };
}
