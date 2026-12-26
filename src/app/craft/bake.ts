import type { Lamp } from "./lamps";
import type { Tracer } from "./tracer";
import { ROCK, type Zone, fireOf } from "./weld";

/** Les points où l'on calcule la lumière : un ou plusieurs sommets chacun */
export interface Samples {
  readonly count: number;
  readonly places: Float32Array;
  readonly normals: Float32Array;
  /** Un objet : moins de rayons suffisent */
  readonly coarse: Uint8Array;
}

/**
 * Ce qu'on range par point, sur 9 nombres. Premier passage : les quatre circuits de
 * lampes, leur couleur, puis à `SUN` le soleil, et à `ABOVE` si le ciel est juste
 * au-dessus. Second passage : la part de ciel visible, les circuits, et à `TONE` leur
 * couleur.
 */
export const STRIDE = 9;
export const [CIRCUITS, SUN, ABOVE, TONE] = [4, 7, 8, 5] as const;
/** Rayons lancés autour d'un point, pour le ciel et la lumière renvoyée */
const RAYS = { fine: 48, coarse: 20 } as const;
/** On ne regarde pas plus loin (m) */
const FAR = 26;
/** Ce que les murs renvoient de la lumière des lampes, rebonds suivants compris */
const ALBEDO = 0.72;
/** Une paroi en plein air compte pour un bout de ciel ; au soleil, davantage */
const [SHADE, SUNLIT] = [0.35, 0.3];
/** On s'écarte d'autant de la surface (m) */
const OFF = 0.03;
/** De la roche, davantage : dessinée un peu creuse, elle est derrière ses blocs (m) */
const CLEAR = 0.11;

/** Des directions dans un demi-tour de ciel, plus serrées en face, toujours les mêmes */
function hemisphere(count: number): Float64Array {
  const out = new Float64Array(3 * count);
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt((i + 0.5) / count);
    const turn = i * 2.399963;
    out.set(
      [r * Math.cos(turn), r * Math.sin(turn), Math.sqrt(1 - r * r)],
      3 * i,
    );
  }
  return out;
}
const DOMES = [hemisphere(RAYS.fine), hemisphere(RAYS.coarse)] as const;

/** Une lampe n'est pas un point : son ombre se fond un peu (m) */
const SPREAD = [
  [0, 0, 0],
  [0.22, 0.05, 0.1],
  [-0.17, -0.03, 0.18],
  [-0.05, 0.08, -0.24],
] as const;

/** Premier passage, de `from` à `to` : ce qui arrive tout droit des lampes et du soleil */
export function direct(
  { places, normals, coarse }: Samples,
  tracer: Tracer,
  lamps: readonly Lamp[],
  [sx, sy, sz]: readonly [number, number, number],
  from: number,
  to: number,
): Float32Array {
  const out = new Float32Array(STRIDE * (to - from));
  for (let i = from; i < to; i++) {
    const [x, y, z] = [places[3 * i]!, places[3 * i + 1]!, places[3 * i + 2]!];
    const [nx, ny, nz] = [
      ...[normals[3 * i]!, normals[3 * i + 1]!, normals[3 * i + 2]!],
    ] as [number, number, number];
    const o = STRIDE * (i - from);
    for (const lamp of lamps) {
      const [lx, ly, lz] = [lamp.x - x, lamp.y - y, lamp.z - z];
      const d2 = lx * lx + ly * ly + lz * lz;
      if (d2 >= lamp.reach * lamp.reach) {
        continue;
      }
      const d = Math.sqrt(d2);
      const facing = ((nx * lx + ny * ly + nz * lz) / (d || 1)) * 0.9 + 0.1;
      if (facing <= 0) {
        continue;
      }
      const spread = coarse[i] ? 1 : SPREAD.length;
      let seen = 0;
      for (let k = 0; k < spread; k++) {
        const [ax, ay, az] = SPREAD[k]!;
        const [px, py, pz] = [lx + ax, ly + ay, lz + az];
        const far = Math.sqrt(px * px + py * py + pz * pz);
        // (un point de la flamme elle-même se voit toujours)
        if (
          far < 1e-3 ||
          !tracer.blocked(x, y, z, px / far, py / far, pz / far, far)
        ) {
          seen++;
        }
      }
      if (seen === 0) {
        continue;
      }
      const fade = 1 - d2 / (lamp.reach * lamp.reach);
      const power =
        (lamp.power * facing * fade * fade * 4 * seen) / (spread * (d2 + 1.6));
      out[o + lamp.circuit]! += power;
      lamp.color.forEach((c, k) => (out[o + CIRCUITS + k]! += power * c));
    }
    const sun = nx * sx + ny * sy + nz * sz;
    if (sun > 0 && !tracer.blocked(x, y, z, sx, sy, sz, 90)) {
      out[o + SUN] = sun;
    }
    if (!tracer.blocked(x, y, z, 0.02, 1, 0.03, 40)) {
      out[o + ABOVE] = 1;
    }
  }
  return out;
}

