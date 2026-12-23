/** Les blocs et les flammes du château (sim/castle.ts) pour Blender : design/castle/blocks.json */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const { outputFiles } = await build({
  ...{ entryPoints: ["src/app/sim/castle.ts"], bundle: true, write: false },
  ...{ format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { CASTLE, FLAMES, CHANDELIER } = await import(
  `data:text/javascript;base64,${code}`
);
const { blocks } = CASTLE;
writeFileSync(
  "design/castle/blocks.json",
  JSON.stringify({ blocks, flames: FLAMES, chandelier: CHANDELIER }),
);
console.log(`${blocks.length} blocs, ${FLAMES.length} flammes`);
