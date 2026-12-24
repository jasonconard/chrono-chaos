/**
 * Les blocs, les lumières, les vitres et les cadres de Bourbon Alley (sim/alley.ts) pour Blender :
 * design/alley/blocks.json
 */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const { outputFiles } = await build({
  ...{ entryPoints: ["src/app/sim/alley.ts"], bundle: true, write: false },
  ...{ format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { ALLEY, LIGHTS, POSTS, VENTS } = await import(
  `data:text/javascript;base64,${code}`
);
const { blocks, panes, props } = ALLEY;
const frames = props.filter(({ kind }) => kind === "frame");
writeFileSync(
  "design/alley/blocks.json",
  JSON.stringify({
    ...{ blocks, panes, frames, lights: LIGHTS },
    ...{ posts: POSTS, vents: VENTS },
  }),
);
console.log(`${blocks.length} blocs, ${LIGHTS.length} lumières`);
