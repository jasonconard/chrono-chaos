/**
 * Devine la forme de collision des objets solides (design/decors/*.glb) : quelques boîtes
 * droites chacun. L'objet est rempli de petits cubes, puis on coupe en deux la boîte la
 * plus vide, tant qu'il reste beaucoup de vide. Un tir de contrôle depuis tout autour dit
 * si les boîtes arrêtent les balles aux mêmes endroits que ce qu'on voit.
 *
 *     node tools/decor-shapes.mjs
 *
 * écrit design/decors/shapes.json (toutes les pièces, avec leur note), et pour celles des
 * kits seulement (KITS, kit-sizes.mjs), src/app/craft/shapes.ts et sizes.ts : à relancer
 * après design/kit/western.py ou tower.py. Ce qui se remarque en jouant se corrige dans
 * BY_HAND, plus bas : relancer l'outil garde ces corrections.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";
import { KITS, kitSizes } from "./kit-sizes.mjs";
import { ALLEY_MADE, alleyShapes } from "./alley-shapes.mjs";
import { CARS, carShapes } from "./car-shapes.mjs";
import { KARAOKE_MADE, karaokeShapes } from "./karaoke-shapes.mjs";
import { PLANET_MADE, planetShapes } from "./planet-shapes.mjs";
import { VILLA_MADE, villaShapes } from "./villa-shapes.mjs";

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

/**
 * Un rond vu d'en haut, en tranches le long de z dont les coins suivent le cercle ; `r` :
 * son rayon le long de x et de z. Les tranches se touchent sans se chevaucher.
 */
const disc = ([rx, rz], [low, high], steps) =>
  Array.from({ length: steps }, (_, i) => {
    const turn = (k) => ((k + 0.5) * Math.PI) / 2 / steps;
    const x = 1.03 * rx * Math.cos(turn(i));
    const [z0, z1] = [i - 1, i].map((k) => 1.03 * rz * Math.sin(turn(k)));
    return i === 0
      ? [[-x, low, -z1, x, high, z1]]
      : [
          [-x, low, z0, x, high, z1],
          [-x, low, -z1, x, high, -z0],
        ];
  }).flat();

/** Deux pattes, à gauche et à droite, de tant à tant le long de x et de z */
const legs = ([x0, x1], [z0, z1], high) => [
  [-x1, 0, z0, -x0, high, z1],
  [x0, 0, z0, x1, high, z1],
];

/** Un cadre de quatre pieds, carrés de `size` */
const feet = (x, z, size, high) => [
  ...legs([x - size, x], [-z, size - z], high),
  ...legs([x - size, x], [z - size, z], high),
];
/** Une barre penchée d'épaisseur 2 `r`, d'un bout à l'autre, en quelques marches */
const slant = (from, to, r, steps) =>
  Array.from({ length: steps }, (_, i) => {
    const [a, b] = [i, i + 1].map((k) =>
      from.map((v, axis) => v + ((to[axis] - v) * k) / steps),
    );
    const near = a.map((v, k) => Math.min(v, b[k]) - (k === 1 ? 0 : r));
    return [...near, ...a.map((v, k) => Math.max(v, b[k]) + (k === 1 ? 0 : r))];
  });
