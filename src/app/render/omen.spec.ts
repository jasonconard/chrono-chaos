import {
  CALM,
  type Omen,
  OmenDrift,
  currentAt,
  omenOf,
  rimOf,
  turnedAt,
} from "./omen";
import { TURNED, TURNED_SCREENS } from "./omen-signs";

const at = (wave: number, resting = false) => omenOf({ wave, resting });

describe("le quartier bascule avec les vagues", () => {
  it("reste comme d'habitude hors de la Horde et aux deux premières vagues", () => {
    expect(omenOf(null)).toEqual(CALM);
    for (const wave of [0, 1, 2]) {
      expect(at(wave)).toEqual(CALM);
    }
  });

  it("grésille et s'embrume à la troisième, sans rien de rouge", () => {
    const { flicker, mist, dark, red, words, moon } = at(3);
    expect(flicker).toBeGreaterThan(0.3);
    expect(mist).toBeGreaterThan(0.3);
    expect(dark).toBeLessThan(0.3);
    expect([red, words, moon]).toEqual([0, 0, 0]);
  });

  it("à la cinquième, rougit ses lanternes et change ses enseignes", () => {
    expect(at(5)).toMatchObject({ red: 1, words: 1, moon: 0 });
  });

  it("à la huitième, s'éteint presque et la lune est rouge, pour de bon", () => {
    expect(at(8).moon).toBe(1);
    expect(at(8).dark).toBeGreaterThan(0.8);
    expect(at(8).dark).toBeLessThan(1);
    expect(at(30)).toEqual(at(8));
  });

  it("ne s'éclaircit jamais d'une vague à la suivante", () => {
    for (let wave = 1; wave < 12; wave++) {
      for (const key of ["dark", "mist", "red", "words", "moon"] as const) {
        expect(at(wave + 1)[key]).toBeGreaterThanOrEqual(at(wave)[key]);
      }
    }
  });

  it("retrouve un peu de lumière au repos, sans effacer les mauvais présages", () => {
    const [fight, rest] = [at(8), at(8, true)];
    expect(rest.dark).toBeLessThan(fight.dark * 0.7);
    expect(rest.dark).toBeGreaterThan(0);
    expect(rest).toMatchObject({ red: 1, words: 1, moon: 1 });
  });
});

describe("la bascule", () => {
  const run = (drift: OmenDrift, seconds: number, wave: number): Omen => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      drift.update(1 / 60, { wave, resting: false });
    }
    return drift.now;
  };

  it("prend quelques secondes, puis tient", () => {
    const drift = new OmenDrift();
    expect(run(drift, 0.5, 8).dark).toBeLessThan(0.5);
    expect(run(drift, 9, 8)).toEqual(at(8));
  });

  it("dit une seule fois que le courant vient de tomber", () => {
    const drift = new OmenDrift();
    const falls = [2, 2, 3, 3, 8, 8].map((wave) =>
      drift.update(1 / 60, { wave, resting: false }),
    );
    expect(falls).toEqual([false, false, true, false, true, false]);
  });

  it("revient au calme pour une nouvelle partie", () => {
    const drift = new OmenDrift();
    run(drift, 9, 8);
    expect(run(drift, 9, 0)).toEqual(CALM);
  });
});

describe("le courant, endroit par endroit", () => {
  const street = Array.from({ length: 400 }, (_, i) => ({
    x: (i % 40) * 1.4 - 28,
    z: Math.floor(i / 40) * 4.4 - 22,
  }));
  const lit = (omen: Omen, time = 3) =>
    street.filter(({ x, z }) => currentAt(x, 4, z, time, omen) > 0.5).length /
    street.length;

  it("est entier quand tout va bien", () => {
    expect(street.every(({ x, z }) => currentAt(x, 4, z, 3, CALM) === 1)).toBe(
      true,
    );
  });

  it("ne laisse que quelques néons à la huitième vague, davantage au repos", () => {
    expect(lit(at(8))).toBeGreaterThan(0.01);
    expect(lit(at(8))).toBeLessThan(0.2);
    expect(lit(at(8, true))).toBeGreaterThan(lit(at(8)) + 0.2);
  });

  it("à la troisième, presque tout tient, mais quelques-uns hésitent", () => {
    const steady = street.filter(({ x, z }) =>
      Array.from({ length: 120 }, (_, i) =>
        currentAt(x, 4, z, i / 11, at(3)),
      ).every((v) => v > 0.8),
    ).length;
    expect(steady / street.length).toBeGreaterThan(0.4);
    expect(steady / street.length).toBeLessThan(0.95);
  });
});

describe("le liseré de lune", () => {
  it("n'existe pas à la lumière, et grandit avec le noir et la distance", () => {
    expect(rimOf(0, 20)).toBe(0);
    expect(rimOf(0.9, 2)).toBeGreaterThan(0);
    expect(rimOf(0.9, 15)).toBeGreaterThan(rimOf(0.9, 4) * 2);
    expect(rimOf(0.9, 15)).toBeGreaterThan(rimOf(0.4, 15));
  });
});

describe("les enseignes qui changent", () => {
  it("trouvent leur autre texte, bord compris, et laissent le reste tranquille", () => {
    const [x, y, wide, high, toX, toY] = TURNED[0]!;
    for (const [u, v] of [
      ...([
        [x, y],
        [x + wide, y + high],
        [x + wide / 2, y + 3],
      ] as const),
    ]) {
      const { dx, dy, fate } = turnedAt(u, v)!;
      expect([dx, dy]).toEqual([toX - x, toY - y]);
      expect(fate).toBeGreaterThan(0);
      expect(fate).toBeLessThan(1);
    }
    // (une brique)
    expect(turnedAt(330, 280)).toBeNull();
  });

  it("ne débordent pas de la planche ni les unes sur les autres", () => {
    const boxes = [
      ...TURNED.map(([, , wide, high, x, y]) => ({ x, y, wide, high })),
      { ...TURNED_SCREENS, wide: 512, high: 112 },
    ];
    boxes.forEach((a, i) => {
      expect(a.x + a.wide).toBeLessThanOrEqual(1024);
      expect(a.y + a.high).toBeLessThanOrEqual(1822);
      for (const b of boxes.slice(i + 1)) {
        const apart =
          a.x + a.wide <= b.x ||
          b.x + b.wide <= a.x ||
          a.y + a.high <= b.y ||
          b.y + b.high <= a.y;
        expect(apart).toBe(true);
      }
    });
  });
});
