import { BufferAttribute, BufferGeometry, MathUtils } from "three/webgpu";
import {
  DRAWN,
  type EyeTrace,
  type MouthTrace,
  type Move,
  MOVES,
  placeOf,
  type Posed,
  TOP,
} from "./airs";

/** La fiche d'un visage de la troupe (assets/cast/visages.json, écrite par design/roster/visages.py) */
export interface FaceSheet {
  readonly oeil: EyeTrace;
  readonly bouche: MouthTrace;
  /** Là où ils commencent (m) */
  readonly sourcils: number;
  /** La tête : agrandie, descendue (m), puis tout le corps à l'échelle */
  readonly tete: readonly [number, number, number];
  /** Les sommets de chaque morceau, par suites : le premier, combien… */
  readonly peau: readonly number[];
  /** Sourcils, moustache, barbe : ils suivent la peau */
  readonly poses: readonly number[];
  readonly cils: readonly number[];
}

/** Ce qu'un air déplace : des sommets, par suites, et leur écart (x, y, z, en dixièmes de millimètre) */
interface Geste {
  readonly sommets: readonly number[];
  readonly ecarts: readonly number[];
}
export type Gestes = Readonly<Partial<Record<Move, Geste>>>;

/** Une tête de robot, d'animal ou d'alien : des volumes qui bougent, et parfois une bouche peinte (design/roster/gestes.py) */
export interface SolidSheet extends Partial<
  Pick<FaceSheet, "bouche" | "tete" | "peau">
> {
  readonly gestes: Gestes;
  /** Les paupières en coque, qui se referment autour d'un globe */
  readonly paupieres?: readonly number[];
}

/** Les déplacements de tous les sommets, un tableau par mouvement (MOVES) */
export function movesOf(
  mesh: BufferGeometry,
  gestes: Gestes,
): readonly Float32Array[] {
  const { count } = mesh.attributes["position"]!;
  return MOVES.map((move) => {
    const all = new Float32Array(count * 3);
    const { sommets, ecarts } = gestes[move] ?? { sommets: [], ecarts: [] };
    listed(sommets).forEach((at, i) => {
      for (let axis = 0; axis < 3; axis++) {
        all[at * 3 + axis] = ecarts[i * 3 + axis]! / 10_000;
      }
    });
    return all;
  });
}

/**
 * De combien tournent les normales quand ces sommets ont bougé : sans cela, une paupière
 * fermée garde l'éclairage de l'œil ouvert, et paraît froissée
 */
export function turned(
  mesh: BufferGeometry,
  shift: Float32Array,
  lids: readonly number[],
): Float32Array {
  const place = mesh.attributes["position"]!;
  const normal = mesh.attributes["normal"]!;
  const order = mesh.index!;
  const by = new Float32Array(place.count * 3);
  const at = (v: number, axis: number) =>
    place.getComponent(v, axis) + shift[v * 3 + axis]!;
  const shells = new Set(listed(lids));
  const moved = (v: number) =>
    shells.has(v) && !!(shift[v * 3] || shift[v * 3 + 1] || shift[v * 3 + 2]);
  // (deux sommets au même endroit, de part et d'autre d'une couture, tournent ensemble)
  const key = (v: number) =>
    [0, 1, 2].map((axis) => Math.round(at(v, axis) * 2e3)).join();
  const sums = new Map<string, number[]>();
  const spots = new Set<number>();
  for (let i = 0; i < order.count; i += 3) {
    const [a, b, c] = [order.getX(i), order.getX(i + 1), order.getX(i + 2)];
    if (!moved(a) && !moved(b) && !moved(c)) {
      continue;
    }
    const [ux, uy, uz] = [0, 1, 2].map((k) => at(b, k) - at(a, k));
    const [vx, vy, vz] = [0, 1, 2].map((k) => at(c, k) - at(a, k));
    const face = [
      uy! * vz! - uz! * vy!,
      uz! * vx! - ux! * vz!,
      ux! * vy! - uy! * vx!,
    ];
    for (const v of [a, b, c]) {
      const sum = sums.get(key(v)) ?? [0, 0, 0];
      face.forEach((part, k) => (sum[k]! += part));
      sums.set(key(v), sum);
      spots.add(v);
    }
  }
  for (const v of spots) {
    const sum = sums.get(key(v))!;
    const long = Math.hypot(sum[0]!, sum[1]!, sum[2]!);
    if (moved(v) && long > 0) {
      for (let k = 0; k < 3; k++) {
        by[v * 3 + k] = sum[k]! / long - normal.getComponent(v, k);
      }
    }
  }
  return by;
}

