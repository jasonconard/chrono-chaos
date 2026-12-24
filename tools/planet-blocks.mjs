/** Les blocs de la Planète K (sim/planet.ts) pour Blender : design/planet/blocks.json */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const { outputFiles } = await build({
  ...{ entryPoints: ["src/app/sim/planet.ts"], bundle: true, write: false },
  ...{ format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { LEVELS, PLANET } = await import(`data:text/javascript;base64,${code}`);
const { blocks, turret, spawns, pickups, kits } = PLANET;
// (là où rien ne pousse : départs, armes, soins)
const spots = [...spawns, ...pickups, ...kits].map(({ x, y, z }) => ({
  x,
  y,
  z,
}));
writeFileSync(
  "design/planet/blocks.json",
  JSON.stringify({ blocks, levels: LEVELS, turret, spots }),
);
console.log(`${blocks.length} blocs`);
