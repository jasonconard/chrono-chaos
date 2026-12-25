/**
 * Devine la forme de collision des objets solides (design/decors/*.glb) : quelques boîtes
 * droites chacun. L'objet est rempli de petits cubes, puis on coupe en deux la boîte la
 * plus vide, tant qu'il reste beaucoup de vide. Un tir de contrôle depuis tout autour dit
 * si les boîtes arrêtent les balles aux mêmes endroits que ce qu'on voit.
 *
 *     node tools/decor-shapes.mjs
 *
 * écrit design/decors/shapes.json (toutes les pièces, avec leur note), et pour celles du
 * kit seulement (voir PIECES), src/app/craft/shapes.ts et src/app/craft/sizes.ts : à
 * relancer après design/kit/western.py.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";
import { PIECES } from "../design/kit/pieces.mjs";
import { kitSizes } from "./kit-sizes.mjs";

/** Boîtes par objet, au plus, et ce que chacune doit rapporter (part de l'objet) */
const MOST = 7;
const PRICE = 0.02;
/** Coupes l'une dans l'autre, et coupes essayées par axe */
const [DEPTH, PLANES] = [4, 4];
/** Côté d'un petit cube (m) */
const [FINE, COARSE] = [0.04, 0.12];
/** Un corps debout, et ce qu'il enjambe (sim/collide.ts) */
const BODY = { radius: 0.35, height: 1.75, stride: 0.55 };

const catalogue = JSON.parse(readFileSync("design/decors/catalogue.json"));

function library(path) {
  const file = readFileSync(path);
  const long = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + long));
  const data = file.subarray(28 + long);
  const read = (at, size, make) => {
    const { bufferView, count, byteOffset = 0 } = json.accessors[at];
    const view = json.bufferViews[bufferView];
    const start = (view.byteOffset ?? 0) + byteOffset;
    return make(start, count, view.byteStride);
  };
  const meshes = new Map();
  for (const { name, mesh } of json.nodes) {
    const [{ attributes, indices }] = json.meshes[mesh].primitives;
    const points = read(attributes.POSITION, 3, (start, count, stride = 12) =>
      Array.from({ length: count }, (_, i) =>
        [0, 4, 8].map((k) => data.readFloatLE(start + i * stride + k)),
      ),
    );
    const bytes = { 5121: 1, 5123: 2, 5125: 4 };
    const size = bytes[json.accessors[indices].componentType];
    const corners = read(indices, 1, (start, count) =>
      Array.from({ length: count }, (_, i) =>
        data.readUIntLE(start + i * size, size),
      ),
    );
    const faces = [];
    for (let i = 0; i < corners.length; i += 3) {
      faces.push([0, 1, 2].map((k) => points[corners[i + k]]));
    }
    meshes.set(name, faces);
  }
  return meshes;
}

const AXES = [0, 1, 2];
const sub = (a, b) => AXES.map((k) => a[k] - b[k]);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Des petits cubes pleins : la peau de l'objet, et tout ce qu'elle enferme */
function voxels(faces) {
  const all = faces.flat();
  const low = AXES.map((k) => Math.min(...all.map((p) => p[k])));
  const high = AXES.map((k) => Math.max(...all.map((p) => p[k])));
  low[1] = Math.min(low[1], 0);
  const size = AXES.map((k) => Math.max(high[k] - low[k], 0.02));
  const step = Math.min(COARSE, Math.max(FINE, Math.max(...size) / 44));
  const n = size.map((s) => Math.max(1, Math.round(s / step)));
  const h = size.map((s, k) => s / n[k]);
  const at = (i, j, k) => (k * n[1] + j) * n[0] + i;
  const full = new Uint8Array(n[0] * n[1] * n[2]);
  for (const [a, b, c] of faces) {
    const [u, v] = [sub(b, a), sub(c, a)];
    const long = Math.max(Math.hypot(...u), Math.hypot(...v));
    const cuts = Math.max(1, Math.ceil((long / Math.min(...h)) * 1.5));
    for (let i = 0; i <= cuts; i++) {
      for (let j = 0; j <= cuts - i; j++) {
        const p = AXES.map((k) => a[k] + (u[k] * i + v[k] * j) / cuts);
        const cell = p.map((x, k) =>
          Math.min(n[k] - 1, Math.max(0, Math.floor((x - low[k]) / h[k]))),
        );
        full[at(...cell)] = 1;
      }
    }
  }
  // Le dehors : ce qu'on atteint par les côtés et le dessus, jamais par le sol
  const out = new Uint8Array(full.length);
  const queue = [];
  const visit = (i, j, k) => {
    if (i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2]) return;
    const cell = at(i, j, k);
    if (!full[cell] && !out[cell]) {
      out[cell] = 1;
      queue.push([i, j, k]);
    }
  };
  for (let i = 0; i < n[0]; i++)
    for (let j = 0; j < n[1]; j++)
      for (let k = 0; k < n[2]; k++)
        if (
          [i, k].some((v, q) => v === 0 || v === n[q * 2] - 1) ||
          j === n[1] - 1
        )
          visit(i, j, k);
  while (queue.length > 0) {
    const [i, j, k] = queue.pop();
    visit(i + 1, j, k);
    visit(i - 1, j, k);
    visit(i, j + 1, k);
    visit(i, j - 1, k);
    visit(i, j, k + 1);
    visit(i, j, k - 1);
  }
  return { low, h, n, has: (i, j, k) => !out[at(i, j, k)] };
}

