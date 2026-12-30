/**
 * Où un joueur peut se tenir dans chaque carte, d'après le chemin des bots :
 * design/<carte>/walk.json, pour le contrôle du décor traversable (audit.py).
 */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const contents = `
import { Nav } from "./src/app/sim/nav";
import { TOWN } from "./src/app/sim/town";
import { CASTLE } from "./src/app/sim/castle";
import { TOWER } from "./src/app/sim/tower";
import { ALLEY } from "./src/app/sim/alley";
import { PLANET } from "./src/app/sim/planet";
import { MANOR } from "./src/app/sim/manor";
import { KARAOKE } from "./src/app/sim/karaoke";
export const spots = ({ blocks, leap }) => {
  const nav = new Nav(blocks, leap);
  const all = [];
  nav.eachCell((c) => all.push([nav.x(c), nav.height(c), nav.z(c)]));
  return all.map((spot) => spot.map((v) => Number(v.toFixed(2))));
};
export const maps = {
  ...{ town: TOWN, castle: CASTLE, tower: TOWER, alley: ALLEY },
  ...{ planet: PLANET, manor: MANOR, karaoke: KARAOKE },
};
`;
const { outputFiles } = await build({
  stdin: { contents, resolveDir: process.cwd(), loader: "ts" },
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { maps, spots } = await import(`data:text/javascript;base64,${code}`);
for (const [name, room] of Object.entries(maps)) {
  const all = spots(room);
  writeFileSync(`design/${name}/walk.json`, JSON.stringify(all));
  console.log(`${name} : ${all.length} endroits`);
}