/**
 * La couleur des paupières en pleine lumière (sRGB, de 0 à 255) : fermées, elles montrent
 * aussi leur dessous, peint dans l'ombre. La moyenne de leur quart le plus clair
 */
export function lidTint(
  mesh: BufferGeometry,
  lids: readonly number[],
  { data, width, height }: Picture,
): readonly number[] {
  const uv = mesh.attributes["uv"]!;
  const spot = (part: number, size: number) =>
    Math.min(size - 1, Math.max(0, Math.floor(part * size)));
  const seen = listed(lids)
    .map((v) => {
      const row = spot(uv.getY(v), height);
      const at = (row * width + spot(uv.getX(v), width)) * 4;
      return [data[at]!, data[at + 1]!, data[at + 2]!];
    })
    .sort((a, b) => light(b) - light(a));
  const best = seen.slice(0, Math.ceil(seen.length / 4));
  return [0, 1, 2].map(
    (k) => best.reduce((sum, one) => sum + one[k]!, 0) / best.length,
  );
}

const light = (one: readonly number[]) =>
  one.reduce((sum, part) => sum + part, 0);

/** Loin de tout : ni œil ni sourcil dans le dessin */
const NOWHERE = 9;
const NO_EYE: EyeTrace = {
  ...{ ox: NOWHERE, oz: 1.8, ow: 0.001, oh: 0, cap: 0, ob: 0, tilt: 0 },
};

/** La fiche d'une bouche peinte, sur une tête dont les yeux sont en volume ; nulle s'il n'y en a pas */
export function mouthOnly(sheet: SolidSheet): FaceSheet | null {
  const { bouche, tete, peau } = sheet;
  return bouche && tete && peau
    ? {
        ...{ oeil: NO_EYE, sourcils: NOWHERE, poses: [], cils: [] },
        ...{ bouche, tete, peau },
      }
    : null;
}

/** Un visage remis à plat : comme ceux du créateur, prêt pour airs.ts */
export interface FlatFace {
  /** La peau, ses UV dans le dessin d'un visage du créateur */
  readonly head: BufferGeometry;
  readonly posed: readonly Posed[];
  /** Pour chaque sommet de la peau, puis des morceaux posés : le sien dans le modèle */
  readonly places: readonly number[];
  /** Par sommet de la peau : 1 là où elle bouge */
  readonly alive: Uint8Array;
}

/** L'agrandissement de la tête part de cette hauteur, et sa profondeur de ce milieu (m) */
const NECK = 1.66;
const MIDDLE = 0.03;
/** Derrière les oreilles, la peau se déroule sur les côtés */
const UNROLL = 1.5;
/** Ce qui bouge : du menton aux sourcils, sans les tempes (m) */
const ALIVE = { side: 0.078, under: 0.03, over: 0.028 } as const;
/** Une bouche seule ne vit pas plus haut (m) */
const LIPS = 0.045;

export function listed(runs: readonly number[]): number[] {
  const all: number[] = [];
  for (let i = 0; i < runs.length; i += 2) {
    for (let k = 0; k < runs[i + 1]!; k++) {
      all.push(runs[i]! + k);
    }
  }
  return all;
}

