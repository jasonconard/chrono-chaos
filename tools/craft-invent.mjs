/**
 * Tire des cartes au hasard sans navigateur, et dit ce qui ne va pas : défauts du premier
 * tirage et défauts qui restent, poids, durées. Avec une graine, montre la carte.
 *
 *     node tools/craft-invent.mjs [forme] [taille] [combien]     (20 cartes de chaque sorte)
 *     node tools/craft-invent.mjs rue 40 finies     (après les retirages : aucun défaut)
 *     node tools/craft-invent.mjs rue 40 graine=12
 *     node tools/craft-invent.mjs rue 40 sol=béton     (terre, neige, herbe, sable, bitume…) ; sur la neige, un château
 *     node tools/craft-invent.mjs rue 40 30 herbe     (pareil, sans « sol= » : sur l’herbe, une villa ; sur le bitume,
 *                                                     Bourbon Alley ; sur le sable, la Planète K ; sur l’asphalte, Tokyo)
 *     node tools/craft-invent.mjs rue 40 graine=12 vers=/tmp/carte.json     (finie, enregistrée)
 */
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { KIT_NAMES } from "./kit-names.mjs";

const { outputFiles } = await build({
  stdin: {
    contents: `
export * from "./src/app/craft/invent";
export { Dice } from "./src/app/craft/invent/dice";
export { weightOf } from "./src/app/craft/invent/weight";
export { inspect } from "./src/app/craft/check";
export { conflictOf } from "./src/app/craft/conflicts";
export { Lattice } from "./src/app/craft/lattice";
export { placePieces } from "./src/app/craft/place-pieces";
export { buildRoom } from "./src/app/craft/build-room";
export { readKit } from "./src/app/craft/kit";
export { weld } from "./src/app/craft/weld";
`,
    ...{ resolveDir: process.cwd(), loader: "ts" },
  },
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const craft = await import(`data:text/javascript;base64,${code}`);

const NAMES = {
  ...{ duel: "duel", arène: "arena", rue: "street", bâtiment: "building" },
  vallée: "valley",
};
const SOILS = {
  ...{ terre: "town", neige: "castle", béton: "tower", bitume: "alley" },
  ...{ sable: "planet", mousse: "manor", herbe: "manor" },
  asphalte: "karaoke",
};
const words = process.argv.slice(2);
const after = (key) =>
  words.find((one) => one.startsWith(`${key}=`))?.slice(key.length + 1);
/** `sol=herbe`, `herbe` tout court, ou le nom de l'univers */
const ground = [after("sol"), ...words].find(
  (one) => SOILS[one] || Object.values(SOILS).includes(one),
);
const soil = SOILS[ground] ?? ground ?? "town";
const seed = Number(after("graine") ?? NaN);
const shape = words
  .map((one) => NAMES[one] ?? one)
  .find((one) => craft.SHAPES.includes(one));
const sizes = words.filter((one) => /^\d+$/.test(one)).map(Number);
const extent = sizes.find((one) => craft.EXTENTS.includes(one));
const count = sizes.find((one) => one !== extent) ?? 20;

const files = KIT_NAMES.map((name) =>
  readFileSync(`src/assets/kit/${name}.glb`),
);
const kit = craft.readKit(new Uint8Array(Buffer.concat(files)).buffer);
const trianglesOf = (plan) =>
  craft
    .weld(craft.placePieces(new craft.Lattice(plan)), kit)
    .reduce((sum, { index }) => sum + index.length / 3, 0);

/** La carte vue de dessus, étage par étage */
function show(plan) {
  const lattice = new craft.Lattice(plan);
  const { x, z, w, d } = lattice.bounds;
  const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (let level = lattice.low; level <= lattice.high; level++) {
    console.log(`étage ${level}`);
    for (let j = z; j < z + d; j++) {
      let row = "";
      for (let i = x; i < x + w; i++) {
        const home = lattice.homeAt(level, i, j);
        const cell = lattice.cell(level, i, j);
        const spot = (list = []) =>
          list.some(
            (one) =>
              (one.level ?? 0) === level &&
              Math.floor(one.x) === i &&
              Math.floor(one.z) === j,
          );
        row += spot(plan.spawns)
          ? "@"
          : spot(plan.arms)
            ? "!"
            : home === null
              ? " "
              : home === -1
                ? lattice.relief.depth(i, j) > 0
                  ? "~"
                  : lattice.relief.heightAt(i + 0.5, j + 0.5) !== 0
                    ? "^"
                    : spot(plan.things)
                      ? ","
                      : "."
                : home < -1
                  ? "#"
                  : cell?.floor
                    ? letters[home % 52]
                    : "/";
      }
      console.log(row);
    }
  }
}

if (!Number.isNaN(seed)) {
  const file = after("vers");
  const wish = { shape, extent, soil };
  const plan = file
    ? craft.invent(wish, seed)
    : craft.drawn(wish, new craft.Dice(seed));
  if (file) writeFileSync(file, JSON.stringify(plan));
  show(plan);
  console.log(
    plan.name,
    `${plan.halls.length} salles, ${plan.things.length} objets`,
    craft.inspect(plan).faults,
  );
  process.exit();
}

for (const one of shape ? [shape] : craft.SHAPES) {
  for (const size of extent ? [extent] : craft.EXTENTS) {
    const kinds = new Map();
    let [sound, drawing, checking] = [0, 0, 0];
    const [weights, guesses, bad] = [[], [], []];
    for (let k = 1; k <= count; k++) {
      const from = performance.now();
      let plan;
      try {
        const wish = { shape: one, extent: size, soil };
        plan = words.includes("finies")
          ? craft.invent(wish, k)
          : craft.drawn(wish, new craft.Dice(k));
      } catch (error) {
        kinds.set(error.message, (kinds.get(error.message) ?? 0) + 1);
        bad.push(k);
        continue;
      }
      drawing += performance.now() - from;
      const then = performance.now();
      const { faults } = craft.inspect(plan);
      checking += performance.now() - then;
      const clash = craft.conflictOf(plan);
      const all = [
        ...faults.map(({ kind }) => kind),
        ...(clash ? [clash] : []),
      ];
      all.forEach((kind) => kinds.set(kind, (kinds.get(kind) ?? 0) + 1));
      if (all.length === 0) sound++;
      else bad.push(k);
      if (k % 4 === 1) {
        weights.push(trianglesOf(plan));
        guesses.push(craft.weightOf(plan));
      }
    }
    const thousands = (list) =>
      `${Math.round(Math.min(...list) / 1000)} à ${Math.round(Math.max(...list) / 1000)} k`;
    console.log(
      `${one} ${size} : ${sound}/${count} sans défaut,`,
      `${Math.round(drawing / count)} + ${Math.round(checking / count)} ms,`,
      `${thousands(weights)} triangles (estimés ${thousands(guesses)})`,
      [...kinds].map(([kind, n]) => `${kind} ${n}`).join(", "),
      bad.length ? `— graines ${bad.slice(0, 12).join(" ")}` : "",
    );
  }
}
