/**
 * Les blocs, les vitres, les objets, les enseignes et les lumières de Karaoké-chō
 * (sim/karaoke.ts) pour Blender : design/karaoke/blocks.json
 */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const { outputFiles } = await build({
  stdin: {
    contents:
      'export * from "./src/app/sim/karaoke"; export * from "./src/app/sim/karaoke-lights";',
    ...{ resolveDir: process.cwd(), loader: "ts" },
  },
  ...{ bundle: true, write: false },
  ...{ format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { KARAOKE, LIGHTS, VENTS, THINGS, BOARDS } = await import(
  `data:text/javascript;base64,${code}`
);
const { blocks, panes } = KARAOKE;
writeFileSync(
  "design/karaoke/blocks.json",
  JSON.stringify({
    ...{ blocks, panes, things: THINGS, boards: BOARDS },
    ...{ lights: LIGHTS, vents: VENTS },
  }),
);
console.log(`${blocks.length} blocs, ${LIGHTS.length} lumières`);