/** Compte les cubes pleins d'une boîte d'un coup (sommes cumulées) */
function counter({ n, has }) {
  const w = [n[0] + 1, n[1] + 1];
  const sum = new Int32Array(w[0] * w[1] * (n[2] + 1));
  const at = (i, j, k) => (k * w[1] + j) * w[0] + i;
  for (let k = 1; k <= n[2]; k++)
    for (let j = 1; j <= n[1]; j++)
      for (let i = 1; i <= n[0]; i++)
        sum[at(i, j, k)] =
          (has(i - 1, j - 1, k - 1) ? 1 : 0) +
          (sum[at(i - 1, j, k)] + sum[at(i, j - 1, k)] + sum[at(i, j, k - 1)]) -
          (sum[at(i - 1, j - 1, k)] +
            sum[at(i - 1, j, k - 1)] +
            sum[at(i, j - 1, k - 1)]) +
          sum[at(i - 1, j - 1, k - 1)];
  return ([a, b, c, d, e, f]) =>
    sum[at(d, e, f)] -
    (sum[at(a, e, f)] + sum[at(d, b, f)] + sum[at(d, e, c)]) +
    (sum[at(a, b, f)] + sum[at(a, e, c)] + sum[at(d, b, c)]) -
    sum[at(a, b, c)];
}

const volume = (b) => (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]);

/**
 * Les boîtes qui se trompent le moins : une boîte gardée compte le vide qu'elle remplit,
 * une boîte laissée tomber compte la matière perdue (les pieds d'une table). On essaie
 * les coupes là où la matière change le plus, et on retient le meilleur partage.
 */
function decompose(grid) {
  const count = counter(grid);
  const tighten = (box) => {
    const b = [...box];
    for (const k of AXES) {
      const slice = (v) => {
        const s = [...b];
        [s[k], s[k + 3]] = [v, v + 1];
        return count(s);
      };
      while (b[k] < b[k + 3] && slice(b[k]) === 0) b[k]++;
      while (b[k] < b[k + 3] && slice(b[k + 3] - 1) === 0) b[k + 3]--;
    }
    return b;
  };
  const all = tighten([0, 0, 0, ...grid.n]);
  const fee = PRICE * count(all);
  const memo = new Map();
  /** Pour 0, 1… `most` boîtes : le moindre coût, et lesquelles */
  const solve = (raw, depth) => {
    const box = tighten(raw);
    const solid = count(box);
    if (solid === 0) return [{ cost: 0, boxes: [] }];
    const key = `${box},${depth}`;
    const known = memo.get(key);
    if (known) return known;
    const empty = volume(box) - solid;
    const plans = [
      { cost: solid, boxes: [] },
      { cost: Math.min(empty + fee), boxes: [box] },
    ];
    if (depth > 0 && empty > fee && solid > fee) {
      for (const k of AXES) {
        const slices = [];
        for (let v = box[k]; v < box[k + 3]; v++) {
          const s = [...box];
          [s[k], s[k + 3]] = [v, v + 1];
          slices.push(count(s));
        }
        const planes = slices
          .map((c, i) => [Math.abs(c - (slices[i - 1] ?? c)), box[k] + i])
          .slice(1)
          .sort((a, b) => b[0] - a[0])
          .slice(0, PLANES);
        for (const [, c] of planes) {
          const [low, high] = [[...box], [...box]];
          low[k + 3] = high[k] = c;
          const [one, two] = [solve(low, depth - 1), solve(high, depth - 1)];
          one.forEach((p, i) =>
            two.forEach((q, j) => {
              const cost = p.cost + q.cost;
              if (i + j <= MOST && cost < (plans[i + j]?.cost ?? Infinity)) {
                plans[i + j] = { cost, boxes: [...p.boxes, ...q.boxes] };
              }
            }),
          );
        }
      }
      for (let i = 0; i <= MOST; i++) {
        plans[i] ??= { cost: Infinity, boxes: [] };
      }
    }
    memo.set(key, plans);
    return plans;
  };
  const plans = solve(all, DEPTH);
  return plans.reduce((a, b) => (b.cost < a.cost ? b : a)).boxes;
}

