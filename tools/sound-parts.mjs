import { execFileSync, spawnSync } from "node:child_process";

/** Durée d'un fichier audio (s) */
export const lengthOf = (file) =>
  Number(
    execFileSync("ffprobe", [
      ...["-v", "error", "-show_entries", "format=duration"],
      ...["-of", "csv=p=0", file],
    ]),
  );

/** Les passages sonores d'une prise : [début, fin] en secondes */
export function partsOf(file, shortest = 0.08) {
  const total = lengthOf(file);
  const { stderr } = spawnSync("ffmpeg", [
    ...["-hide_banner", "-i", file, "-af", "silencedetect=noise=-35dB:d=0.15"],
    ...["-f", "null", "-"],
  ]);
  const list = [];
  let from = 0;
  const add = (to) => {
    if (to - from > shortest) {
      list.push([Math.max(0, from - 0.02), Math.min(total, to + 0.06)]);
    }
  };
  let silent = false;
  for (const [, edge, at] of String(stderr).matchAll(
    /silence_(start|end): ([\d.]+)/g,
  )) {
    silent = edge === "start";
    if (silent) {
      add(Number(at));
    } else {
      from = Number(at);
    }
  }
  if (!silent) {
    add(total);
  }
  return list;
}