/** Les objets de la tour : l'outil perdait des pieds fins, ou gonflait un dessus de table */
const TOWER = {
  // Trois pieds et un tube en biais, chacun en marches le long de sa pente
  "tower/telescope": {
    hull: [-0.214, 0, -0.353, 0.243, 1.365, 0.426],
    boxes: [
      [0.154, 0, 0.058, 0.233, 0.263, 0.105],
      [0.099, 0.263, 0.035, 0.178, 0.525, 0.082],
      [0.043, 0.525, 0.011, 0.123, 0.788, 0.059],
      [-0.012, 0.788, -0.012, 0.067, 1.05, 0.035],
      [-0.204, 0, 0.096, -0.132, 0.263, 0.156],
      [-0.156, 0.263, 0.06, -0.084, 0.525, 0.12],
      [-0.108, 0.525, 0.024, -0.036, 0.788, 0.084],
      [-0.06, 0.788, -0.012, 0.012, 1.05, 0.048],
      [-0.039, 0, -0.25, -0.008, 0.263, -0.167],
      [-0.032, 0.263, -0.191, -0.001, 0.525, -0.107],
      [-0.025, 0.525, -0.131, 0.005, 0.788, -0.048],
      [-0.019, 0.788, -0.072, 0.012, 1.05, 0.012],
      [-0.04, 0.98, -0.38, 0.04, 1.067, -0.187],
      [-0.04, 1.027, -0.267, 0.04, 1.113, -0.073],
      [-0.04, 1.073, -0.153, 0.04, 1.16, 0.04],
      [-0.055, 1.105, -0.055, 0.055, 1.215, 0.155],
      [-0.055, 1.145, 0.045, 0.055, 1.255, 0.255],
      [-0.055, 1.185, 0.145, 0.055, 1.295, 0.355],
      [-0.055, 1.225, 0.245, 0.055, 1.335, 0.455],
      [-0.085, 1.195, 0.36, 0.085, 1.365, 0.41],
    ],
  },
  // Les patins, la roue, la selle et sa veste, le guidon et l'écran
  "tower/velo-appartement": {
    hull: [-0.26, 0, -0.55, 0.26, 1.15, 0.56],
    boxes: [
      [-0.25, 0, -0.55, 0.25, 0.06, -0.47],
      [-0.25, 0, 0.47, 0.25, 0.06, 0.55],
      [-0.035, 0.015, -0.47, 0.035, 0.085, 0.47],
      [-0.05, 0.085, 0, 0.05, 0.64, 0.56],
      [-0.03, 0.085, -0.3, 0.03, 0.45, -0.17],
      [-0.03, 0.45, -0.35, 0.03, 0.78, -0.24],
      [-0.13, 0.78, -0.45, 0.13, 0.86, -0.18],
      [-0.26, 0.55, -0.46, 0.26, 0.95, -0.4],
      [-0.03, 0.64, 0.3, 0.03, 1.025, 0.449],
      [-0.24, 1.025, 0.375, 0.24, 1.075, 0.425],
      [-0.08, 1.075, 0.42, 0.08, 1.15, 0.46],
    ],
  },
  "tower/accueil": {
    boxes: [
      [-3, 0, -0.4, 3, 1.04, 0.4],
      [-3.05, 1.04, -0.45, 3.05, 1.1, 0.45],
    ],
  },
  "tower/bureau-patron": {
    hull: [-1.6, 0, -0.56, 1.6, 0.85, 0.56],
    boxes: [
      [-1.55, 0, -0.5, -0.85, 0.75, 0.5],
      [0.85, 0, -0.5, 1.55, 0.75, 0.5],
      [-0.85, 0.08, 0.41, 0.85, 0.75, 0.5],
      [-1.6, 0.75, -0.56, 1.6, 0.85, 0.56],
      [-0.22, 0, -0.7, 0.42, 0.54, -0.56],
      [-0.22, 0.54, -0.71, 0.42, 1.05, -0.59],
    ],
  },
  "tower/table-reunion": {
    hull: [-2.6, 0, -0.8, 2.6, 0.8, 0.8],
    boxes: [
      [-1.91, 0, -0.22, -1.21, 0.72, 0.22],
      [1.21, 0, -0.22, 1.91, 0.72, 0.22],
      [-2.6, 0.72, -0.8, 2.6, 0.8, 0.8],
    ],
  },
  "tower/table-basse": {
    boxes: [
      ...feet(0.47, 0.27, 0.06, 0.37),
      [-0.5, 0.37, -0.3, 0.5, 0.44, 0.3],
    ],
  },
  "tower/table-cafeteria": {
    hull: [-0.55, 0, -0.5, 0.55, 0.75, 0.5],
    boxes: [
      ...disc([0.55, 0.52], [0.7, 0.75], 3),
      [-0.06, 0.08, -0.06, 0.07, 0.7, 0.06],
      [-0.26, 0, -0.28, 0.28, 0.08, 0.28],
      [-0.48, 0, -0.34, -0.4, 0.44, -0.26],
      [-0.58, 0.44, -0.45, -0.3, 0.49, -0.15],
      [0.39, 0, 0.3, 0.47, 0.44, 0.38],
      [0.29, 0.44, 0.19, 0.57, 0.49, 0.49],
    ],
  },
  "tower/buffet-noel": {
    boxes: [[-1.9, 0.08, -0.45, 1.9, 0.9, 0.45]],
    hull: null,
  },
  "tower/globe-bar": {
    hull: [-0.31, 0, -0.31, 0.31, 0.92, 0.31],
    boxes: [
      ...feet(0.23, 0.23, 0.05, 0.4),
      ...disc([0.32, 0.32], [0.4, 0.45], 2),
      ...disc([0.29, 0.29], [0.45, 0.8], 2),
      [-0.18, 0.8, -0.18, 0.18, 0.91, 0.18],
    ],
  },
  "tower/buste-dore": {
    boxes: [
      [-0.3, 0, -0.3, 0.3, 0.1, 0.3],
      [-0.24, 0.1, -0.24, 0.24, 0.87, 0.24],
      [-0.3, 0.87, -0.3, 0.3, 0.95, 0.3],
      [-0.24, 0.95, -0.24, 0.24, 1.35, 0.24],
      [-0.17, 1.35, -0.17, 0.17, 1.65, 0.17],
      [-0.17, 1.65, -0.2, 0.22, 1.96, 0.2],
    ],
  },
  "tower/lavabos": {
    hull: [-1.5, 0.25, -0.27, 1.5, 0.87, 0.27],
    boxes: [
      [-1.5, 0.25, -0.27, 1.5, 0.7, -0.14],
      [-1.5, 0.7, -0.27, 1.5, 0.87, 0.27],
    ],
  },
  "tower/echafaudage": {
    hull: [-1, 0, -1.3, 1, 1.4, 1.3],
    boxes: [...feet(0.99, 1.29, 0.08, 1.26), [-1, 1.26, -1.3, 1, 1.4, 1.3]],
  },
  "tower/etabli": {
    hull: [-1.2, 0, -0.5, 1.2, 0.85, 0.5],
    boxes: [
      ...feet(1.19, 0.49, 0.1, 0.77),
      [-1.1, 0.19, -0.4, 1.1, 0.25, 0.4],
      [-0.4, 0.25, -0.2, 0.3, 0.5, 0.2],
      [-1.2, 0.77, -0.5, 1.2, 0.85, 0.5],
      [-0.6, 0.85, -0.2, -0.2, 1.05, 0.1],
    ],
  },
  "tower/betonniere": {
    hull: [-0.73, 0, -0.6, 0.73, 1.29, 0.6],
    boxes: [
      ...feet(0.65, 0.6, 0.1, 0.65),
      ...legs([0.55, 0.65], [-0.6, 0.6], 0.75).map(([x, , ...rest]) => [
        ...[x, 0.65, ...rest],
      ]),
      ...legs([0.63, 0.73], [-0.2, 0.2], 0.4),
      [-0.55, 0.2, -0.3, 0.55, 0.36, 0.3],
      ...disc([0.48, 0.48], [0.4, 1.05], 2),
      [-0.33, 1.05, -0.33, 0.33, 1.25, 0.33],
    ],
  },
  // La vasque du haut et sa colonne laissaient tout passer
  "tower/fontaine": {
    boxes: [
      ...disc([1.3, 1.3], [0, 0.62], 3),
      [-0.56, 0.62, 1.12, 0.56, 0.8, 1.34],
      [-0.56, 0.62, -1.34, 0.56, 0.8, -1.12],
      [1.12, 0.62, -0.56, 1.34, 0.8, 0.56],
      [-1.34, 0.62, -0.56, -1.12, 0.8, 0.56],
      [-0.27, 0.62, -0.27, 0.27, 1, 0.27],
      [-0.2, 1, -0.2, 0.2, 1.6, 0.2],
      ...disc([0.74, 0.72], [1.6, 1.82], 2),
      [-0.1, 1.82, -0.1, 0.1, 2.25, 0.1],
    ],
  },
};

