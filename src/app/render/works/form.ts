import { Color, type Matrix4, Vector3 } from "three/webgpu";

export type Vec = readonly [x: number, y: number, z: number];
export type Span = readonly [from: number, to: number];
export type Axis = "x" | "y" | "z";
export type Face = `${"-" | "+"}${Axis}`;

/**
 * Des faces peintes, avant d'être soudées. Le quatrième octet d'une couleur : ce qui
 * s'allume, en cyan jusqu'à la moitié, de sa propre couleur au-delà.
 */
export interface Form {
  readonly places: number[];
  /** Où l'on est dans le grain de la matière (texels) */
  readonly grains: number[];
  readonly paints: number[];
  readonly index: number[];
}

/** Combien de texels par mètre, dans le sens du fil puis en travers */
const MATTERS = {
  wood: [4, 32],
  metal: [9, 9],
  plain: [0, 0],
} as const satisfies Record<string, readonly [number, number]>;

/** Plus que le plus long des rails, en texels */
const FAR = 4096;

export interface Paint {
  readonly hex: string;
  readonly matter: keyof typeof MATTERS;
  /** De 0 à 1 : combien cette face s'allume avec son mécanisme */
  readonly glow: number;
  /** De sa propre couleur, plutôt qu'en cyan */
  readonly own?: true;
}

export const wood = (hex: string): Paint => ({ hex, matter: "wood", glow: 0 });
export const metal = (hex: string): Paint => ({
  ...{ hex, matter: "metal", glow: 0 },
});
/** Éteinte, elle a cette couleur ; allumée, elle est cyan */
export const lamp = (hex: string, glow = 1): Paint => ({
  ...{ hex, matter: "plain", glow },
});

/** Allumée, elle garde sa couleur, en vive : une flamme, un néon, une diode */
export const beacon = (hex: string, glow = 1): Paint => ({
  ...{ hex, matter: "plain", glow, own: true },
});

const powerOf = ({ glow, own }: Paint): number =>
  Math.floor(127 * glow) + (own ? 128 : 0);

const AXES: readonly Axis[] = ["x", "y", "z"];
const ALL: readonly Face[] = ["-x", "+x", "-y", "+y", "-z", "+z"];

const tones = new Map<string, readonly number[]>();
/** « #rrggbb » en lumière linéaire, de 0 à 255 */
function toneOf(hex: string): readonly number[] {
  let tone = tones.get(hex);
  if (!tone) {
    const { r, g, b } = new Color(hex);
    tone = [r, g, b].map((v) => Math.round(255 * v));
    tones.set(hex, tone);
  }
  return tone;
}

const empty = (): Form => ({ places: [], grains: [], paints: [], index: [] });

