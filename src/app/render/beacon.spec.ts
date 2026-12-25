import { edgeOf } from "./beacon";

/** Une image deux fois plus large que haute, 90° de haut */
const VIEW = { x: 2, y: 1 };

describe("un repère au bord de l'image", () => {
  it("reste où il est quand on voit ce qu'il montre", () => {
    expect(edgeOf({ x: 0, y: 0, z: -10 }, VIEW)).toBeNull();
    expect(edgeOf({ x: 10, y: 2, z: -10 }, VIEW)).toBeNull();
  });

  it("se range du côté où regarder", () => {
    const right = edgeOf({ x: 30, y: 0, z: -10 }, VIEW)!;
    expect(right.x).toBeGreaterThan(0.6);
    expect(Math.abs(right.y)).toBeLessThan(0.05);
    expect(right.turn).toBeCloseTo(0, 1);
    const left = edgeOf({ x: -30, y: 0, z: -10 }, VIEW)!;
    expect(left.x).toBeLessThan(-0.6);
    expect(Math.abs(left.turn)).toBeCloseTo(Math.PI, 1);
  });

  it("choisit un côté pour ce qui est derrière, jamais le milieu", () => {
    for (const x of [-0.01, 0, 0.01, -4, 4]) {
      const at = edgeOf({ x, y: -1, z: 10 }, VIEW)!;
      expect(Math.abs(at.x)).toBeGreaterThan(0.5);
      expect(Math.abs(at.y)).toBeLessThan(0.6);
    }
  });

  it("ne descend jamais sur la barre de vie, ni ne monte sur le score", () => {
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const at = edgeOf(
        { x: Math.cos(a) * 99, y: Math.sin(a) * 99, z: -1 },
        VIEW,
      )!;
      expect(Math.abs(at.y)).toBeLessThanOrEqual(0.6);
      expect(Math.abs(at.x)).toBeLessThanOrEqual(0.7);
    }
  });
});
