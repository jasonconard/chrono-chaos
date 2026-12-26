/**
 * Les bêtes à poser (src/assets/kit/vie.glb), et les vignettes de tous les figurants de
 * l'éditeur : src/assets/editor/objets/vie/<nom>.webp. Les bêtes sont dessinées par Blender,
 * en arrière-plan ; les gens sont pris dans leur image de l'écran de choix.
 *
 *     node tools/extra-vignettes.mjs [dossier]
 *
 * `dossier` : garde aussi les grandes images des bêtes.
 */
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BLENDER =
  process.env.BLENDER ?? "/Applications/Blender.app/Contents/MacOS/Blender";
const OUT = "src/assets/editor/objets/vie";
/** Comme les vignettes des objets (px) */
const SIZE = 128;
/** Une image de la troupe : sa largeur, et la hauteur qu'on en garde, de la tête à la taille (px) */
const [WIDE, BUST] = [240, 200];

const { outputFiles } = await build({
  entryPoints: ["src/app/craft/extras.ts"],
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { BEASTS, PEOPLE } = await import(`data:text/javascript;base64,${code}`);

const work = process.argv[2] ?? mkdtempSync(join(tmpdir(), "vie-"));
mkdirSync(work, { recursive: true });
mkdirSync(OUT, { recursive: true });
execFileSync(
  BLENDER,
  [
    ...["-b", "--factory-startup", "--python-exit-code", "1"],
    ...["-P", "design/kit/vie.py", "--", "images", work],
  ],
  { stdio: ["ignore", "ignore", "inherit"] },
);
const webp = (name, from, ...how) =>
  execFileSync("cwebp", [
    ...["-quiet", "-q", "82", ...how, "-resize", `${SIZE}`, `${SIZE}`],
    ...[from, "-o", join(OUT, `${name}.webp`)],
  ]);
for (const name of BEASTS) {
  webp(name, join(work, `${name}.png`));
}
for (const name of PEOPLE) {
  const from = `src/assets/menu/cast/${name}.webp`;
  const top = Math.max(0, headOf(from) - 6);
  const side = (WIDE - BUST) / 2;
  webp(name, from, "-crop", `${side}`, `${top}`, `${BUST}`, `${BUST}`);
}
if (!process.argv[2]) {
  rmSync(work, { recursive: true });
}
console.log(`${BEASTS.length + PEOPLE.length} vignettes dans ${OUT}`);

/** La première ligne où il y a quelque chose */
function headOf(file) {
  const image = execFileSync("dwebp", ["-quiet", "-pam", file, "-o", "-"], {
    maxBuffer: 1e8,
  });
  const end = image.indexOf("ENDHDR\n") + 7;
  for (let k = end; k + 3 < image.length; k += 4) {
    if (image[k + 3] > 60) {
      return Math.floor((k - end) / 4 / WIDE);
    }
  }
  throw new Error(`Image vide : ${file}`);
}
