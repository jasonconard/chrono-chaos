import { Measures, reportText } from "./measures";

const AT = { x: 1.04, y: 0, z: -2 };
const run = (all: Measures, seconds: number, dt: number, at = AT) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    all.frame(dt, at);
  }
};

describe("les mesures au casque", () => {
  it("oublie les deux premières secondes, puis compte les images", () => {
    const all = new Measures("Froidecuisse", 72);
    run(all, 2, 1 / 10);
    run(all, 3, 1 / 72);
    const [empty] = all.report().runs;
    expect(empty!.fps).toBeCloseTo(72, 0);
    expect(empty!.late).toBeCloseTo(0);
  });

  it("une image sur deux manquée, c'est la moitié en retard", () => {
    const all = new Measures("x", 72);
    run(all, 2, 1 / 72);
    run(all, 3, 2 / 72);
    expect(all.report().runs[0]!.late).toBeCloseTo(0.5, 1);
  });

  it("retient la pire seconde, et où", () => {
    const all = new Measures("x", 72);
    run(all, 5, 1 / 72);
    run(all, 1.5, 1 / 30, { x: 9, y: 3, z: 9 });
    run(all, 3, 1 / 72);
    const { worst, at } = all.report().runs[0]!;
    expect(worst).toBeLessThan(45);
    expect(at).toEqual({ x: 9, y: 3, z: 9 });
  });

  it("sépare la carte vide de la carte avec du monde", () => {
    const all = new Measures("Froidecuisse", 72);
    run(all, 4, 1 / 72);
    all.scene(120, 200_000);
    all.crowd(9);
    run(all, 4, 1 / 36);
    all.scene(180, 350_000);
    const { runs } = all.report();
    expect(runs.map(({ people }) => people)).toEqual([0, 9]);
    expect(runs[0]!.calls).toBe(120);
    expect(runs[1]!.triangles).toBe(350_000);
    const text = reportText(all.report());
    expect(text).toContain("Froidecuisse");
    expect(text).toContain("9 personnages");
  });

  it("une pause ne compte pas comme un retard", () => {
    const all = new Measures("x", 72);
    run(all, 4, 1 / 72);
    all.rest();
    all.frame(30, AT);
    run(all, 3, 1 / 72);
    expect(all.report().runs[0]!.late).toBeCloseTo(0);
  });

  it("rien à dire d'une visite trop courte", () => {
    const all = new Measures("x", 72);
    run(all, 1, 1 / 72);
    expect(all.report().runs).toEqual([]);
  });
});