/** Ce que renvoie chaque coin de la carte, face par face : une grille d'un mètre */
export interface Cache {
  readonly low: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  /** Pour chaque case et chaque face : `STRIDE` nombres, comme le premier passage */
  readonly slots: Int32Array;
  readonly values: Float32Array;
}

const faceOf = (nx: number, ny: number, nz: number): number => {
  const [ax, ay, az] = [Math.abs(nx), Math.abs(ny), Math.abs(nz)];
  if (ay >= ax && ay >= az) {
    return ny > 0 ? 2 : 3;
  }
  return ax > az ? (nx > 0 ? 0 : 1) : nz > 0 ? 4 : 5;
};

export function cacheOf(
  { count, places, normals }: Samples,
  first: Float32Array,
): Cache {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < 3 * count; i++) {
    low[i % 3] = Math.min(low[i % 3]!, places[i]!);
    high[i % 3] = Math.max(high[i % 3]!, places[i]!);
  }
  const corner = low.map((v) => Math.floor(v)) as [number, number, number];
  const size = high.map((v, k) => Math.floor(v) - corner[k]! + 1) as [
    ...[number, number, number],
  ];
  const slots = new Int32Array(size[0] * size[1] * size[2] * 6).fill(-1);
  const sums: number[] = [];
  const counts: number[] = [];
  for (let i = 0; i < count; i++) {
    const p = 3 * i;
    const cell = [0, 1, 2].map((k) => Math.floor(places[p + k]!) - corner[k]!);
    const face = faceOf(normals[p]!, normals[p + 1]!, normals[p + 2]!);
    const key =
      ((cell[2]! * size[1] + cell[1]!) * size[0] + cell[0]!) * 6 + face;
    let slot = slots[key]!;
    if (slot < 0) {
      slots[key] = slot = counts.length;
      counts.push(0);
      for (let k = 0; k < STRIDE; k++) {
        sums.push(0);
      }
    }
    counts[slot]!++;
    for (let k = 0; k < STRIDE; k++) {
      sums[STRIDE * slot + k]! += first[STRIDE * i + k]!;
    }
  }
  const values = Float32Array.from(
    sums,
    (v, i) => v / counts[Math.floor(i / STRIDE)]!,
  );
  return { low: corner, size, slots, values };
}

