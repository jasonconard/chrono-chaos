// Refait les icônes de l'app Android et de la PWA d'après le logo.
//   npm run icons      (il faut uv)
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
  new URL("../design/logo/icon.py", import.meta.url),
);
const libs = ["--no-project", "--with", "pillow", "--with", "scipy"];
const { status } = spawnSync("uv", ["run", ...libs, "python", script], {
  stdio: "inherit",
});
process.exit(status ?? 1);