/** Reprend un visage de la troupe aux mesures du créateur, sans toucher au modèle */
export function flatten(mesh: BufferGeometry, sheet: FaceSheet): FlatFace {
  const skin = listed(sheet.peau);
  const head = partOf(mesh, skin);
  const [big, low, scale] = sheet.tete;
  const spot = mesh.attributes["position"]!;
  const drawn = (at: number): Spot => {
    const across = spot.getX(at) / scale / big;
    const behind = Math.max(0, MIDDLE - spot.getZ(at) / scale);
    return {
      x: (across < 0 ? -1 : 1) * (Math.abs(across) + behind * UNROLL),
      z: NECK + (spot.getY(at) / scale + low - NECK) / big,
    };
  };

  const uv = new Float32Array(skin.length * 2);
  const alive = new Uint8Array(skin.length);
  const [bottom, top] = [
    sheet.bouche.mz - ALIVE.under,
    sheet.sourcils < NOWHERE
      ? sheet.sourcils + ALIVE.over
      : sheet.bouche.mz + LIPS,
  ];
  skin.forEach((at, i) => {
    const { x, z } = drawn(at);
    uv[i * 2] = (DRAWN.middle + x * DRAWN.scale) / DRAWN.size;
    uv[i * 2 + 1] = (DRAWN.top + (TOP - z) * DRAWN.scale) / DRAWN.size;
    alive[i] = Number(Math.abs(x) < ALIVE.side && z > bottom && z < top);
  });
  head.setAttribute("uv", new BufferAttribute(uv, 2));

  const hook = hooks(head);
  const places = [...skin];
  const posed: Posed[] = [];
  for (const [runs, lashes] of [
    [sheet.poses, false],
    [sheet.cils, true],
  ] as const) {
    const own = listed(runs);
    if (own.length) {
      const geometry = new BufferGeometry();
      const anchors = new Uint16Array(own.length * 4);
      const shares = new Uint16Array(own.length * 4);
      own.forEach((at, i) => {
        hook(drawn(at)).forEach(([from, share], k) => {
          anchors[i * 4 + k] = from;
          shares[i * 4 + k] = Math.round(share * 65535);
        });
      });
      geometry.setAttribute(
        "position",
        new BufferAttribute(new Float32Array(own.length * 3), 3),
      );
      geometry.setAttribute("_ancre", new BufferAttribute(anchors, 4));
      geometry.setAttribute("_part", new BufferAttribute(shares, 4));
      posed.push({ geometry, lashes });
      places.push(...own);
    }
  }
  return { head, posed, places, alive };
}

/** Ces sommets et les triangles qu'ils font entre eux */
function partOf(mesh: BufferGeometry, own: readonly number[]): BufferGeometry {
  const from = mesh.attributes["position"]!;
  const places = new Float32Array(own.length * 3);
  const mine = new Map<number, number>();
  own.forEach((at, i) => {
    places.set([from.getX(at), from.getY(at), from.getZ(at)], i * 3);
    mine.set(at, i);
  });
  const order: number[] = [];
  const index = mesh.index!;
  for (let i = 0; i < index.count; i += 3) {
    const corners = [0, 1, 2].map((k) => mine.get(index.getX(i + k)));
    if (corners.every((one) => one !== undefined)) {
      order.push(...(corners as number[]));
    }
  }
  const part = new BufferGeometry();
  part.setAttribute("position", new BufferAttribute(places, 3));
  part.setIndex(order);
  return part;
}

type Spot = Readonly<{ x: number; z: number }>;
type Hook = readonly (readonly [from: number, share: number])[];

const cross = (a: Spot, b: Spot, c: Spot): number =>
  (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);

/** À quels sommets de la peau tient un point du dessin ; hors d'elle, au plus proche */
function hooks(head: BufferGeometry): (at: Spot) => Hook {
  const uv = head.attributes["uv"]!;
  const spots = Array.from({ length: uv.count }, (_, i) => placeOf(uv, i));
  const order = head.index!;
  return (at) => {
    for (let i = 0; i < order.count; i += 3) {
      const ids = [0, 1, 2].map((k) => order.getX(i + k));
      const [a, b, c] = ids.map((id) => spots[id]!) as [Spot, Spot, Spot];
      const area = cross(a, b, c);
      if (area < 1e-10) {
        continue;
      }
      const shares = [cross(at, b, c), cross(a, at, c), cross(a, b, at)].map(
        (one) => one / area,
      );
      if (shares.every((share) => share >= -1e-6)) {
        return ids.map((id, k) => [id, Math.max(0, shares[k]!)] as const);
      }
    }
    let nearest = 0;
    let best = Infinity;
    spots.forEach(({ x, z }, i) => {
      const far = (x - at.x) ** 2 + (z - at.z) ** 2;
      if (far < best) {
        [nearest, best] = [i, far];
      }
    });
    return [[nearest, 1]];
  };
}

/** Des pixels, quatre octets chacun */
export type Picture = Pick<ImageData, "width" | "height" | "data">;

