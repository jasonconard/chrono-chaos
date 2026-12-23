import { CRIES, Clip, EFFECTS } from "./bank";
import { CASTS } from "../sim/fighter";
import { other } from "./sounds";

describe("banque de sons", () => {
  it("donne à chacun plusieurs cris, et un cri de chute", () => {
    for (const { hit, fall } of Object.values(CRIES)) {
      expect(hit.length).toBeGreaterThan(2);
      expect(fall.length).toBeGreaterThan(0);
    }
  });

  it("ne fait pas se chevaucher deux sons", () => {
    const cries = Object.values(CRIES).flatMap((c) => [...c.hit, ...c.fall]);
    const all: Clip[] = [...Object.values(EFFECTS), ...cries];
    all.sort((a, b) => a[0] - b[0]);
    all.slice(1).forEach(([at], i) => {
      const [before, length] = all[i]!;
      expect(at).toBeGreaterThan(before + length);
    });
  });
});

describe("other", () => {
  it("ne redonne jamais le même deux fois de suite", () => {
    let last = -1;
    for (let i = 0; i < 40; i++) {
      const next = other(4, last, () => (i % 10) / 10);
      expect(next).not.toBe(last);
      expect(next).toBeLessThan(4);
      last = next;
    }
  });

  it("se contente du seul qui existe", () => {
    expect(other(1, 0, () => 0.9)).toBe(0);
  });
});

it("chaque personnage a ses propres cris", () => {
  for (const cast of CASTS) {
    expect(CRIES[cast].hit.length).toBeGreaterThan(1);
    expect(CRIES[cast].fall.length).toBe(2);
  }
});
