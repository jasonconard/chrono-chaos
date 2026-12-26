/**
 * Cherche les défauts d'assemblage des cartes d'essai : des rayons partent des yeux de
 * chaque case où l'on marche. Le premier triangle touché doit montrer son endroit (sinon
 * il y a un trou, ou une face retournée), et rien ne doit être confondu avec lui (sinon
 * les deux faces scintillent).
 *
 *     node tools/craft-holes.mjs moyenne
 *     node tools/craft-holes.mjs carte.json
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";

const files = [
  "samples",
  "lattice",
  "build-room",
  "place-pieces",
  "kit",
  "weld",
  "cliffs",
];
const { outputFiles } = await build({
  stdin: {
    contents: [
      ...files.map((name) => `export * from "./src/app/craft/${name}";`),
      `export { Nav } from "./src/app/sim/nav";`,
    ].join("\n"),
    ...{ resolveDir: process.cwd(), loader: "ts" },
  },
  ...{ bundle: true, write: false, format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const craft = await import(`data:text/javascript;base64,${code}`);
const glbs = ["western", "western-houses", "tower", "castle", "manor"].map(
  (name) => readFileSync(`src/assets/kit/${name}.glb`),
);
const kit = craft.readKit(new Uint8Array(Buffer.concat(glbs)).buffer);
const RAYS = Number(process.argv[3] ?? 24);
const CELL = 1;

/** Une carte d'essai, toutes, ou celle d'un fichier .json */
const wanted = process.argv[2] ?? "";
const plans = wanted.endsWith(".json")
  ? { [wanted]: JSON.parse(readFileSync(wanted, "utf8")) }
  : craft.SAMPLES;

for (const [id, plan] of Object.entries(plans)) {
  if (process.argv[2] && process.argv[2] !== id) continue;
  const lattice = new craft.Lattice(plan);
  const room = craft.buildRoom(plan, lattice);
  const [dx, dz] = craft.shiftOf(lattice);
  // Tous les triangles, avec la pièce d'où ils viennent
  const tris = [];
  const take = (zone, name, x, z, y) => {
    for (let t = 0; t < zone.index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => {
        const i = 3 * zone.index[t + k];
        return [...zone.places.subarray(i, i + 3)];
      });
      tris.push({ a, b, c, name, at: [x, y, z] });
    }
  };
  for (const one of craft.placePieces(lattice)) {
    const own = one.dress ? "" : "*";
    for (const zone of craft.weld([one], kit)) {
      take(zone, own + one.piece, one.x - dx, one.z - dz, one.y);
    }
  }
  const { ground, rock } = craft.landOf(lattice);
  take(ground, "terrain", 0, 0, 0);
  if (rock) take(rock, "roche", 0, 0, 0);
  const grid = new Map();
  tris.forEach(({ a, b, c }, i) => {
    const low = [0, 1, 2].map((k) => Math.min(a[k], b[k], c[k]) - 1e-3);
    const high = [0, 1, 2].map((k) => Math.max(a[k], b[k], c[k]) + 1e-3);
    const cell = (v) => Math.floor(v / CELL);
    for (let x = cell(low[0]); x <= cell(high[0]); x++)
      for (let y = cell(low[1]); y <= cell(high[1]); y++)
        for (let z = cell(low[2]); z <= cell(high[2]); z++) {
          const key = ((x + 200) * 64 + y + 20) * 400 + z + 200;
          const list = grid.get(key);
          if (list) list.push(i);
          else grid.set(key, [i]);
        }
  });
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const cross = (p, q) => [
    p[1] * q[2] - p[2] * q[1],
    p[2] * q[0] - p[0] * q[2],
    p[0] * q[1] - p[1] * q[0],
  ];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  /** Les triangles touchés dans l'ordre, jusqu'au premier d'une pièce du décor */
  const shoot = (o, d) => {
    const seen = new Set();
    const hits = [];
    for (let t = 0; t < 40; t += CELL * 0.1) {
      const p = o.map((v, k) => Math.floor((v + d[k] * t) / CELL));
      const key = ((p[0] + 200) * 64 + p[1] + 20) * 400 + p[2] + 200;
      for (const i of grid.get(key) ?? []) {
        if (seen.has(i)) continue;
        seen.add(i);
        const { a, b, c, name } = tris[i];
        const [u, v] = [sub(b, a), sub(c, a)];
        const n = cross(d, v);
        const det = dot(u, n);
        if (Math.abs(det) < 1e-9) continue;
        const s = sub(o, a);
        const x = dot(s, n) / det;
        const q = cross(s, u);
        const y = dot(d, q) / det;
        // (les bords exacts ne comptent pas : ni trou, ni face confondue)
        if (x < 1e-4 || y < 1e-4 || x + y > 1 - 1e-4) continue;
        const far = dot(v, q) / det;
        if (far > 0.02) hits.push({ far, front: det > 0, name, i });
      }
      hits.sort((p, q) => p.far - q.far);
      const first = hits.find(({ name }) => !name.startsWith("*"));
      if (first && first.far < t - 2 * CELL) return hits;
    }
    return hits;
  };
  const nav = new craft.Nav(room.blocks, room.leap);
  const eyes = [];
  nav.eachCell((cell) => {
    const [x, y, z] = [nav.x(cell), nav.height(cell), nav.z(cell)];
    if (cell % 2 === 0) eyes.push([x, y + 1.62, z]);
  });
  const [holes, twins] = [new Map(), new Map()];
  let shots = 0;
  const note = (map, key, where) => {
    const known = map.get(key) ?? { count: 0, where };
    known.count++;
    map.set(key, known);
  };
  eyes.forEach((o, e) => {
    for (let r = 0; r < RAYS; r++) {
      const turn = (e * 0.618 + r * 0.381966 * 7.13) * Math.PI * 2;
      const up = Math.sin((((e * 7 + r * 13) % 97) / 97 - 0.5) * 2.6);
      const flat = Math.sqrt(1 - up * up);
      const d = [Math.cos(turn) * flat, up, Math.sin(turn) * flat];
      const hits = shoot(o, d).filter(({ name }) => !name.startsWith("*"));
      shots++;
      const [one, two] = hits;
      if (!one) continue;
      const p = o.map((v, k) => v + d[k] * one.far);
      const at = [p[0] - dx, p[1], p[2] - dz].map((v) => v.toFixed(2));
      if (!one.front) {
        const eye = [o[0] - dx, o[1], o[2] - dz].map((v) => v.toFixed(1));
        note(holes, one.name, `${at.join(", ")} vu de ${eye.join(", ")}`);
      } else if (two && two.front && two.far - one.far < 8e-4) {
        const pair = [one.name, two.name].sort().join(" + ");
        note(twins, pair, at.join(", "));
      }
    }
  });
  const show = (map) =>
    [...map]
      .sort((p, q) => q[1].count - p[1].count)
      .slice(0, 25)
      .map(([key, { count, where }]) => `    ${count} × ${key} (${where})`)
      .join("\n");
  const sum = (map) => [...map.values()].reduce((n, one) => n + one.count, 0);
  console.log(`${id} : ${tris.length} triangles, ${shots} rayons`);
  console.log(`  trous ou envers : ${sum(holes)}\n${show(holes)}`);
  console.log(`  faces confondues : ${sum(twins)}\n${show(twins)}`);
}
