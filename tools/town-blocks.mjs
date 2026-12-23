/** Les blocs de la ville (sim/town.ts) pour Blender : design/town/blocks.json */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const { outputFiles } = await build({
  ...{ entryPoints: ["src/app/sim/town.ts"], bundle: true, write: false },
  ...{ format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { TOWN } = await import(`data:text/javascript;base64,${code}`);
writeFileSync("design/town/blocks.json", JSON.stringify(TOWN.blocks));
console.log(`${TOWN.blocks.length} blocs`);
