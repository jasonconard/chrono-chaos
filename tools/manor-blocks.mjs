/**
 * Les blocs, les meubles, les vitres et les objets de la Villa Sépulcre (sim/manor.ts et
 * sim/manor-fittings.ts) pour Blender : design/manor/blocks.json
 */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const contents = `
export { LEVELS, MANOR } from "./src/app/sim/manor";
export { FITTINGS } from "./src/app/sim/manor-fittings";
`;
const { outputFiles } = await build({
  stdin: { contents, resolveDir: process.cwd(), loader: "ts" },
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { FITTINGS, LEVELS, MANOR } = await import(
  `data:text/javascript;base64,${code}`
);
const { blocks, panes, props, doors, trap, pickups } = MANOR;
writeFileSync(
  "design/manor/blocks.json",
  JSON.stringify({
    ...{ blocks, levels: LEVELS, fittings: FITTINGS },
    ...{ panes, props, doors, trap, pickups },
  }),
);
console.log(`${blocks.length} blocs, ${FITTINGS.length} meubles`);