/** Second passage : le ciel qu'on voit, et ce que les murs renvoient des lampes */
export function bounce(
  { places, normals, coarse }: Samples,
  tracer: Tracer,
  { low, size, slots, values }: Cache,
  first: Float32Array,
  from: number,
  to: number,
): Float32Array {
  const out = new Float32Array(STRIDE * (to - from));
  const sum = new Float64Array(STRIDE);
  for (let i = from; i < to; i++) {
    const [x, y, z] = [places[3 * i]!, places[3 * i + 1]!, places[3 * i + 2]!];
    const [nx, ny, nz] = [
      ...[normals[3 * i]!, normals[3 * i + 1]!, normals[3 * i + 2]!],
    ] as [number, number, number];
    // Deux directions à plat sur la surface
    const side = Math.abs(ny) < 0.9;
    const long = side ? Math.hypot(nx, nz) : Math.hypot(ny, nz);
    const [ax, ay, az] = side
      ? [nz / long, 0, -nx / long]
      : [0, nz / long, -ny / long];
    const [bx, by, bz] = [
      ...[ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax],
    ] as [number, number, number];
    const dome = DOMES[coarse[i] ? 1 : 0];
    const rays = dome.length / 3;
    sum.fill(0);
    let sky = 0;
    for (let r = 0; r < rays; r++) {
      const [u, v, w] = [dome[3 * r]!, dome[3 * r + 1]!, dome[3 * r + 2]!];
      const dx = ax * u + bx * v + nx * w;
      const dy = ay * u + by * v + ny * w;
      const dz = az * u + bz * v + nz * w;
      const t = tracer.cast(x, y, z, dx, dy, dz, FAR);
      if (t === Infinity) {
        sky += dy > -0.05 ? 1 : SHADE;
        continue;
      }
      // Un peu en deçà du mur touché, puis la case et la face qui y sont
      const back = Math.max(0, t - OFF);
      const a = Math.floor(x + dx * back) - low[0];
      const b = Math.floor(y + dy * back) - low[1];
      const c = Math.floor(z + dz * back) - low[2];
      if (
        a < 0 ||
        b < 0 ||
        c < 0 ||
        a >= size[0] ||
        b >= size[1] ||
        c >= size[2]
      ) {
        continue;
      }
      const slot = slots[((c * size[1] + b) * size[0] + a) * 6 + tracer.side]!;
      if (slot >= 0) {
        const s = STRIDE * slot;
        sky += values[s + ABOVE]! * SHADE + values[s + SUN]! * SUNLIT;
        for (let k = 0; k < SUN; k++) {
          sum[k]! += values[s + k]!;
        }
      }
    }
    const o = STRIDE * (i - from);
    const p = STRIDE * i;
    const back = ALBEDO / rays;
    out[o] = Math.min(1, sky / rays);
    let strongest = 1e-6;
    for (let k = 0; k < SUN; k++) {
      out[o + 1 + k] = first[p + k]! + sum[k]! * back;
      strongest = Math.max(strongest, k < CIRCUITS ? 0 : out[o + 1 + k]!);
    }
    for (let k = CIRCUITS; k < SUN; k++) {
      out[o + 1 + k]! /= strongest;
    }
  }
  return out;
}

/** Tous les points à calculer, et celui de chaque sommet, maillage par maillage */
export interface Sampling {
  readonly samples: Samples;
  readonly of: readonly Uint32Array[];
}

/**
 * Choisit les points : un par sommet du décor, partagé entre les pièces voisines, et un
 * tous les 25 cm sur les objets. Un sommet pris dans l'épaisseur d'un mur prendrait la
 * lumière de l'autre côté : on le ramène alors vers le milieu de sa face.
 */
