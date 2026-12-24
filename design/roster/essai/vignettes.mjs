/**
 * Images des pièces pour l'écran de création : src/assets/parts/<corps>/<piece>.vignette.webp
 *   node design/roster/essai/vignettes.mjs <corps> [piece ...]
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ouvrir } from "./banc.mjs";

const [body = "femme", ...wanted] = process.argv.slice(2);
const out = join(dirname(fileURLToPath(import.meta.url)), "../../../src/assets/parts", body);
await ouvrir(body, async ({ run }) => {
  for (const id of wanted.length ? wanted : await run("essai.ids()")) {
    const image = Buffer.from((await run(`essai.portrait(${JSON.stringify(id)}, 160)`)).split(",")[1], "base64");
    writeFileSync(join(out, `${id}.vignette.webp`), image);
    console.log("VIGNETTE", id, (image.length / 1024).toFixed(1), "Ko");
  }
});
