import { UNDEAD, YOKAI } from "../sim/cast";
import { createRng } from "../sim/rng";
import { GROANS } from "./bank";
import { GroanPace, groanOf, throatOf } from "./groans";

const near = (...far: number[]) => far.map((one, id) => ({ id, far: one }));

/** Ce qu'on entend en `seconds`, au pas de l'écran */
function listen(
  pace: GroanPace,
  who: { id: number; far: number }[],
  seconds: number,
) {
  const heard: { id: number; gag: boolean; at: number }[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    const one = pace.next(1 / 60, () => who);
    if (one) {
      heard.push({ ...one, at: i / 60 });
    }
  }
  return heard;
}

describe("voix des morts-vivants", () => {
  it("donne à chacun son râle et son gag", () => {
    expect(Object.keys(GROANS).sort()).toEqual(
      Object.keys({ ...UNDEAD, ...YOKAI }).sort(),
    );
    for (const { rale, gag } of Object.values(GROANS)) {
      expect(rale[1]).toBeGreaterThan(0.5);
      expect(gag[1]).toBeGreaterThan(0.5);
    }
  });

  it("fait râler avant l'attaque celle qui n'a pas de cri", () => {
    expect(groanOf("suaire", "cri")).toEqual(GROANS.suaire.rale);
    expect(groanOf("compost", "cri")).toEqual(GROANS.compost.cri);
  });

  it("prête à un mort-vivant créé la gorge de son espèce, toujours la même", () => {
    expect(throatOf("canape", "zombie", 3)).toBe("canape");
    expect(throatOf("frisson", "zombie", 3)).toBe("frisson");
    expect(throatOf("pepin", "pepin", 3)).toBe("pepin");
    expect(throatOf("personne", "personne", 4)).toBe("personne");
    for (let id = 0; id < 9; id++) {
      const mutant = throatOf("rosa", "mutant", id);
      expect(UNDEAD[mutant]).toBe("mutant");
      expect(throatOf("rosa", "mutant", id)).toBe(mutant);
      expect(UNDEAD[throatOf("rosa", "zombie", id)]).toBe("zombie");
    }
  });
});

describe("GroanPace", () => {
  it("se tait quand personne n'est à portée", () => {
    expect(listen(new GroanPace(createRng(7)), [], 30)).toEqual([]);
    expect(listen(new GroanPace(createRng(7)), near(60), 30)).toEqual([]);
  });

  it("espace les râles, même au milieu d'une foule", () => {
    const heard = listen(
      new GroanPace(createRng(7)),
      near(3, 4, 5, 6, 7, 8, 9, 10),
      60,
    );
    expect(heard.length).toBeGreaterThan(10);
    heard.slice(1).forEach(({ at }, i) => {
      expect(at - heard[i]!.at).toBeGreaterThan(1.4);
    });
  });

  it("laisse souffler chacun entre deux râles", () => {
    const heard = listen(new GroanPace(createRng(7)), near(3), 60);
    expect(heard.length).toBeGreaterThan(3);
    heard.slice(1).forEach(({ at }, i) => {
      expect(at - heard[i]!.at).toBeGreaterThan(4.9);
    });
  });

  it("donne la parole surtout aux plus proches", () => {
    const crowd = near(2, 3, 4, 5, 20, 21, 22, 23);
    const heard = listen(new GroanPace(createRng(7)), crowd, 600);
    const close = heard.filter((one) => one.id < 4).length;
    expect(close).toBeGreaterThan((heard.length - close) * 1.3);
    expect(close).toBeLessThan(heard.length);
  });

  it("garde le gag pour de temps en temps", () => {
    const heard = listen(new GroanPace(createRng(7)), near(3, 4, 5, 6), 600);
    const gags = heard.filter((one) => one.gag).length / heard.length;
    expect(gags).toBeGreaterThan(0.1);
    expect(gags).toBeLessThan(0.4);
  });

  it("se tait un moment après un cri", () => {
    const pace = new GroanPace(createRng(7));
    pace.hush(5);
    expect(listen(pace, near(2, 3), 4.9)).toEqual([]);
  });
});
