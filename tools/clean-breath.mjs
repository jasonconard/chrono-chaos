/**
 * Nettoie le souffle de femme B (Freesound 235586) : clic du début, bruits de main de
 * la fin, ronflement, sifflements fixes et bruit de fond.
 *   node tools/clean-breath.mjs      (il faut ffmpeg)
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(
  new URL("../design/sounds/freesound/", import.meta.url),
);
/** Sifflements mesurés dans les silences (Hz) */
const HUMS = [818, 2918, 5776, 5954];

const filters = [
  // (le clic est à 0,36 s ; la main touche le micro à partir de 6 s)
  "atrim=0.385:5.6,asetpts=PTS-STARTPTS",
  "highpass=f=170,highpass=f=170",
  ...HUMS.map((f) => `bandreject=f=${f}:width_type=h:w=${40 + f / 60}`),
  "afftdn=nr=20:nf=-58",
  // (une des respirations est deux fois plus forte que les autres)
  "acompressor=threshold=-32dB:ratio=3:attack=4:release=90",
  "afade=t=in:d=0.02,afade=t=out:st=5.1:d=0.11,volume=14dB",
];
execFileSync("ffmpeg", [
  ...["-v", "error", "-y", "-i", `${dir}souffle-femme-235586.mp3`],
  ...["-af", filters.join(","), "-ac", "1", "-b:a", "160k"],
  `${dir}souffle-femme-235586-propre.mp3`,
]);
