/**
 * Fait jouer les bots seuls sur une carte, et dit où ils vont, s'ils restent coincés, et
 * ce que coûte un pas de simulation. Une carte officielle se mesure de la même façon.
 *
 *     node tools/craft-bots.mjs moyenne town     (5 parties de 3 min chacune)
 *     node tools/craft-bots.mjs copie-town       (une carte du jeu, refaite en modules)
 *     node tools/craft-bots.mjs valley-40-3      (forme, taille, graine : 2 parties)
 */
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents: `
export { SAMPLES } from "./src/app/craft/samples";
export { COPIES } from "./src/app/craft/copies";
export { SHAPES, invent } from "./src/app/craft/invent";
export { houseVolume } from "./src/app/craft/house-list";
export { Lattice } from "./src/app/craft/lattice";
export { buildRoom, shiftOf } from "./src/app/craft/build-room";
export { ARENAS } from "./src/app/sim/arenas";
export { createWorld, stepWorld } from "./src/app/sim/world";
export { navIn } from "./src/app/sim/nav-in";
`,
    ...{ resolveDir: process.cwd(), loader: "ts" },
  },
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const sim = await import(`data:text/javascript;base64,${code}`);

const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const TROUPE = [
  ...["cowboy", "rosa", "rascasse", "noel", "alba", "juno", "cowboy", "rosa"],
];
const [SECONDS, NEAR] = [180, 1.5];
const percent = (part, all) => `${Math.round((1000 * part) / all) / 10} %`;

for (const id of process.argv.slice(2)) {
  const [shape, extent, seed, soil = "town"] = id.split("-");
  const drawn = sim.SHAPES.includes(shape);
  const plan = drawn
    ? sim.invent({ shape, extent: +extent, soil }, +seed)
    : shape === "copie"
      ? await sim.COPIES[extent]()
      : sim.SAMPLES[id];
  const games = drawn ? 2 : 5;
  const room = plan ? sim.buildRoom(plan) : sim.ARENAS[id];
  const nav = sim.navIn(room);
  // Un carreau d'un mètre par endroit où l'on marche
  const spots = new Map();
  nav.eachCell((cell) => {
    const [x, y, z] = [nav.x(cell), nav.height(cell), nav.z(cell)];
    const key = `${Math.floor(x)},${Math.round(y)},${Math.floor(z)}`;
    if (!spots.has(key)) spots.set(key, { x, y, z, seen: 0 });
  });
  const tiles = new Map();
  for (const spot of spots.values()) {
    const key = `${Math.floor(spot.x / 4)},${Math.floor(spot.z / 4)}`;
    tiles.set(key, [...(tiles.get(key) ?? []), spot]);
  }
  let [alive, rooted, kills, spent, steps] = [0, 0, 0, 0, 0];
  const stuck = [];
  // Ceux qui tombent dans le vide ou se noient sans que personne ne les y ait poussés
  const alone = [];
  // Ce qu'ils font des mécanismes
  const used = {};
  for (let seed = 1; seed <= games; seed++) {
    const world = sim.createWorld(room, { bots: TROUPE, seed });
    world.me.safe = Infinity;
    const idle = world.fighters.map(() => 0);
    // (dix éliminations : la partie est finie, plus personne ne bouge)
    for (let s = 0; s < SECONDS && !world.match?.over; s++) {
      const before = world.fighters.map(({ body }) => ({ ...body }));
      const from = performance.now();
      for (let i = 0; i < 60; i++) {
        sim.stepWorld(world, still, 1 / 60, (event) => {
          if (["switch", "move", "warp", "fling"].includes(event.type)) {
            const name = `${event.type} ${event.at}`;
            used[name] = (used[name] ?? 0) + 1;
          }
          if (event.type === "plunge" && !event.by) {
            const { x, y, z } = event.who.body;
            alone.push([seed, event.wet ? "noyé" : "tombé", x, y, z]);
          }
        });
        if (i % 15 === 0) {
          const start = performance.now();
          for (const { body, alive, brain } of world.fighters) {
            if (!alive || !brain) continue;
            const [ci, cj] = [Math.floor(body.x / 4), Math.floor(body.z / 4)];
            for (let a = ci - 1; a <= ci + 1; a++)
              for (let b = cj - 1; b <= cj + 1; b++)
                for (const spot of tiles.get(`${a},${b}`) ?? [])
                  if (
                    Math.hypot(spot.x - body.x, spot.z - body.z) < NEAR &&
                    Math.abs(spot.y - body.y) < 1
                  )
                    spot.seen++;
          }
          spent -= performance.now() - start;
        }
      }
      spent += performance.now() - from;
      steps += 60;
      world.fighters.forEach(({ body, alive: up, brain }, i) => {
        if (!up || !brain) return;
        alive++;
        const { x, z } = before[i];
        const still = Math.hypot(body.x - x, body.z - z) < 0.05;
        // (assis à la tourelle, il ne bouge pas non plus)
        const seated = world.turret?.by === world.fighters[i];
        const calm = !brain.hideout && !brain.visible && !seated;
        if (still && calm) rooted++;
        idle[i] = still && calm ? idle[i] + 1 : 0;
        if (idle[i] === 6) stuck.push([seed, body.x, body.y, body.z]);
      });
    }
    kills += world.fighters.reduce((sum, f) => sum + f.kills, 0);
  }
  const all = [...spots.values()];
  const seen = all.filter(({ seen }) => seen);
  console.log(
    `${id} : ${room.blocks.length} blocs, ${percent(seen.length, all.length)} des ${all.length} carreaux visités,`,
    `immobiles ${percent(rooted, alive)} du temps, ${stuck.length} coincés plus de 6 s,`,
    `${alone.length} tombés ou noyés d'eux-mêmes,`,
    `${kills} éliminations, ${(spent / steps).toFixed(3)} ms par pas`,
  );
  const list = Object.entries(used).map(([name, n]) => `${name} : ${n}`);
  if (list.length) console.log("  mécanismes :", list.sort().join(", "));
  stuck.slice(0, 6).forEach((where) => console.log("  coincé", where));
  alone.slice(0, 6).forEach((where) => console.log("  perdu", where));
  if (plan) {
    // Salle par salle : la part de ses carreaux où un bot est passé
    const lattice = new sim.Lattice(plan);
    const [dx, dz] = sim.shiftOf(lattice);
    const homes = (plan.houses ?? []).flatMap((house) => {
      const { tall, ...home } = sim.houseVolume(house);
      return Array.from({ length: tall }, (_, level) => ({
        ...{ ...home, level, dress: house.id },
      }));
    });
    const rooms = [...plan.halls, ...homes];
    const shy = rooms.flatMap(({ x, z, w, d, level = 0, dress }) => {
      const own = all.filter(
        (spot) =>
          Math.abs(spot.y - level * 3.8) < 0.5 &&
          spot.x - dx > x &&
          spot.x - dx < x + w &&
          spot.z - dz > z &&
          spot.z - dz < z + d,
      );
      const been = own.filter(({ seen }) => seen).length;
      return been < own.length * 0.75
        ? [`${dress} ${x},${z} étage ${level} : ${percent(been, own.length)}`]
        : [];
    });
    console.log("  salles peu visitées :", shy.join(" ; ") || "aucune");
  }
}
