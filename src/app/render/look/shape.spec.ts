import { Vector3 } from "three/webgpu";
import type { Shape } from "../../sim/look";
import { type Body, moldOf, type Share } from "./shape";

const BODY: Body = {
  ...{ ankle: 0.13, knee: 0.53, hip: 0.95, waist: 1.08 },
  ...{ chest: 1.27, shoulder: 1.47, neck: 1.555, leg: 0.094 },
  arms: [1, -1].map((side) => ({
    from: new Vector3(side * 0.16, 1.46, 0),
    along: new Vector3(side, 0, 0),
    long: 0.53,
  })),
};
const TRUNK: Share = { armL: 0, armR: 0, legL: 0, legR: 0 };
const LEG: Share = { ...TRUNK, legL: 1 };
const ARM: Share = { ...TRUNK, armL: 1 };

type Point = readonly [number, number, number];
const moved = (shape: Shape, at: Point, share = TRUNK) => {
  const point = new Vector3(...at);
  const normal = new Vector3(at[0], 0, at[2]).normalize();
  moldOf(shape, BODY)?.(point, normal, share);
  return point;
};

describe("la silhouette d'un personnage créé", () => {
  it("ne calcule rien pour le corps tel quel, ni pour la taille seule", () => {
    expect(moldOf({}, BODY)).toBeNull();
    expect(moldOf({ taille: 5 }, BODY)).toBeNull();
  });

  it("épaissit et amincit le ventre, sans toucher aux raccords", () => {
    expect(moved({ corpulence: 5 }, [0, 1.08, 0.11]).z).toBeGreaterThan(0.13);
    expect(moved({ corpulence: -5 }, [0, 1.08, 0.11]).z).toBeLessThan(0.1);
    for (const corpulence of [-5, 5]) {
      const neck = moved({ corpulence }, [0.05, 1.555, 0.01]);
      expect(neck.distanceTo(new Vector3(0.05, 1.555, 0.01))).toBeCloseTo(0);
      expect(moved({ corpulence }, [0.13, 0.11, 0], LEG).x).toBeCloseTo(0.13);
      const wrist = moved({ corpulence, bras: 5 }, [0.69, 1.49, 0], ARM);
      expect(wrist.y).toBeCloseTo(1.49);
    }
  });

  it("pousse la peau et le tissu de la même distance", () => {
    for (const cuisses of [-5, 5]) {
      const skin = moved({ cuisses }, [0.174, 0.7, 0], LEG);
      const cloth = moved({ cuisses }, [0.18, 0.7, 0], LEG);
      expect(cloth.x - skin.x).toBeCloseTo(0.006, 3);
    }
  });

  it("ne fait jamais passer une jambe de l'autre côté", () => {
    const inside = moved({ cuisses: 5, corpulence: 5 }, [0.01, 0.75, 0], LEG);
    expect(inside.x).toBeGreaterThan(0);
  });

  it("garde le tissu devant la peau entre deux cuisses serrées", () => {
    // (de l'extérieur vers l'axe de la jambe : l'ordre des couches ne change pas)
    for (const cuisses of [3, 4, 5]) {
      const depth = Array.from({ length: 30 }, (_, i) => 0.004 + i * 0.002);
      const after = depth.map(
        (x) => moved({ cuisses, corpulence: 5 }, [x, 0.72, 0.03], LEG).x,
      );
      for (let i = 1; i < after.length; i++) {
        expect(after[i]! - after[i - 1]!).toBeGreaterThan(0.0004);
      }
    }
  });

  it("grossit la tête depuis le cou", () => {
    expect(moved({ tete: 5 }, [0, 1.87, 0]).y).toBeGreaterThan(1.89);
    expect(moved({ tete: 5 }, [0.05, 1.555, 0]).x).toBeCloseTo(0.05);
  });

  it("n'avance que le devant du buste", () => {
    const poitrine = 5;
    expect(moved({ poitrine }, [0.07, 1.29, 0.12]).z).toBeGreaterThan(0.135);
    expect(moved({ poitrine }, [0.07, 1.29, -0.1]).z).toBeCloseTo(-0.1);
  });

  it("garde des normales d'une longueur, tournées avec la surface", () => {
    const point = new Vector3(0.09, 1.31, 0.11);
    const normal = new Vector3(0.6, 0, 0.8);
    moldOf({ poitrine: 5 }, BODY)!(point, normal, TRUNK);
    expect(normal.length()).toBeCloseTo(1);
    expect(normal.dot(new Vector3(0.6, 0, 0.8))).toBeGreaterThan(0.7);
    expect(Math.abs(normal.y)).toBeGreaterThan(0.01);
  });
});
