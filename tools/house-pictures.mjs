/**
 * Où sont les affiches peintes sur les murs des bâtiments, lues dans leur modèle : l'aimant
 * de l'éditeur accroche à côté. Écrit src/app/craft/house-pictures.ts ; tools/houses.mjs le
 * lance, et src/app/craft/house-pictures.spec.ts dit s'il faut le relancer.
 *
 *     node tools/house-pictures.mjs
 */
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";

const source = `
export { readKit } from "./src/app/craft/kit";
export { picturesIn } from "./src/app/craft/pictures";
export { HOUSES } from "./src/app/craft/house-list";
`;
const { outputFiles } = await build({
  stdin: { contents: source, resolveDir: process.cwd(), loader: "ts" },
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { readKit, picturesIn, HOUSES } = await import(
  `data:text/javascript;base64,${code}`
);
const file = readFileSync("src/assets/kit/western-houses.glb");
const kit = readKit(
  file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
);
const all = Object.fromEntries(
  HOUSES.map(({ id }) => [id, picturesIn(kit, id)]),
);
const text = `// Fichier écrit par tools/house-pictures.mjs : ne pas le modifier à la main.

import type { Box } from "./shapes";

/** Les affiches peintes sur les murs d'un bâtiment, depuis le milieu de son emprise (m) */
export const HOUSE_PICTURES: Readonly<Record<string, readonly Box[]>> = ${JSON.stringify(all)};
`;
writeFileSync(
  "src/app/craft/house-pictures.ts",
  await format(text, { parser: "typescript" }),
);
