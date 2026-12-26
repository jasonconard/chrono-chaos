import {
  type Form,
  type Vec,
  ball,
  box,
  disc,
  flat,
  join,
  beacon,
  lamp,
  metal,
  slid,
  trianglesOf,
  tube,
  turned,
  wood,
} from "./form";

const point = ({ places }: Form, k: number): Vec => [
  ...([places[3 * k]!, places[3 * k + 1]!, places[3 * k + 2]!] as const),
];

/** Le volume enfermé : positif si toutes les faces regardent dehors */
function volume(form: Form): number {
  let sum = 0;
  for (let t = 0; t < form.index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => point(form, form.index[t + k]!));
    sum +=
      a![0] * (b![1] * c![2] - b![2] * c![1]) -
      a![1] * (b![0] * c![2] - b![2] * c![0]) +
      a![2] * (b![0] * c![1] - b![1] * c![0]);
  }
  return sum / 6;
}
/** Vers où regarde le premier triangle, sur cet axe */
function looks(form: Form, axis: 0 | 1 | 2): number {
  const [a, b, c] = [0, 1, 2].map((k) => point(form, form.index[k]!));
  const [i, j] = [(axis + 1) % 3, (axis + 2) % 3];
  return Math.sign(
    (b![i]! - a![i]!) * (c![j]! - a![j]!) -
      (b![j]! - a![j]!) * (c![i]! - a![i]!),
  );
}

describe("les formes des mécanismes", () => {
  const paint = wood("#806040");

  it("tourne toutes ses faces vers le dehors", () => {
    expect(volume(box([1, 3], [0, 1], [2, 2.5], paint))).toBeCloseTo(1);
    for (const axis of ["x", "y", "z"] as const) {
      const shape = { axis, radius: 1, along: [1, 3], at: [4, 5] } as const;
      const full = volume(tube({ ...shape, sides: 24 }, paint));
      expect(full).toBeGreaterThan(6);
      expect(full).toBeLessThan(6.3);
      expect(volume(tube({ ...shape, tip: 0 }, paint))).toBeGreaterThan(1.7);
    }
    const round = volume(ball([1, 2, 3], 1, paint, 12));
    expect(round).toBeGreaterThan(3);
    expect(round).toBeLessThan(4.2);
  });

  it("place un tube où on le demande, quel que soit son axe", () => {
    const { places } = tube(
      { axis: "y", radius: 0.1, along: [0, 1], at: [3, 7], sides: 8 },
      paint,
    );
    const mean = (k: number) =>
      places.filter((_, n) => n % 3 === k).reduce((a, b) => a + b, 0) /
      (places.length / 3);
    expect(mean(0)).toBeCloseTo(3);
    expect(mean(2)).toBeCloseTo(7);
  });

  it("oublie les faces qu'on ne verra pas", () => {
    const some = box([0, 1], [0, 1], [0, 1], paint, ["-y", "+z"]);
    expect(trianglesOf(some)).toBe(8);
  });

  it("pose une face plate du bon côté, dans un sens ou dans l'autre", () => {
    const square = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const;
    for (const [axis, name] of [
      [0, "x"],
      [1, "y"],
      [2, "z"],
    ] as const) {
      expect(looks(flat(square, `+${name}`, 0, paint), axis)).toBe(1);
      expect(looks(flat(square, `-${name}`, 0, paint), axis)).toBe(-1);
    }
    const ring = disc("+y", 0.5, [2, 3], 1, paint, { hole: 0.5 });
    expect(looks(ring, 1)).toBe(1);
    expect(ring.places[1]).toBe(0.5);
    expect(trianglesOf(ring)).toBe(16);
  });

  it("dit ce qui s'allume, et garde les autres mats", () => {
    const { paints } = join(
      flat([[0, 0], [1, 0], [1, 1]], "+y", 0, metal("#ffffff")), // prettier-ignore
      flat([[0, 0], [1, 0], [1, 1]], "+y", 0, lamp("#000000")), // prettier-ignore
      flat([[0, 0], [1, 0], [1, 1]], "+y", 0, beacon("#ff0000")), // prettier-ignore
    );
    expect(paints.slice(0, 4)).toEqual([255, 255, 255, 0]);
    // (jusqu'à la moitié : en cyan ; au-delà : de sa propre couleur)
    expect(paints.slice(12, 16)).toEqual([0, 0, 0, 127]);
    expect(paints.slice(24, 28)).toEqual([255, 0, 0, 255]);
  });

  it("n'a jamais de grain négatif : la carte graphique le lirait mal", () => {
    const far = box([-30, 30], [-3, 3], [-30, 30], paint);
    expect(Math.min(...far.grains)).toBeGreaterThan(0);
  });

  it("se déplace sans toucher à l'original", () => {
    const one = box([0, 1], [0, 1], [0, 1], paint);
    const before = one.places.slice();
    expect(slid(one, [1, 2, 3]).places.slice(0, 3)).toEqual([
      ...[before[0]! + 1, before[1]! + 2, before[2]! + 3],
    ]);
    const half = turned(one, "y", Math.PI, [0.5, 0, 0.5]);
    expect(volume(half)).toBeCloseTo(1);
    expect(Math.max(...half.places)).toBeCloseTo(1);
    expect(one.places).toEqual(before);
  });
});