const triangle = (o, d, [a, b, c]) => {
  const [u, v] = [sub(b, a), sub(c, a)];
  const p = cross(d, v);
  const det = dot(u, p);
  if (Math.abs(det) < 1e-9) return false;
  const s = sub(o, a);
  const x = dot(s, p) / det;
  const q = cross(s, u);
  const y = dot(d, q) / det;
  return x >= 0 && y >= 0 && x + y <= 1 && dot(v, q) / det > 0;
};
const slab = (o, d, box) => {
  let [near, far] = [0, Infinity];
  for (const k of AXES) {
    const a = (box[k] - o[k]) / (d[k] || 1e-9);
    const b = (box[k + 3] - o[k]) / (d[k] || 1e-9);
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far;
};

/** Sur des tirs à hauteur d'homme, combien s'arrêtent pareil sur l'objet et ses boîtes */
function agreement(faces, boxes, low, high) {
  let same = 0;
  let wrong = 0;
  const shots = 480;
  for (let i = 0; i < shots; i++) {
    const turn = i * 2.39996;
    const u = ((i * 0.754877) % 1) * 1.1 - 0.05;
    const v = (i * 0.56984) % 1;
    const w = ((i * 0.362) % 1) * 1.1 - 0.05;
    const aim = [
      low[0] + (high[0] - low[0]) * u,
      low[1] + (high[1] - low[1]) * v,
      low[2] + (high[2] - low[2]) * w,
    ];
    const pitch = ((i % 7) - 3) * 0.06;
    const d = [
      Math.cos(turn) * Math.cos(pitch),
      Math.sin(pitch),
      Math.sin(turn) * Math.cos(pitch),
    ];
    const o = AXES.map((k) => aim[k] - d[k] * 12);
    const seen = faces.some((face) => triangle(o, d, face));
    const hit = boxes.some((box) => slab(o, d, box));
    if (seen === hit) same++;
    else wrong += hit ? 1 : 0;
  }
  return { same: same / shots, ghost: wrong / shots };
}

/** Des barreaux : ce qu'on vise à travers cette boîte n'est presque jamais touché */
function lattice(faces, box) {
  let [hit, all] = [0, 0];
  for (let i = 0; i < 90; i++) {
    const turn = i * 2.39996;
    const d = [Math.cos(turn), ((i % 5) - 2) * 0.08, Math.sin(turn)];
    const at = [0.754877, 0.56984, 0.362].map((q, k) => {
      const [low, high] = [box[k], box[k + 3]];
      return low + (high - low) * ((i * q + 0.37) % 1);
    });
    const o = AXES.map((k) => at[k] - d[k] * 12);
    all++;
    hit += faces.some((face) => triangle(o, d, face)) ? 1 : 0;
  }
  return hit / all < 0.55;
}

/** Un corps peut-il se glisser entre les morceaux ? Sinon, l'objet l'arrête en entier. */
function passable(boxes, low, high) {
  const tall = boxes.filter(
    (b) => b[4] > BODY.stride && b[1] < BODY.height - 1e-6,
  );
  for (let x = low[0] + 0.1; x < high[0]; x += 0.1)
    for (let z = low[2] + 0.1; z < high[2]; z += 0.1) {
      const free = tall.every((b) => {
        const nx = Math.min(b[3], Math.max(b[0], x));
        const nz = Math.min(b[5], Math.max(b[2], z));
        return Math.hypot(x - nx, z - nz) > BODY.radius;
      });
      if (free) return true;
    }
  return false;
}

const round = (v) => Math.round(v * 1000) / 1000;
const all = {};
const notes = [];
for (const map of catalogue.cartes.map((one) => one.id ?? one)) {
  const file = `design/decors/${map}.glb`;
  const meshes = library(file);
  for (const piece of catalogue.pieces) {
    if (piece.carte !== map || !piece.collision) continue;
    const faces = meshes.get(piece.id);
    const grid = voxels(faces);
    const { low, h, n } = grid;
    const high = low.map((v, k) => v + h[k] * n[k]);
    const solid = decompose(grid).map((box) =>
      box.map((v, k) => round(low[k % 3] + v * h[k % 3])),
    );
    const boxes = solid.filter((box) => !lattice(faces, box));
    const { same, ghost } = agreement(faces, boxes, low, high);
    const bars = boxes.length < solid.length;
    const whole = (bars || boxes.length > 1) && !passable(solid, low, high);
    const top = Math.max(...solid.map((b) => b[4]));
    const hull = whole
      ? [...low.map(round), ...[high[0], top, high[2]].map(round)]
      : null;
    all[piece.cle] = {
      ...(hull ? { hull } : {}),
      ...{ boxes, accord: round(same), fantome: round(ghost) },
    };
    notes.push({ key: piece.cle, same, ghost, count: boxes.length, whole });
  }
}
writeFileSync(
  "design/decors/shapes.json",
  `{\n${Object.entries(all)
    .map(([key, one]) => `${JSON.stringify(key)}: ${JSON.stringify(one)}`)
    .join(",\n")}\n}\n`,
);
const shapes = Object.fromEntries(
  PIECES.filter((id) => all[`town/${id}`]).map((id) => {
    const { hull, boxes } = all[`town/${id}`];
    return [id, { hull, boxes }];
  }),
);
/** Un objet par ligne ; Prettier fait le reste */
const table = (rows) =>
  Object.entries(rows)
    .map(([id, row]) => `  ${JSON.stringify(id)}: ${JSON.stringify(row)},`)
    .join("\n");
const write = async (path, text) =>
  writeFileSync(path, await format(text, { parser: "typescript" }));
await write(
  "src/app/craft/shapes.ts",
  `// Fichier écrit par tools/decor-shapes.mjs : ne pas le modifier à la main.

/** De x0, y0, z0 à x1, y1, z1, autour de l'origine de l'objet (m) */
export type Box = readonly [number, number, number, number, number, number];

/** Ce qui arrête un objet de décor : en entier (\`hull\`) les corps, et par morceaux les balles */
export interface Shape {
  readonly hull?: Box;
  readonly boxes: readonly Box[];
}

/** Un objet absent d'ici se traverse */
export const SHAPES: Readonly<Record<string, Shape>> = {
${table(shapes)}
};
`,
);
await write(
  "src/app/craft/sizes.ts",
  `// Fichier écrit par tools/decor-shapes.mjs : ne pas le modifier à la main.

import type { Box } from "./shapes";

/** Objet par objet : la boîte qui le contient, autour de son origine (m), et son poids */
export const SIZES: Readonly<
  Record<string, readonly [box: Box, triangles: number]>
> = {
${table(kitSizes(shapes))}
};
`,
);

const share = (test) =>
  `${notes.filter(test).length} (${Math.round((100 * notes.filter(test).length) / notes.length)} %)`;
notes.sort((a, b) => a.same - b.same);
console.log(`${notes.length} pièces solides`);
console.log(
  "accord des tirs ≥ 95 % :",
  share(({ same }) => same >= 0.95),
);
console.log(
  "accord des tirs ≥ 90 % :",
  share(({ same }) => same >= 0.9),
);
console.log(
  "accord des tirs ≥ 85 % :",
  share(({ same }) => same >= 0.85),
);
console.log(
  "accord des tirs < 80 % :",
  share(({ same }) => same < 0.8),
);
const mean = (key) =>
  notes.reduce((sum, one) => sum + one[key], 0) / notes.length;
console.log("accord moyen", mean("same").toFixed(3));
console.log("boîtes par pièce", mean("count").toFixed(1));
console.log(
  "à revoir :",
  notes
    .slice(0, 45)
    .map(
      ({ key, same, ghost, count }) =>
        `${key} ${Math.round(same * 100)} % (${Math.round(ghost * 100)} % en trop, ${count})`,
    )
    .join(" ; "),
);