/**
 * Redessine le visage à plat, au format du créateur, en relisant l'atlas du personnage :
 * une paupière peut alors aller lire la peau d'à côté sans tomber dans une manche.
 */
export function paintFlat(
  { head, places, alive }: FlatFace,
  mesh: BufferGeometry,
  atlas: Picture,
): Uint8Array {
  const { size } = DRAWN;
  const out = new Uint8Array(size * size * 4);
  const drawn = head.attributes["uv"]!;
  const from = mesh.attributes["uv"]!;
  const order = head.index!;
  for (let i = 0; i < order.count; i += 3) {
    const ids = [0, 1, 2].map((k) => order.getX(i + k));
    if (!ids.some((id) => alive[id])) {
      continue;
    }
    const [a, b, c] = ids.map((id) => ({
      x: drawn.getX(id) * size - 0.5,
      z: drawn.getY(id) * size - 0.5,
    })) as [Spot, Spot, Spot];
    // (vu de face seulement : le dessous du menton passerait par-dessus)
    const area = -cross(a, b, c);
    if (area < 1e-6) {
      continue;
    }
    const uvs = ids.map((id) => [
      from.getX(places[id]!),
      from.getY(places[id]!),
    ]);
    const span = (one: number, two: number, three: number) => [
      Math.max(0, Math.floor(Math.min(one, two, three))),
      Math.min(size - 1, Math.ceil(Math.max(one, two, three))),
    ];
    const [left, right] = span(a.x, b.x, c.x) as [number, number];
    const [up, down] = span(a.z, b.z, c.z) as [number, number];
    for (let z = up; z <= down; z++) {
      for (let x = left; x <= right; x++) {
        const at = { x, z };
        const one = -cross(at, b, c) / area;
        const two = -cross(a, at, c) / area;
        const three = 1 - one - two;
        if (one < -0.001 || two < -0.001 || three < -0.001) {
          continue;
        }
        sample(
          atlas,
          one * uvs[0]![0]! + two * uvs[1]![0]! + three * uvs[2]![0]!,
          one * uvs[0]![1]! + two * uvs[1]![1]! + three * uvs[2]![1]!,
          out,
          (z * size + x) * 4,
        );
      }
    }
  }
  spread(out, size);
  return out;
}

/** La couleur entre quatre pixels */
function sample(
  { width, height, data }: Picture,
  u: number,
  v: number,
  out: Uint8Array,
  to: number,
): void {
  const x = MathUtils.clamp(u * width - 0.5, 0, width - 1);
  const y = MathUtils.clamp(v * height - 0.5, 0, height - 1);
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const [dx, dy] = [x - left, y - top];
  const right = Math.min(left + 1, width - 1);
  const below = Math.min(top + 1, height - 1);
  for (let k = 0; k < 3; k++) {
    const high =
      data[(top * width + left) * 4 + k]! * (1 - dx) +
      data[(top * width + right) * 4 + k]! * dx;
    const low =
      data[(below * width + left) * 4 + k]! * (1 - dx) +
      data[(below * width + right) * 4 + k]! * dx;
    out[to + k] = Math.round(high * (1 - dy) + low * dy);
  }
  out[to + 3] = 255;
}

/** Étale la couleur des bords dans le vide : de loin, il se mêlerait au visage */
function spread(out: Uint8Array, size: number): void {
  const copy = (from: number, to: number) => {
    out.copyWithin(to * 4, from * 4, from * 4 + 4);
  };
  const filled = (at: number) => out[at * 4 + 3]! > 0;
  const rows: number[] = [];
  for (let y = 0; y < size; y++) {
    const start = y * size;
    let first = 0;
    while (first < size && !filled(start + first)) {
      first++;
    }
    if (first === size) {
      continue;
    }
    rows.push(y);
    for (let x = first - 1; x >= 0; x--) {
      copy(start + first, start + x);
    }
    for (let x = first + 1; x < size; x++) {
      if (!filled(start + x)) {
        copy(start + x - 1, start + x);
      }
    }
  }
  if (!rows.length) {
    return;
  }
  let near = 0;
  for (let y = 0; y < size; y++) {
    while (near < rows.length - 1 && rows[near]! < y) {
      near++;
    }
    const from = rows[near]!;
    if (from !== y) {
      const start = from * size * 4;
      out.copyWithin(y * size * 4, start, start + size * 4);
    }
  }
}
