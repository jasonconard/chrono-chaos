/**
 * Les huit bâtiments de Trou-les-Mouches pour l'éditeur de cartes, tirés du dessin de la
 * ville par Blender, en arrière-plan (design/kit/houses.py) :
 * - src/assets/kit/western-houses.glb, leurs murs, au format du kit ;
 * - src/app/craft/house-pictures.ts, leurs affiches peintes ;
 * - src/app/craft/house-things.ts, leurs meubles, leurs pièces et leur poids ;
 * - src/assets/editor/batiments/<id>.webp, leurs vignettes.
 * À relancer quand la ville, ses blocs (src/app/sim/town-houses.ts) ou le kit changent.
 *
 *     node tools/houses.mjs [dossier]    (dossier : garde aussi les grandes images)
 */
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { format } from "prettier";
import { PIECES } from "../design/kit/pieces.mjs";

const BLENDER =
  process.env.BLENDER ?? "/Applications/Blender.app/Contents/MacOS/Blender";
const KIT = "src/assets/kit";
const LIST = "src/app/craft/house-things.ts";
const OUT = "src/assets/editor/batiments";
/** Une vignette (px) */
const [WIDE, HIGH] = [160, 90];
const STOREY = 3.8;

const source = `
export { TOWN_HOUSES } from "./src/app/sim/town-houses";
export { HOUSES } from "./src/app/craft/house-list";
`;
const { outputFiles } = await build({
  stdin: { contents: source, resolveDir: process.cwd(), loader: "ts" },
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { TOWN_HOUSES, HOUSES } = await import(
  `data:text/javascript;base64,${code}`
);

const kept = process.argv[2];
const work = kept ?? mkdtempSync(join(tmpdir(), "batiments-"));
mkdirSync(work, { recursive: true });
mkdirSync(OUT, { recursive: true });
const run = (script, ...args) =>
  execFileSync(
    BLENDER,
    [
      ...["-b", "--factory-startup", "--python-exit-code", "1"],
      ...["-P", script, "--", ...args],
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );

// Chaque bâtiment à sa place dans la ville : le coin de son emprise, et ses blocs
const corners = new Map();
const houses = HOUSES.map((spec) => {
  const { id, w, d, levels, front, blocks } = spec;
  const { shell } = TOWN_HOUSES[id];
  const [here, there] = [blocks[0].min, shell[0].min];
  const corner = [there[0] - here[0], there[2] - here[2]];
  corners.set(id, corner);
  const walls = spec.walls.map(({ level, side, block }) => {
    const { min, max } = shell[block];
    return { level, side, min: [min[0], min[2]], max: [max[0], max[2]] };
  });
  return { id, w, d, levels, front, corner, walls, blocks: shell };
});
const spec = join(work, "batiments.json");
const told = join(work, "meubles.json");
writeFileSync(spec, JSON.stringify({ pieces: PIECES, houses }));
run("design/kit/houses.py", spec, `${KIT}/western-houses.glb`, told);

const { things, triangles: drawn } = JSON.parse(readFileSync(told, "utf8"));
const file = readFileSync(`${KIT}/western-houses.glb`);
const head = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));
const triangles = Object.fromEntries(HOUSES.map(({ id }) => [id, {}]));
for (const { name, mesh } of head.nodes) {
  triangles[name.split(".")[0]][name] = head.meshes[mesh].primitives.reduce(
    (sum, { indices }) => sum + head.accessors[indices].count / 3,
    0,
  );
}
for (const [name, count] of Object.values(drawn).flatMap(Object.entries)) {
  const [id] = name.split(".");
  if (triangles[id][name] !== count) {
    throw new Error(`${name} : ${count - triangles[id][name]} faces perdues`);
  }
}
const near = (v) => Math.round(v * 1000) / 1000 + 0;
const rows = HOUSES.map(({ id, levels }) => {
  const [x0, z0] = corners.get(id);
  const list = things[id].map(({ piece, x, y, z, turn, scale }) => {
    const level = levels > 1 && y > STOREY - 0.05 ? 1 : 0;
    const up = near(y - level * STOREY);
    return {
      ...{ piece, x: near(x - x0), z: near(z - z0) },
      ...(level && { level }),
      ...(up && { y: up }),
      ...(turn && { turn }),
      ...(scale !== 1 && { scale }),
    };
  });
  const weights = Object.values(triangles[id]);
  return [
    id,
    {
      pieces: Object.keys(triangles[id]).map((name) => name.slice(id.length)),
      triangles: weights.reduce((sum, count) => sum + count, 0),
      things: list,
    },
  ];
});
const text = `// Fichier écrit par tools/houses.mjs : ne pas le modifier à la main.

import type { Thing } from "./blueprint";

/** Ce que le dessin d'un bâtiment donne */
interface Drawn {
  /** Ses pièces dans le kit, sans leur nom : un étage, puis un mur, et enfin le toit */
  readonly pieces: readonly string[];
  /** Leur poids, sans les meubles */
  readonly triangles: number;
  /** Ses meubles, en mètres depuis le coin de son emprise */
  readonly things: readonly Thing[];
}

export const HOUSE_THINGS: Readonly<Record<string, Drawn>> = ${JSON.stringify(Object.fromEntries(rows))};
`;
writeFileSync(LIST, await format(text, { parser: "typescript" }));
execFileSync("node", ["tools/house-pictures.mjs"], { stdio: "inherit" });

run("design/kit/house-views.py", spec, told, KIT, work, `${2 * WIDE}`);
for (const { id } of HOUSES) {
  execFileSync("cwebp", [
    ...["-quiet", "-q", "82", "-resize", `${WIDE}`, `${HIGH}`],
    ...[join(work, `${id}.png`), "-o", join(OUT, `${id}.webp`)],
  ]);
}
if (!kept) {
  rmSync(work, { recursive: true });
}
console.log(
  rows
    .map(([id, one]) => `${id} : ${one.triangles} triangles de murs`)
    .join("\n"),
);
