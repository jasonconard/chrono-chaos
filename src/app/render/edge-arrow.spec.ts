import { edgeOf } from "./edge-arrow";

const WIDE = { tan: 0.6, aspect: 2 };

describe("la flèche au bord de l'écran", () => {
  it("se tait quand le but est à l'écran", () => {
    expect(edgeOf({ x: 0, y: 0, z: -10 }, WIDE)).toBeNull();
    expect(edgeOf({ x: 8, y: 0, z: -10 }, WIDE)).toBeNull();
  });

  it("montre le côté où se tourner, même derrière", () => {
    const right = edgeOf({ x: 20, y: 0, z: -5 }, WIDE)!;
    expect(right.x).toBeGreaterThan(0.4);
    expect(right.turn).toBeCloseTo(0);
    const left = edgeOf({ x: -3, y: 0, z: 10 }, WIDE)!;
    expect(left.x).toBeLessThan(-0.4);
    expect(Math.abs(left.turn)).toBeCloseTo(Math.PI);
    const up = edgeOf({ x: 0, y: 20, z: -5 }, WIDE)!;
    expect(up.y).toBeGreaterThan(0.2);
  });

  it("choisit un côté quand le but est juste derrière, ou plus haut derrière", () => {
    const behind = edgeOf({ x: 0, y: 0, z: 10 }, WIDE)!;
    expect(Math.abs(behind.x)).toBeGreaterThan(0.4);
    // (se tourner d'abord : lever les yeux ne servirait à rien)
    const high = edgeOf({ x: 1, y: 6, z: 10 }, WIDE)!;
    expect(Math.abs(high.x)).toBeGreaterThan(Math.abs(high.y));
  });
});
