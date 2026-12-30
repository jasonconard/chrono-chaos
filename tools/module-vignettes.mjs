/**
 * Les images des salles de l'éditeur (src/app/craft/modules*.ts), avec leurs vrais murs et
 * leurs meubles : src/assets/editor/<id>.webp. À relancer quand une salle ou un kit change.
 *
 *     node tools/module-vignettes.mjs tower/ [dossier]
 *
 * Le premier mot : seulement les salles dont l'identifiant commence ainsi. Le dossier garde
 * aussi les grandes images. Blender dessine en arrière-plan.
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
import { dirname, join, resolve } from "node:path";
import { KIT_NAMES } from "./kit-names.mjs";

const BLENDER =
  process.env.BLENDER ?? "/Applications/Blender.app/Contents/MacOS/Blender";
const OUT = "src/assets/editor";
const [begin = "", kept] = process.argv.slice(2);

const files = ["modules", "model", "kit", "stamp"];
const { outputFiles } = await build({
  stdin: {
    contents: files
      .map((name) => `export * from "./src/app/craft/${name}";`)
      .join("\n"),
    ...{ resolveDir: process.cwd(), loader: "ts" },
  },
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const craft = await import(`data:text/javascript;base64,${code}`);
const glbs = KIT_NAMES.map((name) =>
  readFileSync(`src/assets/kit/${name}.glb`),
);
const kit = craft.readKit(new Uint8Array(Buffer.concat(glbs)).buffer);
/** Les fichiers des planches, univers par univers */
const SHEETS = { town: "western" };
/** Ce qu'on voit autour d'une salle (m) */
const EDGE = 1.05;
/** Où montrer un escalier */
const FLOORS = {
  "": "saloon",
  tower: "tower/office",
  castle: "castle/keep",
  manor: "manor/hall",
  alley: "alley/flat",
  planet: "planet/bunker",
  karaoke: "karaoke/arcade",
};

/** Celles qu'on reconnaît à leur terrasse : on la montre, avec ses créneaux */
const TOPS = [
  ...[
    "castle/guet",
    "castle/porche",
    "castle/rempart",
    "alley/ruelle",
    "karaoke/ruelle",
  ],
  "planet/tranchee",
];

const work = kept ?? mkdtempSync(join(tmpdir(), "salles-"));
mkdirSync(work, { recursive: true });
const wanted = craft.MODULES.filter(({ id }) => id.startsWith(begin));
const jobs = wanted.map(({ id, stamp }) => {
  // Un terrain autour, que l'image ne montre pas : une porte n'y est pas murée
  const [w, d] = [stamp.w + 16, stamp.d + 16];
  const era = id.includes("/") ? id.slice(0, id.indexOf("/")) : "";
  /** Un escalier seul prend l'allure de la salle où il est : un palier nu */
  const bare = { n: "none", s: "none", e: "none", w: "none" };
  const pad = { x: -6, z: -6, w: 14, d: 18, dress: FLOORS[era], walls: bare };
  const plan = {
    ...{ version: 1, name: id, spawns: [], arms: [] },
    ...{ ground: { x: -8, z: -8, w, d } },
    ...{ edges: { n: "void", s: "void", e: "void", w: "void" } },
    // (là, le vide n’a pas de falaise)
    mood: { horizon: "tower" },
    ...{ halls: stamp.halls.length ? stamp.halls : [pad] },
    ...{ flights: stamp.flights, things: stamp.things },
    ...{ gadgets: stamp.gadgets, wires: stamp.wires, signs: stamp.signs },
  };
  const level = Math.max(0, ...stamp.halls.map((one) => one.level ?? 0));
  const { zones, layout, fixtures, shift } = craft.modelOf(plan, kit, {
    ...{ level, roofs: TOPS.includes(id) },
  });
  const [places, uvs, colors, index] = [[], [], [], []];
  for (const zone of zones) {
    const first = places.length / 3;
    places.push(...zone.places);
    uvs.push(...Array.from(zone.uvs, (v) => v / 65535));
    colors.push(...Array.from(zone.colors, (v) => v / 255));
    const kept = (v) => {
      const [x, z] = [zone.places[3 * v], zone.places[3 * v + 2]];
      return (
        Math.abs(x - shift[0] - stamp.w / 2) < stamp.w / 2 + EDGE &&
        Math.abs(z - shift[1] - stamp.d / 2) < stamp.d / 2 + EDGE
      );
    };
    for (let k = 0; k < zone.index.length; k += 3) {
      const three = [...zone.index.subarray(k, k + 3)];
      if (three.every(kept)) {
        index.push(...three.map((v) => v + first));
      }
    }
  }
  const decks = (fixtures?.works.movers ?? [])
    .filter(({ kind }) => kind === "platform")
    .map(({ min, max }) => [min, max]);
  const name = id.replaceAll("/", "_");
  return {
    ...{ id, name, places, uvs, colors, index, decks },
    size: [layout.wide, layout.high],
    sheets: layout.eras.map((era) => ({
      file: resolve(`src/assets/kit/${SHEETS[era] ?? era}.webp`),
      at: layout.at[era],
    })),
  };
});
const list = join(work, "salles.json");
writeFileSync(list, JSON.stringify(jobs));
execFileSync(
  BLENDER,
  [
    ...["-b", "--factory-startup", "--python-exit-code", "1"],
    ...["-P", "design/kit/modules.py", "--", list, work],
  ],
  { stdio: ["ignore", "ignore", "inherit"] },
);
for (const { id, name } of jobs) {
  mkdirSync(dirname(join(OUT, id)), { recursive: true });
  execFileSync("cwebp", [
    ...["-quiet", "-q", "82", "-resize", "192", "144"],
    ...[join(work, `${name}.png`), "-o", join(OUT, `${id}.webp`)],
  ]);
}
if (!kept) {
  rmSync(work, { recursive: true });
}
console.log(`${jobs.length} images dans ${OUT}`);