/**
 * Les formes corrigées à la main, d'après l'objet lui-même (m). `hull` ou `boxes` remplace
 * ce que l'outil a deviné, l'autre reste ; `hull: null` : les morceaux arrêtent aussi les
 * corps.
 */
const BY_HAND = {
  // Le dessus finissait 8 cm trop haut : les balles s'arrêtaient au-dessus du zinc
  "town/comptoir": {
    hull: [-2.3, 0, -0.38, 2.3, 1.16, 0.4],
    boxes: [
      [-2.2, 0, -0.28, 2.2, 1.04, 0.34],
      [-2.3, 1.04, -0.38, 2.3, 1.16, 0.4],
    ],
  },
  // On se cognait à 45 cm des angles ; les balles traversaient le toit et les poteaux
  "town/puits": {
    hull: [-0.8, 0, -0.76, 0.8, 3.03, 0.76],
    boxes: [
      ...disc([0.9, 0.86], [0, 1.02], 3),
      [-0.76, 1.02, -0.06, -0.64, 2.24, 0.06],
      [0.64, 1.02, -0.06, 0.76, 2.24, 0.06],
      [-1.05, 2.24, -0.73, 1.05, 2.45, 0.73],
      [-1.05, 2.45, -0.5, 1.05, 2.65, 0.5],
      [-1.05, 2.65, -0.29, 1.05, 2.85, 0.29],
      [-1.05, 2.85, -0.1, 1.05, 3.03, 0.1],
    ],
  },
  // Les balles traversaient la tête et les pattes arrière
  "town/cheval": {
    boxes: [
      ...legs([0.08, 0.22], [-0.56, -0.4], 0.8),
      ...legs([0.08, 0.22], [0.38, 0.54], 0.8),
      [-0.25, 0.8, -0.68, 0.27, 1.29, 0.67],
      [-0.15, 1.29, 0.42, 0.13, 1.66, 0.72],
      [-0.12, 1.42, 0.72, 0.1, 1.81, 1],
      [-0.1, 1.35, 1, 0.09, 1.62, 1.31],
    ],
  },
  // Les balles traversaient les quatre pattes
  "town/ane": {
    boxes: [
      ...legs([0.07, 0.19], [-0.48, -0.34], 0.7),
      ...legs([0.07, 0.19], [0.32, 0.47], 0.7),
      [-0.22, 0.7, -0.58, 0.23, 1.11, 0.58],
      [-0.14, 1.11, 0.36, 0.13, 1.42, 0.62],
      [-0.1, 1.24, 0.62, 0.1, 1.55, 0.88],
      [-0.09, 1.16, 0.88, 0.08, 1.4, 1.13],
      [-0.2, 1.55, 0.49, 0.2, 1.66, 0.89],
    ],
  },
  // Cuve carrée pour une cuve ronde (45 cm de vide aux angles), et des pieds sans rien
  "town/chateau-eau": {
    boxes: [
      ...[-1.05, 0.85].flatMap((x) =>
        [-1.05, 0.85].map((z) => [x, 0, z, x + 0.2, 0.95, z + 0.2]),
      ),
      [-0.12, 0, -0.1, 0.12, 0.95, 0.1],
      ...disc([1.28, 1.28], [0.95, 3.6], 4),
      [-1, 3.6, -1, 1, 4, 1],
      [-0.5, 4, -0.5, 0.5, 4.4, 0.5],
    ],
  },
  // On traversait les roues et le siège du cocher ; les balles s'arrêtaient à 20 cm de la caisse
  "town/diligence": {
    hull: [-1.85, 0, -0.91, 1.82, 2.46, 0.91],
    boxes: [
      [-1.88, 0.44, -0.41, 1.4, 0.66, 0.41],
      [-1, 0.66, -0.5, 0.8, 0.85, 0.5],
      [-1.12, 0.85, -0.77, 0.92, 2.1, 0.77],
      [-1.2, 2.1, -0.86, 1, 2.22, 0.86],
      [-0.9, 2.22, -0.5, 0.7, 2.46, 0.4],
      [0.92, 1, -0.55, 1.75, 1.64, 0.5],
      [-1.8, 1.03, -0.62, -1.12, 1.15, 0.62],
      [-1.5, 1.15, -0.55, -1.12, 1.95, 0.55],
    ],
  },
  // Un mur invisible à hauteur de la tête de lit interdisait de sauter dessus
  "town/lit": { hull: null },
  // Un mur invisible au-dessus de la gamelle, à 26 cm de la niche
  "town/niche": { hull: [-0.48, 0, -0.53, 0.48, 0.837, 0.53] },
  // Rondes, elles arrêtaient comme des carrés : 29 et 23 cm de vide aux coins
  "town/table-jeu": {
    hull: null,
    boxes: [
      ...disc([0.34, 0.34], [0, 0.08], 2),
      [-0.1, 0.08, -0.08, 0.1, 0.8, 0.08],
      ...disc([0.7, 0.68], [0.8, 0.905], 3),
    ],
  },
  "town/table-tonneau": {
    hull: null,
    boxes: [
      ...disc([0.33, 0.33], [0, 0.86], 3),
      ...disc([0.55, 0.52], [0.86, 0.955], 3),
    ],
  },
  ...TOWER,
};

