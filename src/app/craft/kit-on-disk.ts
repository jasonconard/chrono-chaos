// @ts-expect-error (les types de Node ne sont pas installés)
import { readFileSync } from "node:fs";

/** Pour les tests : les kits et leurs bâtiments, bout à bout, comme le jeu les charge */
export function kitOnDisk(): ArrayBuffer {
  const files = [
    "western",
    "western-houses",
    "tower",
    "castle",
    "manor",
    "alley",
    "planet",
    "karaoke",
  ].map((name) => readFileSync(`src/assets/kit/${name}.glb`) as Uint8Array);
  const whole = new Uint8Array(
    files.reduce((sum, { length }) => sum + length, 0),
  );
  files.reduce((at, file) => (whole.set(file, at), at + file.length), 0);
  return whole.buffer;
}