export function samplesOf(zones: readonly Zone[], tracer: Tracer): Sampling {
  const places: number[] = [];
  const normals: number[] = [];
  const coarse: number[] = [];
  const add = (p: readonly number[], n: readonly number[], loose: number) => {
    places.push(...p);
    normals.push(...n);
    return coarse.push(loose) - 1;
  };
  const known = new Map<number, number>();
  const of = zones.map((zone) => {
    const { count, index, loose } = zone;
    const off = zone.square === ROCK ? CLEAR : OFF;
    // Vers le milieu des faces de ce sommet
    const [inward, faces] = [
      new Float32Array(3 * count),
      new Uint8Array(count),
    ];
    for (let t = 0; t < index.length; t += 3) {
      for (let k = 0; k < 3; k++) {
        let middle = 0;
        for (let c = 0; c < 3; c++) {
          middle += zone.places[3 * index[t + c]! + k]! / 3;
        }
        for (let c = 0; c < 3; c++) {
          const i = index[t + c]!;
          inward[3 * i + k]! += middle - zone.places[3 * i + k]!;
        }
      }
      for (let c = 0; c < 3; c++) {
        faces[index[t + c]!]!++;
      }
    }
    return Uint32Array.from({ length: count }, (_, i) => {
      const p = [0, 1, 2].map((k) => zone.places[3 * i + k]!);
      let n = [0, 1, 2].map((k) => zone.normals[4 * i + k]! / 127);
      const object = Math.min(1, loose[i]!);
      const step = object ? 0.25 : 0.08;
      if (loose[i]) {
        const face = faceOf(n[0]!, n[1]!, n[2]!);
        n = [0, 0, 0];
        n[face >> 1] = face % 2 ? -1 : 1;
      }
      // (une clé entière : la place au pas près, et la direction de la face)
      const key = p.reduce(
        (sum, v) => sum * 8192 + Math.round(v / step) + 4096,
        n.reduce((sum, v) => sum * 9 + Math.round(v * 4) + 4, object * 729),
      );
      const found = known.get(key);
      if (found !== undefined) {
        return found;
      }
      const at = (inwards: number) =>
        p.map(
          (v, k) =>
            v + n[k]! * off + (inward[3 * i + k]! / faces[i]!) * inwards,
        );
      if (loose[i]) {
        const sample = add(at(0.1), n, 1);
        known.set(key, sample);
        return sample;
      }
      const spot = at(0);
      if (!tracer.inside(spot[0]!, spot[1]!, spot[2]!)) {
        const sample = add(at(0.04), n, 0);
        known.set(key, sample);
        return sample;
      }
      const free =
        [0.35, 0.7, 1].map(at).find(([x, y, z]) => {
          return !tracer.inside(x!, y!, z!);
        }) ?? at(1);
      return add(free, n, 0);
    });
  });
  return {
    of,
    samples: {
      count: coarse.length,
      places: Float32Array.from(places),
      normals: Float32Array.from(normals),
      coarse: Uint8Array.from(coarse),
    },
  };
}

/** La plus forte lumière rangée sur un octet ; au-delà, le mur est saturé */
export const BRIGHT = 2.5;

/** Ce que chaque sommet donne à la carte graphique */
export interface Shine {
  /** La teinte, et la part de ciel */
  readonly colors: Uint8Array;
  readonly lamps: Uint8Array;
  readonly tones: Uint8Array;
}

/**
 * Range la lumière dans les sommets : le ciel, les circuits, et leur couleur. `of` :
 * le point de chacun ; nul, le premier pour tous. `out` : où l'écrire, s'il existe déjà
 */
export function shine(
  zone: Zone,
  of: Uint32Array | null,
  light: Float32Array,
  out: Shine = {
    colors: zone.colors.slice(),
    lamps: new Uint8Array(4 * zone.count),
    tones: new Uint8Array(4 * zone.count),
  },
): Shine {
  const { colors, lamps, tones } = out;
  for (let i = 0; i < zone.count; i++) {
    const s = of ? STRIDE * of[i]! : 0;
    colors[4 * i + 3] = Math.round(255 * light[s]!);
    for (let k = 0; k < CIRCUITS; k++) {
      // (la racine garde des nuances dans le sombre)
      const part = Math.min(1, light[s + 1 + k]! / BRIGHT);
      lamps[4 * i + k] = Math.round(255 * Math.sqrt(part));
    }
    for (let k = 0; k < 3; k++) {
      tones[4 * i + k] = Math.round(255 * light[s + TONE + k]!);
    }
    const fire = fireOf(zone.loose[i]!);
    if (fire !== null) {
      // (une flamme s'éclaire d'elle-même, tant que son circuit est allumé)
      lamps[4 * i + fire] = 225;
      tones.fill(255, 4 * i, 4 * i + 3);
    }
  }
  return out;
}