/** Une table : son plateau, de tant à tant, et ses quatre pieds */
const table4 = ([x, z], [low, high], [fx, fz], size = 0.1) => [
  ...feet(fx, fz, size, low),
  [-x, low, -z, x, high, z],
];
/** Les objets du château : pieds de table perdus, ronds arrêtés au carré, ou oubliés */
const CASTLE = {
  "castle/trone": {
    hull: [-0.73, 0, -0.37, 0.73, 1.95, 0.35],
    boxes: [
      [-0.7, 0, -0.35, 0.7, 0.58, 0.35],
      [-0.7, 0.58, -0.35, 0.7, 1.95, -0.2],
      ...[-0.7, 0.6].map((x) => [x, 0.58, -0.2, x + 0.1, 0.85, 0.35]),
      ...[-0.73, 0.51].map((x) => [x, 1.95, -0.35, x + 0.22, 2.25, -0.18]),
      [-0.2, 1.95, -0.43, 0.2, 2.27, -0.11],
    ],
  },
  "castle/table-banquet": {
    hull: [-0.52, 0, -1.42, 0.52, 0.96, 1.42],
    boxes: [
      ...table4([0.52, 1.42], [0.7, 0.96], [0.44, 1.32]),
      [-0.34, 0.96, -0.51, 0.03, 1.29, -0.03],
    ],
  },
  "castle/table-cuisine": {
    hull: [-1.1, 0, -0.55, 1.1, 0.95, 0.55],
    boxes: [
      ...table4([1.1, 0.55], [0.85, 0.95], [1.04, 0.49]),
      [-0.67, 0.95, -0.3, 0, 1.4, 0.18],
    ],
  },
  "castle/table-mage": {
    hull: [-0.6, 0, -0.4, 0.6, 0.95, 0.4],
    boxes: [
      ...table4([0.6, 0.4], [0.85, 0.95], [0.54, 0.32]),
      [-0.35, 0.95, -0.25, -0.15, 1.24, -0.05],
    ],
  },
  "castle/benitier": {
    boxes: [
      [-0.13, 0, -0.13, 0.13, 0.15, 0.13],
      [-0.09, 0.15, -0.09, 0.09, 0.62, 0.09],
      [-0.17, 0.62, -0.17, 0.17, 0.78, 0.17],
      ...disc([0.27, 0.27], [0.78, 1], 2),
    ],
  },
  "castle/baratte": { boxes: disc([0.18, 0.18], [0, 0.7], 2) },
  "castle/globe": {
    boxes: [
      [-0.16, 0, -0.16, 0.17, 0.1, 0.16],
      [-0.05, 0.1, -0.05, 0.06, 0.45, 0.05],
      ...disc([0.25, 0.25], [0.45, 1.01], 2),
      [0.26, 0.5, -0.02, 0.34, 1.05, 0.02],
    ],
  },
  "castle/cierges": {
    hull: [-0.45, 0, -0.14, 0.45, 1.05, 0.1],
    boxes: [
      ...[-0.38, 0.34].map((x) => [x, 0, -0.03, x + 0.04, 0.7, 0.03]),
      [-0.45, 0.7, -0.12, 0.45, 1, 0.1],
    ],
  },
  "castle/fontaine": {
    hull: null,
    boxes: [
      ...disc([1.33, 1.33], [0, 0.82], 3),
      [-0.3, 0.82, -0.3, 0.3, 1.7, 0.3],
      ...disc([0.63, 0.63], [1.7, 1.96], 2),
      [-0.16, 1.96, -0.26, 0.34, 2.79, 0.26],
    ],
  },
  // (sa corde, qui partait vers la herse, est retirée : design/kit/castle.py)
  "castle/treuil": {
    hull: [-0.93, 0, -0.44, 0.93, 0.95, 0.44],
    boxes: [
      ...[-0.86, 0.74].map((x) => [x, 0, -0.4, x + 0.12, 0.95, 0.4]),
      [-0.74, 0.32, -0.28, 0.74, 0.9, 0.28],
    ],
  },
  "castle/pilori": {
    hull: [-0.65, 0, -0.06, 0.65, 1.86, 0.74],
    boxes: [
      ...[-0.4, 0.24].map((x) => [x, 0, -0.06, x + 0.16, 1.98, 0.06]),
      [-0.5, 1.35, -0.06, 0.5, 1.85, 0.06],
      [-0.15, 0.3, 0.15, 0.15, 1.3, 0.27],
      [-0.12, 1.3, 0.08, 0.12, 1.75, 0.36],
      [-0.65, 0.03, 0.69, 0.65, 0.57, 0.74],
    ],
  },
  "castle/etal": {
    hull: [-1.3, 0, -0.5, 1.3, 1.09, 0.5],
    boxes: [
      ...feet(1.24, 0.42, 0.1, 0.95),
      [-1.28, 0.5, -0.48, 1.28, 0.95, -0.44],
      [-1.3, 0.95, -0.5, 1.3, 1.07, 0.5],
      ...[-1.28, 1.22].map((x) => [x, 1.07, -0.48, x + 0.06, 2.5, -0.42]),
      ...[-1.28, 1.22].map((x) => [x, 1.07, 0.42, x + 0.06, 2.5, 0.48]),
      [-1.4, 2.45, -0.8, 1.4, 2.6, -0.1],
      [-1.4, 2.55, -0.1, 1.4, 2.75, 0.65],
    ],
  },
  "castle/pancarte": {
    hull: [-0.6, 0, -0.085, 0.6, 1.66, 0.085],
    boxes: [
      [-0.05, 0, -0.05, 0.05, 0.96, 0.05],
      [-0.6, 0.96, -0.085, 0.6, 1.58, 0.085],
      [-0.66, 1.58, -0.13, 0.66, 1.66, 0.13],
    ],
  },
  "castle/armure-calecon": {
    hull: [-0.4, 0, -0.27, 0.39, 1.86, 0.27],
    boxes: [
      [-0.27, 0, -0.27, 0.27, 0.14, 0.27],
      ...[-0.21, 0.03].map((x) => [x, 0.14, -0.08, x + 0.18, 0.72, 0.1]),
      [-0.25, 0.7, -0.25, 0.25, 1.48, 0.25],
      ...[-0.38, 0.25].map((x) => [x, 0.98, -0.08, x + 0.13, 1.5, 0.17]),
      [-0.15, 1.48, -0.15, 0.15, 1.84, 0.15],
      [-0.1, 1.84, -0.2, 0.06, 2.07, 0.05],
      [-0.38, 0.14, 0.14, -0.32, 2.2, 0.2],
      [-0.41, 2.2, 0.11, -0.29, 2.5, 0.23],
    ],
  },
  "castle/autel-cuisse": {
    hull: [-0.45, 0, -1.05, 0.45, 1.1, 1.05],
    boxes: [
      [-0.45, 0, -1, 0.4, 1.02, 1],
      [-0.45, 1.02, -1.05, 0.45, 1.1, 1.05],
      [-0.14, 1.1, -0.19, 0.24, 1.48, 0.19],
      [-0.09, 1.58, -0.15, 0.19, 1.85, 0.18],
    ],
  },
  "castle/longue-vue": {
    hull: [-0.5, 0, -0.3, 0.52, 1.26, 0.3],
    boxes: [
      ...slant([-0.25, 0, -0.3], [0, 0.91, 0], 0.035, 3),
      ...slant([-0.25, 0, 0.3], [0, 0.91, 0], 0.035, 3),
      ...slant([0.3, 0, 0], [0, 0.91, 0], 0.035, 3),
      [-0.558, 1.021, -0.12, -0.282, 1.261, 0.12],
      [-0.282, 0.94, -0.12, -0.006, 1.181, 0.12],
      [-0.006, 0.82, -0.1, 0.348, 1.061, 0.1],
      [0.348, 0.74, -0.06, 0.584, 0.9, 0.06],
    ],
  },
  "castle/table-chatouilles": {
    hull: [-1.1, 0, -0.5, 1.1, 0.92, 0.5],
    boxes: [
      ...table4([1.1, 0.5], [0.75, 0.92], [1.05, 0.45]),
      [-0.05, 0.92, -0.44, 0.05, 1.95, -0.36],
      [-0.08, 1.66, -0.34, 0.09, 1.84, 0.16],
      // (les huit plumeaux de sa roue)
      ...[1.07, 2.11].map((y) => [-0.06, y, 0, 0.06, y + 0.32, 0.1]),
      ...[-0.68, 0.36].map((x) => [x, 1.69, 0, x + 0.32, 1.81, 0.1]),
      ...[-0.49, 0.24].flatMap((x) =>
        [1.26, 1.99].map((y) => [x, y, 0, x + 0.25, y + 0.25, 0.1]),
      ),
    ],
  },
  "castle/caisse": {
    hull: null,
    boxes: [
      [-0.6, 0, -0.6, 0.6, 1.2, 0.6],
      [-0.07, 1.2, -0.24, 0.4, 1.63, 0.24],
    ],
  },
  "castle/squelette": {
    hull: [-0.28, 0, -0.12, 0.28, 0.75, 0.34],
    boxes: [
      [-0.24, 0, -0.1, 0.24, 0.45, 0.12],
      [-0.15, 0, 0.12, 0.15, 0.05, 0.66],
      [-0.11, 0.45, -0.1, 0.12, 0.75, 0.14],
    ],
  },
  "castle/plumeaux": {
    hull: [-0.22, 0, -0.22, 0.22, 1.02, 0.22],
    boxes: [
      [-0.15, 0, -0.15, 0.15, 0.3, 0.15],
      [-0.09, 0.3, -0.09, 0.09, 0.74, 0.09],
      [-0.24, 0.74, -0.08, 0.24, 1.02, 0.08],
      [-0.08, 0.74, -0.23, 0.08, 1.02, 0.23],
    ],
  },
  "castle/parchemins": {
    hull: [-0.16, 0, -0.17, 0.18, 0.7, 0.17],
    boxes: [
      [-0.16, 0, -0.16, 0.16, 0.4, 0.16],
      [-0.15, 0.4, -0.16, 0.17, 0.67, 0.16],
    ],
  },
  "castle/banc": {
    boxes: [
      ...[-1, 0.9].map((z) => [-0.1, 0, z, 0.1, 0.4, z + 0.08]),
      [-0.15, 0.4, -1.2, 0.15, 0.47, 1.2],
    ],
  },
  "castle/catapulte": {
    hull: null,
    boxes: [
      ...[-1.21, 1.09].flatMap((x) =>
        [-1.4, 0.6].map((z) => [x, 0.02, z, x + 0.12, 0.8, z + 0.8]),
      ),
      [-1.09, 0.35, -1.4, 1.09, 0.6, 1.4],
      ...[-1.1, 0.92].map((x) => [x, 0.6, -0.5, x + 0.18, 1.35, -0.34]),
      [-1.1, 1.35, -0.55, 1.1, 1.5, -0.3],
      ...slant([0, 0.55, -1.15], [0, 1.45, 0.65], 0.08, 4),
      [-0.6, 1.35, 0.1, 0.6, 1.55, 1.3],
    ],
  },
  "castle/vache-blason": {
    boxes: [
      [-0.62, 0, -0.33, 0.55, 0.63, 0.33],
      [0.55, 0.3, -0.2, 1, 0.72, 0.2],
      [1, 0.28, -0.2, 1.14, 0.5, 0.2],
      [0.55, 0.5, -0.4, 0.67, 0.65, 0.4],
      ...[-1, 1].flatMap((s) => [
        ...slant([0.42, 0.08, s * 0.42], [0.53, -0.3, s * 0.6], 0.09, 2),
        ...slant([-0.46, 0.08, s * 0.42], [-0.54, -0.3, s * 0.6], 0.09, 2),
      ]),
    ],
  },
  "castle/chaudron-siege": {
    hull: [-0.36, 0, -0.37, 0.38, 0.79, 0.37],
    boxes: [
      ...disc([0.36, 0.36], [0.28, 0.78], 2),
      [-0.24, 0.17, -0.24, 0.24, 0.28, 0.24],
      [-0.2, 0, -0.18, 0.2, 0.14, 0.18],
      ...[-0.34, 0.23].map((x) => [x, 0, 0.11, x + 0.11, 0.28, 0.21]),
      [-0.04, 0, -0.39, 0.04, 0.28, -0.27],
    ],
  },
  "castle/epouvantail": {
    hull: [-0.58, 0, -0.25, 0.58, 1.83, 0.25],
    boxes: [
      [-0.04, 0, -0.04, 0.04, 0.45, 0.04],
      [-0.23, 0.45, -0.23, 0.23, 1.36, 0.23],
      [-0.58, 1.13, -0.08, 0.58, 1.31, 0.08],
      [-0.2, 1.36, -0.2, 0.2, 1.83, 0.2],
      [0.47, 0, 0.05, 0.53, 2.38, 0.11],
    ],
  },
  "castle/cheval": {
    hull: [-0.3, 0, -0.67, 0.3, 1.81, 1.27],
    boxes: [
      ...[-0.57, 0.38].flatMap((z) =>
        [-0.23, 0.07].map((x) => [x, 0, z, x + 0.16, 0.8, z + 0.18]),
      ),
      [-0.26, 0.78, -0.66, 0.27, 1.32, 0.66],
      [-0.16, 1.1, 0.5, 0.15, 1.68, 0.9],
      [-0.12, 1.5, 0.72, 0.12, 1.81, 1.05],
      [-0.1, 1.37, 1.0, 0.1, 1.66, 1.29],
    ],
  },
  "castle/bonhomme": {
    hull: [-0.4, 0, -0.41, 0.55, 1.75, 0.41],
    boxes: [
      ...disc([0.39, 0.39], [0, 0.78], 2),
      [-0.27, 0.78, -0.27, 0.28, 1.25, 0.27],
      [-0.21, 1.25, -0.21, 0.21, 1.71, 0.21],
      [-0.5, 1, 0.04, -0.27, 1.14, 0.16],
      [0.49, 0, 0.15, 0.55, 2.32, 0.21],
      [0.55, 1.77, 0.15, 0.72, 2.02, 0.21],
    ],
  },
  "castle/fumier": {
    boxes: [
      ...disc([0.67, 0.67], [0, 0.2], 2),
      ...disc([0.54, 0.54], [0.2, 0.38], 2),
      [-0.28, 0.38, -0.3, 0.3, 0.49, 0.3],
      ...slant([0.13, 0.49, 0.03], [-0.06, 1.42, 0.03], 0.03, 3),
    ],
  },
  "castle/oie": {
    hull: [-0.28, 0, -0.21, 0.44, 1.02, 0.21],
    boxes: [
      [-0.27, 0.08, -0.2, 0.27, 0.5, 0.2],
      [0.14, 0.4, -0.06, 0.36, 0.78, 0.06],
      [0.23, 0.72, -0.1, 0.43, 1.02, 0.1],
      [0.43, 0.76, -0.03, 0.56, 0.85, 0.03],
    ],
  },
};
/** Ceux que la bibliothèque laisse traverser, ou n'a pas : arrêtés quand même */
const MADE =
  "benitier baratte globe cierges pancarte banc parchemins squelette plumeaux oie".split(
    " ",
  );