const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec): Vec => {
  const long = Math.hypot(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** Un polygone sans creux, dans le sens inverse des aiguilles ; son fil suit son plus grand côté */
function face(form: Form, corners: readonly Vec[], paint: Paint): void {
  const first = form.places.length / 3;
  const edges = corners.map((corner, k) =>
    minus(corners[(k + 1) % corners.length]!, corner),
  );
  const along = unit(
    edges.reduce((best, edge) =>
      dot(edge, edge) > dot(best, best) + 1e-6 ? edge : best,
    ),
  );
  const across = unit(cross(unit(cross(edges[0]!, edges[1]!)), along));
  const [u, v] = MATTERS[paint.matter];
  // (deux planches voisines n'ont pas le même fil ; et jamais de nombre négatif : `hash`)
  const [du, dv] = [FAR + ((first * 13) % 97), FAR + ((first * 7) % 89)];
  const [r, g, b] = toneOf(paint.hex);
  for (const corner of corners) {
    form.places.push(...corner);
    form.grains.push(dot(corner, along) * u + du, dot(corner, across) * v + dv);
    form.paints.push(r!, g!, b!, powerOf(paint));
  }
  for (let k = 1; k + 1 < corners.length; k++) {
    form.index.push(first, first + k, first + k + 1);
  }
}

/** Une boîte, d'un bord à l'autre sur chaque axe ; `without` : les faces qu'on ne verra jamais */
export function box(
  x: Span,
  y: Span,
  z: Span,
  paint: Paint,
  without: readonly Face[] = [],
): Form {
  const form = empty();
  const spans = [x, y, z] as const;
  for (const name of ALL) {
    if (without.includes(name)) {
      continue;
    }
    const k = AXES.indexOf(name[1] as Axis);
    const [i, j] = [(k + 1) % 3, (k + 2) % 3];
    const up = name[0] === "+";
    const [a, b] = [spans[i]!, spans[j]!];
    const corners = (
      [
        [a[0], b[0]],
        [a[1], b[0]],
        [a[1], b[1]],
        [a[0], b[1]],
      ] as const
    ).map(([p, q]) => {
      const at: [number, number, number] = [0, 0, 0];
      at[k] = spans[k]![up ? 1 : 0];
      [at[i], at[j]] = [p, q];
      return at;
    });
    face(form, up ? corners : corners.reverse(), paint);
  }
  return form;
}

/** Les points d'un tour, de `turn` à un tour de plus */
const around = (sides: number, radius: number, turn = 0): [number, number][] =>
  Array.from({ length: sides }, (_, k) => {
    const a = turn + (2 * Math.PI * k) / sides;
    return [radius * Math.cos(a), radius * Math.sin(a)];
  });

export interface Tube {
  readonly axis: Axis;
  readonly radius: number;
  /** Au bout, s'il se resserre */
  readonly tip?: number;
  readonly along: Span;
  readonly sides?: number;
  /** Son milieu, sur les deux autres axes, dans l'ordre x, y, z */
  readonly at?: readonly [number, number];
  readonly caps?: "both" | "from" | "to" | "none";
  /** Tourné d'autant autour de son axe (rad) */
  readonly turn?: number;
}

/** Les deux autres axes, tels que le premier vers le second tourne autour de celui-ci */
function plane(axis: Axis): readonly [k: number, i: number, j: number] {
  const k = AXES.indexOf(axis);
  return [k, (k + 1) % 3, (k + 2) % 3];
}

export function tube(
  { axis, radius, along, at = [0, 0], turn = 0, ...more }: Tube,
  paint: Paint,
): Form {
  const { tip = radius, sides = 8, caps = "both" } = more;
  const form = empty();
  const [k, i, j] = plane(axis);
  // (`at` suit l'ordre x, y, z ; autour de y, le plan est z puis x)
  const [mi, mj] = axis === "y" ? [at[1], at[0]] : at;
  const ring = (r: number, h: number): Vec[] =>
    around(sides, r, turn).map(([a, b]) => {
      const point: [number, number, number] = [0, 0, 0];
      point[k] = h;
      point[i] = mi + a;
      point[j] = mj + b;
      return point;
    });
  const [foot, head] = [ring(radius, along[0]), ring(tip, along[1])];
  for (let s = 0; s < sides; s++) {
    const n = (s + 1) % sides;
    face(
      form,
      tip === 0
        ? [foot[s]!, foot[n]!, head[s]!]
        : [foot[s]!, foot[n]!, head[n]!, head[s]!],
      paint,
    );
  }
  if (caps === "both" || caps === "from") {
    face(form, foot.slice().reverse(), paint);
  }
  if ((caps === "both" || caps === "to") && tip > 0) {
    face(form, head, paint);
  }
  return form;
}

/** Une face plate posée sur une autre, tournée vers `toward` ; ses points sont sur les deux autres axes, dans l'ordre x, y, z */
export function flat(
  points: readonly (readonly [number, number])[],
  toward: Face,
  at: number,
  paint: Paint,
): Form {
  const form = empty();
  const axis = toward[1] as Axis;
  const [k, i, j] = plane(axis);
  const list = points.map(([a, b]) => (axis === "y" ? [b, a] : [a, b]));
  const area = list.reduce((sum, [a, b], n) => {
    const [c, d] = list[(n + 1) % list.length]!;
    return sum + a! * d! - c! * b!;
  }, 0);
  const corners = list.map(([a, b]): Vec => {
    const point: [number, number, number] = [0, 0, 0];
    point[k] = at;
    point[i] = a!;
    point[j] = b!;
    return point;
  });
  face(
    form,
    area > 0 === (toward[0] === "+") ? corners : corners.reverse(),
    paint,
  );
  return form;
}

/** Un disque plat ; avec `hole`, un anneau */
export function disc(
  toward: Face,
  at: number,
  middle: readonly [number, number],
  radius: number,
  paint: Paint,
  { sides = 8, hole = 0, turn = 0 } = {},
): Form {
  const ring = (r: number) =>
    around(sides, r, turn).map(
      ([a, b]) => [middle[0] + a, middle[1] + b] as const,
    );
  if (hole === 0) {
    return flat(ring(radius), toward, at, paint);
  }
  const [out, within] = [ring(radius), ring(hole)];
  return join(
    ...out.map((point, k) => {
      const n = (k + 1) % sides;
      const shape = [point, out[n]!, within[n]!, within[k]!];
      return flat(shape, toward, at, paint);
    }),
  );
}

/** Une boule à facettes */
export function ball(
  [x, y, z]: Vec,
  radius: number,
  paint: Paint,
  sides = 6,
): Form {
  const [low, high] = [-0.5, 0.5].map((v) => y + v * radius);
  const wide = radius * 0.94;
  const part = (along: Span, from: number, to: number) =>
    tube(
      {
        ...{ axis: "y", at: [x, z], along, sides, caps: "none" },
        ...{ radius: from, tip: to },
      },
      paint,
    );
  // (la pointe du bas se retourne : un tube part toujours de sa base)
  const foot = turned(part([high!, y + radius], wide, 0), "x", Math.PI, [
    ...([x, y, z] as const),
  ]);
  return join(
    foot,
    part([low!, high!], wide, wide),
    part([high!, y + radius], wide, 0),
  );
}

export function join(...forms: readonly Form[]): Form {
  const all = empty();
  for (const { places, grains, paints, index } of forms) {
    const first = all.places.length / 3;
    places.forEach((v) => all.places.push(v));
    grains.forEach((v) => all.grains.push(v));
    paints.forEach((v) => all.paints.push(v));
    index.forEach((v) => all.index.push(v + first));
  }
  return all;
}

/** Déplacée ; l'originale ne change pas */
export function moved(form: Form, matrix: Matrix4): Form {
  const at = new Vector3();
  const places: number[] = [];
  for (let k = 0; k < form.places.length; k += 3) {
    at.fromArray(form.places, k).applyMatrix4(matrix);
    places.push(at.x, at.y, at.z);
  }
  return { ...form, places };
}

/** Glissée d'autant */
export const slid = (form: Form, [dx, dy, dz]: Vec): Form => ({
  ...form,
  places: form.places.map((v, k) => v + [dx, dy, dz][k % 3]!),
});

/** Tournée autour d'un axe qui passe par `pivot` (rad) */
export function turned(
  form: Form,
  axis: Axis,
  angle: number,
  pivot: Vec = [0, 0, 0],
): Form {
  const [, i, j] = plane(axis);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const places = form.places.slice();
  for (let k = 0; k < places.length; k += 3) {
    const [a, b] = [places[k + i]! - pivot[i]!, places[k + j]! - pivot[j]!];
    places[k + i] = pivot[i]! + a * cos - b * sin;
    places[k + j] = pivot[j]! + a * sin + b * cos;
  }
  return { ...form, places };
}

export const trianglesOf = ({ index }: Form): number => index.length / 3;
