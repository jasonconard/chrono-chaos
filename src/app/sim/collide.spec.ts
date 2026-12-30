import { BODY, Body, moveBody, surfaceAt } from "./collide";
import { MOVE } from "./player";
import type { Block } from "./room";

const FLOOR: Block = { look: "floor", min: [-20, -1, -20], max: [20, 0, 20] };
const solid = (min: Block["min"], max: Block["max"]): Block => ({
  look: "wall",
  min,
  max,
});
const body = (over: Partial<Body> = {}): Body => ({
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  grounded: true,
  ...over,
});
const run = (b: Body, blocks: Block[], steps: number, each?: () => void) => {
  for (let i = 0; i < steps; i++) {
    each?.();
    moveBody(b, blocks, 1 / 60);
  }
  return b;
};

describe("moveBody", () => {
  it("s'arrête contre un mur, à un rayon de distance", () => {
    const b = body();
    run(b, [FLOOR, solid([2, 0, -5], [3, 4, 5])], 60, () => (b.vx = 6));
    expect(b.x).toBeCloseTo(2 - BODY.radius, 4);
  });

  it("glisse le long du mur au lieu de s'y coller", () => {
    const b = body();
    run(b, [FLOOR, solid([2, 0, -9], [3, 4, 9])], 60, () => {
      b.vx = 6;
      b.vz = 3;
    });
    expect(b.z).toBeCloseTo(3, 4);
  });

  it("ressort d'un bloc où il se trouve enfoncé", () => {
    const b = run(body({ x: 2.2 }), [FLOOR, solid([2, 0, -5], [6, 4, 5])], 1);
    expect(b.x).toBeCloseTo(2 - BODY.radius, 4);
  });

  it("tombe et se pose sur le sol", () => {
    const b = body({ y: 2, grounded: false });
    run(b, [FLOOR], 60, () => (b.vy -= 20 / 60));
    expect(b).toMatchObject({ y: 0, vy: 0, grounded: true });
  });

  it("quitte le sol en passant le bord d'une plateforme", () => {
    const b = body({ y: 2 });
    run(b, [FLOOR, solid([-1, 0, -1], [1, 2, 1])], 20, () => (b.vx = 6));
    expect(b.grounded).toBe(false);
  });

  it("monte une marche basse sans sauter", () => {
    const b = body();
    run(b, [FLOOR, solid([1, 0, -5], [9, 0.3, 5])], 30, () => (b.vx = 6));
    expect(b.y).toBeCloseTo(0.3, 6);
    expect(b.x).toBeCloseTo(3, 4);
  });

  it("franchit un obstacle bas juste en avançant, jusqu'à 55 cm", () => {
    const climb = (high: number, over: Partial<Body> = {}) => {
      const b = body(over);
      run(b, [FLOOR, solid([1, 0, -5], [9, high, 5])], 30, () => (b.vx = 6));
      return b.y;
    };
    expect(climb(0.5)).toBeCloseTo(0.5, 6);
    expect(climb(0.55)).toBeCloseTo(0.55, 6);
    expect(climb(0.6)).toBe(0);
  });

  it("ne monte pas sans sauter sur l'appui d'une fenêtre qui donne sur le vide", () => {
    const sill = {
      ...solid([1, 0, -5], [1.35, 0.45, 5]),
      brink: true as const,
    };
    const b = body();
    run(b, [FLOOR, sill], 30, () => (b.vx = 6));
    expect(b).toMatchObject({ y: 0 });
    expect(b.x).toBeCloseTo(1 - BODY.radius, 4);
  });

  it("n'attrape pas un rebord plus haut qu'avant en l'air", () => {
    const b = body({ y: 0.5, grounded: false });
    run(b, [FLOOR, solid([0.5, 0, -5], [9, 1, 5])], 10, () => {
      b.vx = 6;
      b.vy = 0;
    });
    expect(b.x).toBeCloseTo(0.5 - BODY.radius, 4);
  });

  it("est bloqué par une caisse trop haute pour une marche", () => {
    const b = body();
    run(b, [FLOOR, solid([1, 0, -5], [9, 1.2, 5])], 30, () => (b.vx = 6));
    expect(b).toMatchObject({ y: 0 });
    expect(b.x).toBeCloseTo(1 - BODY.radius, 4);
  });

  it("se cogne la tête sous un linteau", () => {
    const b = body({ vy: 6, grounded: false });
    run(b, [FLOOR, solid([-1, 2, -1], [1, 3, 1])], 5);
    expect(b.y).toBeCloseTo(2 - BODY.height, 6);
    expect(b.vy).toBe(0);
  });

  it("passe sous un linteau", () => {
    const b = body();
    run(b, [FLOOR, solid([1, 2, -1], [2, 3, 1])], 60, () => (b.vx = 6));
    expect(b.x).toBeCloseTo(6, 4);
  });

  describe("sur une rampe", () => {
    const ramp: Block = {
      look: "wall",
      min: [1, 0, -2],
      max: [5, 2, 2],
      rise: "x+",
    };

    it("lit la hauteur de la pente", () => {
      expect(surfaceAt(ramp, 1, 0)).toBe(0);
      expect(surfaceAt(ramp, 3, 0)).toBe(1);
      expect(surfaceAt({ ...ramp, rise: "x-" }, 2, 0)).toBe(1.5);
      expect(surfaceAt({ ...ramp, rise: "z-" }, 2, -2)).toBe(2);
    });

    it("monte puis redescend en gardant les pieds au sol", () => {
      const b = body();
      let flying = 0;
      const count = () => (flying += b.grounded ? 0 : 1);
      run(b, [FLOOR, ramp], 30, () => {
        b.vx = 6;
        count();
      });
      expect(b.y).toBeCloseTo(1, 2);
      run(b, [FLOOR, ramp], 30, () => {
        b.vx = -6;
        count();
      });
      expect(b.y).toBeCloseTo(0, 2);
      expect(flying).toBe(0);
    });

    /** Court vers le haut et saute : l'enfoncement le plus profond, pas à pas */
    const leap = (blocks: Block[], b: Body, steps: number) => {
      const high = blocks.find(({ rise }) => rise)!;
      Object.assign(b, { vy: MOVE.jump, grounded: false });
      let sunk = 0;
      let peak = -Infinity;
      for (let i = 0; i < steps; i++) {
        b.vx = 6.5;
        b.vy -= b.grounded ? 0 : MOVE.gravity / 60;
        moveBody(b, blocks, 1 / 60);
        const over = b.y - surfaceAt(high, b.x, b.z);
        sunk = Math.max(sunk, -over);
        peak = Math.max(peak, over);
      }
      return { sunk, peak };
    };
    const stairs: Block = {
      ...{ look: "wall", min: [0, 0, -2], max: [8, 6, 2] },
      rise: "x+",
    };

    it("n'y enfonce pas un corps qui saute en montant", () => {
      const b = body({ x: 1, y: 0.75 });
      const { sunk, peak } = leap([FLOOR, stairs], b, 40);
      expect(sunk).toBeLessThan(1e-6);
      // (et le saut décolle quand même)
      expect(peak).toBeGreaterThan(0.04);
      expect(b.x).toBeCloseTo(1 + (6.5 * 40) / 60, 4);
      expect(b.grounded).toBe(true);
    });

    it("s'y pose aussi quand un plafond bas arrête le saut", () => {
      // (un plafond qui monte avec l'escalier, 5 cm au-dessus de la tête)
      const lid = Array.from({ length: 16 }, (_, i) => {
        const y = (i + 1) * 0.375 + BODY.height + 0.05;
        return solid([i / 2, y, -2], [(i + 1) / 2, y + 0.2, 2]);
      });
      const b = body({ x: 1, y: 0.75 });
      expect(leap([FLOOR, stairs, ...lid], b, 40).sunk).toBeLessThan(1e-6);
      expect(b.x).toBeGreaterThan(4);
    });

    it("laisse sauter par-dessus son flanc sans s'y accrocher en montant", () => {
      // (au tiers de la rampe : le dessus est à 35 cm)
      const low = { ...ramp, max: [5, 0.7, 2] as const };
      const flight = (blocks: Block[]) => {
        const b = body({ x: 3, z: -2.4, vy: MOVE.jump, grounded: false });
        const path: number[] = [];
        for (let i = 0; i < 15; i++) {
          b.vz = 6;
          b.vy -= MOVE.gravity / 60;
          moveBody(b, blocks, 1 / 60);
          path.push(b.y);
        }
        return path;
      };
      expect(flight([FLOOR, low])).toEqual(flight([FLOOR]));
    });

    it("est bloqué par son flanc", () => {
      const b = body({ x: 4, z: -4 });
      run(b, [FLOOR, ramp], 60, () => (b.vz = 6));
      expect(b.z).toBeCloseTo(-2 - BODY.radius, 4);
    });
  });
});