const round = (v) => Math.round(v * 1000) / 1000;
/** Ce qui reste d'une boîte sans ce qu'une autre couvre : 1 cm au moins, en six morceaux au plus */
function without(box, other) {
  const from = [0, 1, 2].map((k) => Math.max(box[k], other[k]));
  const to = [3, 4, 5].map((k) => Math.min(box[k], other[k]));
  if ([0, 1, 2].some((k) => from[k] > to[k] - 0.001)) return [box];
  const [rest, left] = [[...box], []];
  for (const k of [1, 0, 2]) {
    if (from[k] - rest[k] > 0.01) left.push(rest.with(k + 3, from[k]));
    if (rest[k + 3] - to[k] > 0.01) left.push(rest.with(k, to[k]));
    [rest[k], rest[k + 3]] = [from[k], to[k]];
  }
  return left;
}
/** Des boîtes qui se touchent sans se chevaucher : la plus grosse reste entière */
function apart(boxes) {
  const size = (b) => (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]);
  return [...boxes]
    .sort((a, b) => size(b) - size(a))
    .reduce(
      (all, box) => [
        ...all,
        ...all.reduce(
          (parts, one) => parts.flatMap((part) => without(part, one)),
          [box],
        ),
      ],
      [],
    )
    .map((box) => box.map(round));
}
const HAND = {
  ...CASTLE,
  ...villaShapes({ disc, feet, slant }),
  ...alleyShapes({ disc, feet }),
  ...planetShapes({ disc }),
  ...karaokeShapes({ disc }),
  ...carShapes(),
};
for (const one of Object.values(HAND)) one.boxes = apart(one.boxes);
for (const key of ["tower/telescope", "tower/velo-appartement"]) {
  BY_HAND[key].boxes = apart(BY_HAND[key].boxes);
}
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
    const hand = BY_HAND[piece.cle] ?? HAND[piece.cle];
    const boxes =
      hand?.boxes?.map((box) => box.map(round)) ??
      solid.filter((box) => !lattice(faces, box));
    const { same, ghost } = agreement(faces, boxes, low, high);
    const bars = boxes.length < solid.length;
    const whole = (bars || boxes.length > 1) && !passable(solid, low, high);
    const top = Math.max(...solid.map((b) => b[4]));
    const guess = whole
      ? [...low.map(round), ...[high[0], top, high[2]].map(round)]
      : null;
    const hull = hand?.hull === undefined ? guess : hand.hull;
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
/**
 * Ce qui n'est dans aucune bibliothèque : fait dans design/kit/. Une pancarte plantée arrête
 * les corps sur toute sa largeur, et les balles où il y a quelque chose
 */
