/**
 * Les vignettes des lots (src/app/craft/lot-list.ts), dessinées avec les objets du kit par
 * Blender, en arrière-plan : src/assets/editor/lots/<id>.webp. À relancer quand un lot change.
 *
 *     node tools/lot-vignettes.mjs [dossier]    (dossier : garde aussi les grandes images)
 */
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BLENDER =
  process.env.BLENDER ?? "/Applications/Blender.app/Contents/MacOS/Blender";
const OUT = "src/assets/editor/lots";
/** Comme les vignettes des objets (px) */
const SIZE = 128;

const { outputFiles } = await build({
  entryPoints: ["src/app/craft/lot-list.ts"],
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { LOTS } = await import(`data:text/javascript;base64,${code}`);

const kept = process.argv[2];
const work = kept ?? mkdtempSync(join(tmpdir(), "lots-"));
mkdirSync(work, { recursive: true });
mkdirSync(OUT, { recursive: true });
const list = join(work, "lots.json");
writeFileSync(list, JSON.stringify(LOTS));
execFileSync(
  BLENDER,
  [
    ...["-b", "--factory-startup", "--python-exit-code", "1"],
    ...["-P", "design/kit/lots.py"],
    ...["--", list, work, "512"],
  ],
  { stdio: ["ignore", "ignore", "inherit"] },
);
for (const { id } of LOTS) {
  execFileSync("cwebp", [
    ...["-quiet", "-q", "82", "-resize", `${SIZE}`, `${SIZE}`],
    ...[join(work, `${id}.png`), "-o", join(OUT, `${id}.webp`)],
  ]);
}
if (!kept) {
  rmSync(work, { recursive: true });
}
console.log(`${LOTS.length} vignettes dans ${OUT}`);
