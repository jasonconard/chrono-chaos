/** Les blocs de la Villa Sépulcre (sim/manor.ts) pour Blender : design/manor/blocks.json */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const { outputFiles } = await build({
  ...{ entryPoints: ["src/app/sim/manor.ts"], bundle: true, write: false },
  ...{ format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { LEVELS, MANOR } = await import(`data:text/javascript;base64,${code}`);
const { blocks } = MANOR;
writeFileSync(
  "design/manor/blocks.json",
  JSON.stringify({ blocks, levels: LEVELS }),
);
console.log(`${blocks.length} blocs`);