const POST = {
  hull: [-0.6, 0, -0.085, 0.6, 1.7, 0.085],
  boxes: [
    [-0.05, 0, -0.05, 0.05, 0.96, 0.05],
    [-0.6, 0.96, -0.085, 0.6, 1.58, 0.085],
  ],
};
const TOTEM = {
  hull: [-0.56, 0, -0.16, 0.56, 1.62, 0.16],
  boxes: [
    [-0.42, 0, -0.03, -0.38, 1, 0.03],
    [0.38, 0, -0.03, 0.42, 1, 0.03],
    [-0.56, 1, -0.05, 0.56, 1.62, 0.05],
  ],
};
const known = {
  ...{ ...all, "town/pancarte": POST, "tower/pancarte": TOTEM },
  ...Object.fromEntries(
    [
      ...MADE.map((id) => `castle/${id}`),
      ...VILLA_MADE.map((id) => `manor/${id}`),
      ...ALLEY_MADE.map((id) => `alley/${id}`),
      ...PLANET_MADE.map((id) => `planet/${id}`),
      ...KARAOKE_MADE.map((id) => `karaoke/${id}`),
      ...Object.keys(CARS),
    ].map((id) => [
      id,
      { ...HAND[id], boxes: HAND[id].boxes.map((b) => b.map(round)) },
    ]),
  ),
};
const shapes = Object.fromEntries(
  KITS.flatMap(({ map, pre, pieces }) =>
    pieces
      // (une enseigne de Tokyo s'accroche : ce n'est plus le bloc de la carte)
      .filter((id) => known[`${map}/${id}`])
      .filter((id) => map !== "karaoke" || !id.startsWith("enseigne-"))
      .map((id) => {
        const { hull, boxes } = known[`${map}/${id}`];
        return [pre + id, { hull, boxes }];
      }),
  ),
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

import { BODIES } from "./extras";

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
  ...BODIES,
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
