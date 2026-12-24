import { describe, expect, it } from "vitest";
import { Expression, FADE } from "./expression";
import { EMOTIONS } from "./idles";
import { createRng } from "./rng";

const DT = 1 / 60;

function run(face: Expression, seconds: number, each?: () => void): void {
  for (let t = 0; t < seconds; t += DT) {
    face.update(DT);
    each?.();
  }
}

/** Les instants où l'œil se ferme (s) */
function blinks(expression: Expression, seconds: number): number[] {
  const found: number[] = [];
  let shut = false;
  let t = 0;
  run(expression, seconds, () => {
    t += DT;
    const now = Math.min(expression.face.lidL, expression.face.lidR) > 0.6;
    if (now && !shut) {
      found.push(t);
    }
    shut = now;
  });
  return found;
}

describe("un visage vivant", () => {
  it("cligne des yeux de façon irrégulière, parfois deux fois de suite", () => {
    const all = blinks(new Expression(createRng(4)), 240);
    const gaps = all.slice(1).map((at, i) => at - all[i]!);
    const double = gaps.filter((gap) => gap < 0.6);
    const usual = gaps.filter((gap) => gap >= 0.6);
    expect(double.length).toBeGreaterThan(2);
    expect(double.length).toBeLessThan(usual.length / 2);
    expect(Math.min(...usual)).toBeGreaterThan(1.9);
    expect(Math.max(...usual)).toBeLessThan(6.6);
    expect(Math.max(...usual) - Math.min(...usual)).toBeGreaterThan(2);
  });

  it("ferme l'œil jusqu'au bout, brièvement", () => {
    const expression = new Expression(createRng(1));
    let most = 0;
    let closed = 0;
    run(expression, 60, () => {
      most = Math.max(most, expression.face.lidL);
      closed += expression.face.lidL > 0.5 ? DT : 0;
    });
    expect(most).toBe(1);
    expect(closed).toBeLessThan(4);
  });

  it("passe d'une humeur à l'autre petit à petit", () => {
    const expression = new Expression(createRng(2));
    expression.feel("joie");
    const seen: number[] = [];
    run(expression, FADE + 0.05, () => seen.push(expression.face.smileL));
    expect(seen[0]).toBeLessThan(0.2);
    expect(seen.at(-1)).toBeGreaterThan(0.6);
    const jumps = seen.slice(1).map((value, i) => value - seen[i]!);
    expect(Math.max(...jumps)).toBeLessThan(0.25);
    expect(Math.min(...jumps)).toBeGreaterThanOrEqual(0);
  });

  it("revient à son humeur après une émotion passagère", () => {
    const expression = new Expression(createRng(3), "moue");
    const usual = expression.face.smileL;
    expression.feel("joie", 1);
    run(expression, 0.8);
    expect(expression.face.smileL).toBeGreaterThan(0.6);
    run(expression, 0.6);
    expect(expression.face.smileL).toBeCloseTo(usual);
  });

  it("garde l'émotion en cours quand l'humeur change", () => {
    const expression = new Expression(createRng(3));
    expression.feel("surprise", 1);
    run(expression, 0.5);
    expression.feel("moue");
    expect(expression.face.jaw).toBeGreaterThan(0.5);
    run(expression, 1);
    expect(expression.face.smileL).toBeLessThan(0);
  });

  it("fait un clin d'œil de temps en temps, sans garder un œil fermé", () => {
    const expression = new Expression(createRng(5), "clin");
    let alone = 0;
    let winks = 0;
    let was = false;
    run(expression, 60, () => {
      const { lidL, lidR } = expression.face;
      const now = Math.abs(lidL - lidR) > 0.6;
      winks += now && !was ? 1 : 0;
      alone += now ? DT : 0;
      was = now;
    });
    expect(winks).toBeGreaterThan(4);
    expect(alone).toBeLessThan(10);
  });

  it("garde les yeux fermés en bâillant, et reste dans ses bornes", () => {
    const expression = new Expression(createRng(6), "dormeur");
    run(expression, 3, () => expect(expression.face.lidL).toBeGreaterThan(0.9));
    for (const emotion of EMOTIONS) {
      expression.feel(emotion);
      run(expression, 9, () => {
        for (const value of Object.values<number>({ ...expression.face })) {
          expect(Math.abs(value)).toBeLessThanOrEqual(1);
        }
      });
    }
  });

  it("supporte une longue pause de l'écran", () => {
    const expression = new Expression(createRng(7));
    expression.feel("joie", 2);
    expression.update(400);
    expression.update(DT);
    run(expression, 0.5);
    expect(expression.face.smileL).toBe(0);
  });
});
