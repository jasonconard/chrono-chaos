/**
 * La tour (sim/tower-shell.ts et tower-fittings.ts) pour Blender : design/tower/blocks.json.
 * Et ce qu'on voit de chaque endroit : src/assets/tower/sight.json, qui dit au rendu
 * quels morceaux du décor dessiner (render/tower-view.ts). `--sight` pour ce second calcul.
 */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const contents = `
export * from "./src/app/sim/tower-shell";
export * from "./src/app/sim/tower-fittings";
export { CHUNKS, chunkOf, SIGHT } from "./src/app/render/tower-chunks";
export { castRay } from "./src/app/sim/ray";
`;
const { outputFiles } = await build({
  stdin: { contents, resolveDir: process.cwd(), loader: "ts" },
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const tower = await import(`data:text/javascript;base64,${code}`);
const { SHELL, FITTED, FITTINGS, LAMPS, PROPS, PANES, OPENINGS } = tower;
writeFileSync(
  "design/tower/blocks.json",
  JSON.stringify({
    ...{ shell: SHELL, fitted: FITTED, fittings: FITTINGS, lamps: LAMPS },
    ...{ props: PROPS, panes: PANES, openings: OPENINGS },
  }),
);
console.log(
  `${SHELL.length + FITTED.length} blocs, ${FITTINGS.length} meubles`,
);

if (process.argv.includes("--sight")) {
  const { CHUNKS, SIGHT, chunkOf, castRay } = tower;
  const { floors, wide, deep, x0, z0 } = SIGHT;
  // (seuls les murs cachent : un meuble laisse toujours voir autour)
  const walls = SHELL.filter(({ open }) => !open);
  const rays = 1600;
  const seen = new Int32Array(floors.length * wide * deep);
  for (let f = 0; f < floors.length; f++) {
    for (let j = 0; j < deep; j++) {
      for (let i = 0; i < wide; i++) {
        const cell = (f * deep + j) * wide + i;
        for (let n = 0; n < rays; n++) {
          // (réparties sur la sphère, depuis un point tiré dans la case)
          const dy = 1 - (2 * (n + 0.5)) / rays;
          const flat = Math.sqrt(1 - dy * dy);
          const a = n * 2.39996 + cell;
          const x = x0 + i + ((n * 0.618) % 1);
          const y = floors[f] + 0.5 + ((n * 0.755) % 1) * 2.4;
          const z = z0 + j + ((n * 0.57) % 1);
          const [dx, dz] = [Math.cos(a) * flat, Math.sin(a) * flat];
          const hit = castRay({ x, y, z, dx, dy, dz }, walls, [], 60);
          if (hit) {
            const at = hit.t - 0.02;
            const k = chunkOf(x + dx * at, y + dy * at, z + dz * at);
            seen[cell] |= 1 << k;
          }
        }
      }
    }
  }
  // Deux pas de plus de chaque côté : ce qui manque aux rayons, et ce qu'on verra en avançant
  const grown = seen.map((_, cell) => {
    const f = Math.floor(cell / (wide * deep));
    const j = Math.floor(cell / wide) % deep;
    const i = cell % wide;
    let all = 0;
    for (let b = Math.max(0, j - 2); b <= Math.min(deep - 1, j + 2); b++) {
      for (let a = Math.max(0, i - 2); a <= Math.min(wide - 1, i + 2); a++) {
        all |= seen[(f * deep + b) * wide + a];
      }
    }
    return all;
  });
  writeFileSync("src/assets/tower/sight.json", JSON.stringify([...grown]));
  const count = (v) => v.toString(2).replace(/0/g, "").length;
  const mean = grown.reduce((sum, v) => sum + count(v), 0) / grown.length;
  console.log(`${mean.toFixed(1)} morceaux vus en moyenne, sur ${CHUNKS}`);
}
