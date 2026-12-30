/**
 * Le plan d'une carte pour docs/maps.md, étage par étage, tiré de ses blocs :
 *   node tools/plan.mjs   (écrit docs/images/plan-karaoke.svg)
 */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const { outputFiles } = await build({
  ...{ entryPoints: ["src/app/sim/karaoke.ts"], bundle: true, write: false },
  ...{ format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { KARAOKE: room } = await import(`data:text/javascript;base64,${code}`);

const SCALE = 12;
const [X0, Z0, X1, Z1] = [-29, -23, 29, 23];
const [WIDE, HIGH] = [(X1 - X0) * SCALE, (Z1 - Z0) * SCALE];
/** Du haut vers le bas : le nom, le sol, puis où écrire quoi */
const LEVELS = [
  ["Les toits (10,2 m)", 10.2, [["Pieuvre-bouilloire", 8.6, -7.3]]],
  [
    "Deuxième étage (6,8 m)",
    6.8,
    [
      ["Piste de danse", -14, -12.6],
      ["Bar de six places", 7.6, -12],
      ["Grande salle", -6, 10],
      ["Coin repos", 12.6, 15.6],
    ],
  ],
  [
    "Premier étage (3,4 m)",
    3.4,
    [
      ["Bornes d'arcade", -14, -9.6],
      ["Sushis", 7.4, -9.8],
      ["Petites salles", -8, 17],
      ["Cabines", 14.4, 13.6],
    ],
  ],
  [
    "Dans la rue",
    0,
    [
      ["Salle de jeux", -14, -14.6],
      ["Ramen", 7.4, -7.4],
      ["Cuisine", 7.4, -16],
      ["Supérette", -6, 11.6],
      ["Hôtel capsule", 14.4, 7.4],
      ["Bains", 14.4, 16.6],
      ["Avenue", -15, 0.4],
      ["Ruelle", -12, -20],
      ["Ruelle", 12, 20.6],
      ["Cour", 22, -13],
      ["Cour", -22, 13],
    ],
  ],
];
const PALE = "#f6efdf";
const WALL = "#4a3f5c";
const LOW = "#9a8f7c";
const GOLD = "#d9a531";

const out = [];
const box = (at, top, fill, { min, max }) =>
  out.push(
    `<rect x="${(at[0] + (min[0] - X0) * SCALE).toFixed(1)}" y="${(top + (min[2] - Z0) * SCALE).toFixed(1)}" width="${((max[0] - min[0]) * SCALE).toFixed(1)}" height="${((max[2] - min[2]) * SCALE).toFixed(1)}" fill="${fill}"/>`,
  );
const write = (x, y, text, more) =>
  out.push(
    `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" ${more}>${text}</text>`,
  );
const inside = ({ min, max }) =>
  min[0] >= X0 - 1 && max[0] <= X1 + 1 && min[2] >= Z0 - 1 && max[2] <= Z1 + 1;
const solid = room.blocks.filter((b) => !b.edge && inside(b));

LEVELS.forEach(([title, floor, names], level) => {
  const top = 32 + level * (HIGH + 42);
  const here = ({ y }) => Math.abs(y - floor) < 0.5;
  const at = ({ x, z }) => [12 + (x - X0) * SCALE, top + (z - Z0) * SCALE];
  out.push(
    `<text x="12" y="${top - 10}" font-size="17" font-weight="bold" fill="#2c2438">${title}</text>`,
    `<rect x="12" y="${top}" width="${WIDE}" height="${HIGH}" fill="#dcd6e4"/>`,
  );
  const draw = (fill, keep) =>
    solid.filter(keep).forEach((b) => box([12], top, fill, b));
  if (floor > 0) {
    draw(PALE, ({ max, rise }) => !rise && Math.abs(max[1] - floor) < 0.3);
  } else {
    box([12], top, PALE, { min: [X0, 0, Z0], max: [X1, 0, Z1] });
    box([12], top, "#cfc9d8", { min: [X0, 0, -3], max: [X1, 0, 3] });
  }
  const over = ({ min, max }, y) => min[1] < y && max[1] > y;
  draw(LOW, (b) => !b.rise && !b.open && over(b, floor + 0.5));
  draw(WALL, (b) => !b.rise && !b.open && over(b, floor + 1.6));
  draw(GOLD, ({ rise, min }) => rise && Math.abs(min[1] - floor) < 1.8);
  for (const [name, x, z] of names) {
    write(
      ...at({ x, z }),
      name,
      'font-size="12" fill="#2c2438" stroke="#f4f1f7" stroke-width="3" paint-order="stroke"',
    );
  }
  const mark = (spot, fill, text) => {
    const [x, y] = at(spot);
    out.push(
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${fill}"/>`,
    );
    write(x, y + 4, text, 'font-size="12" font-weight="bold" fill="#fff"');
  };
  room.kits.forEach((kit) => {
    if (here(kit)) {
      const armor = kit.gives === "armor";
      mark(kit, armor ? "#2f68a8" : "#2f8a5a", armor ? "▲" : "+");
    }
  });
  room.areas.forEach(
    (area, i) => here(area) && mark(area, "#7a3a9a", "ABC"[i]),
  );
  room.pickups.forEach((spot, i) => here(spot) && mark(spot, "#c0392b", i + 1));
});
const tall = 32 + LEVELS.length * (HIGH + 42);
writeFileSync(
  "docs/images/plan-karaoke.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE + 24} ${tall}" font-family="sans-serif"><rect width="100%" height="100%" fill="#f4f1f7"/>${out.join("")}</svg>\n`,
);
