/**
 * Contrôle les cartes d'essai faites de modules (src/app/craft/) sans navigateur :
 * chevauchements, places hors du sol, coins où les bots ne vont pas, poids et durées.
 * Puis « ville » : les huit bâtiments de Trou-les-Mouches, meublés, sur un grand terrain.
 *
 *     node tools/craft-check.mjs [carte]
 *     node tools/craft-check.mjs copie-town     (une carte du jeu, refaite en modules)
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { WANTED, kitSizes } from "./kit-sizes.mjs";
import { KIT_NAMES } from "./kit-names.mjs";

const source = `
export * from "./src/app/craft/samples";
export { COPIES } from "./src/app/craft/copies";
export * from "./src/app/craft/lattice";
export * from "./src/app/craft/build-room";
export * from "./src/app/craft/place-pieces";
export * from "./src/app/craft/kit";
export * from "./src/app/craft/weld";
export * from "./src/app/craft/bake";
export * from "./src/app/craft/lamps";
export * from "./src/app/craft/tracer";
export * from "./src/app/craft/pieces";
export * from "./src/app/craft/shapes";
export * from "./src/app/craft/sizes";
export * from "./src/app/craft/house-list";
export * from "./src/app/craft/house-things";
export { repairAll } from "./src/app/craft/repair";
export { navIn } from "./src/app/sim/nav-in";
`;
const { outputFiles } = await build({
  stdin: { contents: source, resolveDir: process.cwd(), loader: "ts" },
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const craft = await import(`data:text/javascript;base64,${code}`);
const { SAMPLES, Lattice, buildRoom, placePieces, readKit, weld, navIn } =
  craft;

const files = KIT_NAMES.map((name) =>
  readFileSync(`src/assets/kit/${name}.glb`),
);
const bytes = new Uint8Array(Buffer.concat(files)).buffer;
const timed = (what) => {
  if (process.env.TRACE) console.log(String(what).slice(0, 70));
  const from = performance.now();
  const value = what();
  return [value, Math.round((performance.now() - from) * 10) / 10];
};
const [kit, reading] = timed(() => readKit(bytes));
const odd = [
  ...WANTED.filter((piece) => !craft.PIECES.includes(piece)),
  ...craft.PIECES.filter((piece) => !WANTED.includes(piece) || !kit.has(piece)),
];
if (odd.length) {
  throw new Error(`Pièces en désaccord avec le kit : ${odd.join(", ")}`);
}
const sizes = kitSizes(craft.SHAPES);
const stale = WANTED.filter(
  (id) => JSON.stringify(sizes[id]) !== JSON.stringify(craft.SIZES[id]),
);
if (stale.length) {
  throw new Error(
    `Tailles à refaire (node tools/decor-shapes.mjs) : ${stale.join(", ")}`,
  );
}
for (const { id, pieces } of craft.HOUSES) {
  const names = [...kit.keys()].filter((name) => name.startsWith(`${id}.`));
  const weight = names
    .flatMap((name) => kit.get(name))
    .reduce((sum, { index }) => sum + index.length / 3, 0);
  const same =
    names.sort().join() ===
    pieces
      .map((one) => id + one)
      .sort()
      .join();
  if (!same || weight !== craft.HOUSE_THINGS[id].triangles) {
    throw new Error(`Bâtiment à refaire (node tools/houses.mjs) : ${id}`);
  }
}

/** Les huit bâtiments en deux rangées, chacun dans un sens, une rue au milieu */
function town() {
  const houses = [];
  for (const [row, z] of [0, 48].entries()) {
    let x = 4;
    craft.HOUSES.slice(4 * row, 4 * row + 4).forEach(({ id }, k) => {
      const house = { id, x, z: z + 8, ...(k > 0 && { turn: k }) };
      houses.push(house);
      x += craft.houseRect(house).w + 6;
    });
  }
  return craft.repairAll({
    ...{ version: 1, name: "Ville", halls: [], spawns: [], arms: [] },
    ...{ ground: { x: 0, z: 0, w: 80, d: 80 }, houses },
    things: houses.flatMap((house) => craft.housed(house).things),
  });
}
// (sauf dans la terre d'un relief : un mur s'y enfonce, et un objet posé en pente aussi)
const over = (a, b) =>
  a.soil === b.soil &&
  [0, 1, 2].every(
    (k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
  );

const copies = {};
for (const [id, read] of Object.entries(craft.COPIES)) {
  copies[`copie-${id}`] = await read();
}
const all = { ...SAMPLES, ...copies, ville: town() };
for (const [id, plan] of Object.entries(all)) {
  if (process.argv[2] && process.argv[2] !== id) continue;
  const lattice = new Lattice(plan);
  const [room, blocking] = timed(() => buildRoom(plan));
  const solid = room.blocks.filter(({ open }) => !open);
  let clashes = 0;
  solid.forEach((a, i) =>
    solid.slice(i + 1).forEach((b) => {
      if (over(a, b) && clashes++ < 5) {
        console.log("  chevauchement", a.min, a.max, a.look, "/", b.min, b.max);
      }
    }),
  );
  const [nav, paths] = timed(() => navIn(room));
  const spot = room.spawns[0];
  const [dx, dz] = craft.shiftOf(lattice);
  for (const goal of [...room.spawns, ...room.pickups, ...(room.kits ?? [])]) {
    const { x, y, z } = goal;
    const where = `${x - dx}, ${z - dz}, y ${y}`;
    if (!nav.walkable(x, z, y)) console.log("  hors du sol :", where);
    else if (!nav.path(spot, goal, [])) console.log("  inaccessible :", where);
    else if (!nav.path(goal, spot, [])) console.log("  sans retour :", where);
  }
  // Ce que les bots atteignent, case par case de la grille
  const { x, z, w, d } = lattice.bounds;
  let [floor, open] = [0, 0];
  for (let level = lattice.low; level <= lattice.high; level++) {
    const rows = [];
    for (let j = z; j < z + d; j++) {
      let row = "";
      for (let i = x; i < x + w; i++) {
        const cell = lattice.cell(level, i, j);
        const ok = [0.25, 0.75].some((a) =>
          [0.25, 0.75].some((b) =>
            nav.walkable(
              ...[i + a + dx, j + b + dz],
              level * 3.8 + (lattice.stepAt(level, i + a, j + b) ?? 0),
            ),
          ),
        );
        if (cell?.floor) {
          floor++;
          if (ok) open++;
        }
        row += !cell ? " " : !cell.floor ? "." : ok ? "o" : "#";
      }
      rows.push(row);
    }
    if (process.argv[2]) console.log(`étage ${level}\n${rows.join("\n")}`);
  }
  const [placed, placing] = timed(() => placePieces(lattice));
  const [zones, welding] = timed(() => weld(placed, kit));
  const tracer = new craft.Tracer(room.blocks);
  const [{ samples }, sampling] = timed(() => craft.samplesOf(zones, tracer));
  const lamps = craft.lampsOf(plan, craft.shiftOf(lattice));
  const n = samples.count;
  const sun = [-0.695, 0.535, 0.481];
  const [first, straight] = timed(() =>
    craft.direct(samples, tracer, lamps, sun, 0, n),
  );
  const [cache] = timed(() => craft.cacheOf(samples, first));
  const [, bouncing] = timed(() =>
    craft.bounce(samples, tracer, cache, first, 0, n),
  );
  const sum = (pick) => zones.reduce((n, zone) => n + pick(zone), 0);
  console.log(id, {
    json: JSON.stringify(plan).length,
    blocs: room.blocks.length,
    clashes,
    cases: `${open} / ${floor}`,
    pieces: placed.length,
    zones: zones.length,
    sommets: sum(({ count }) => count),
    triangles: sum(({ index }) => index.length / 3),
    lampes: lamps.length,
    points: `${n}, dont objets ${samples.coarse.reduce((a, b) => a + b, 0)}`,
    ms: { reading, blocking, paths, placing, welding, sampling },
    lumiere: { straight, bouncing },
  });
}
