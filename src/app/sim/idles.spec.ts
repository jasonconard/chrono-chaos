import { describe, expect, it } from "vitest";
import {
  EMOTIONS,
  GESTES,
  type GesteId,
  Idles,
  PAUSE,
  POSES,
  gestesFor,
} from "./idles";
import { createRng } from "./rng";

const DT = 1 / 60;

/** Les gestes joués à la suite, et la pose tenue avant chacun (s) */
function watch(idles: Idles, seconds: number) {
  const seen: { geste: GesteId; before: number }[] = [];
  let last: GesteId | null = null;
  let still = 0;
  for (let t = 0; t < seconds; t += DT) {
    idles.step(DT);
    if (idles.geste && !last) {
      seen.push({ geste: idles.geste, before: still });
    }
    still = idles.geste ? 0 : still + DT;
    last = idles.geste;
  }
  return seen;
}

describe("les gestes d'attente", () => {
  it("durent de 2 à 5 s et portent une émotion connue", () => {
    const all = Object.values(GESTES);
    expect(all.length).toBeGreaterThanOrEqual(10);
    for (const { time, emotion } of all) {
      expect(time).toBeGreaterThanOrEqual(2);
      expect(time).toBeLessThanOrEqual(5);
      expect(EMOTIONS).toContain(emotion);
    }
    expect(GESTES.bailler.emotion).toBe("dormeur");
  });

  it("les six poses sont là", () => {
    expect([...POSES].sort()).toEqual([
      ...["bagarreuse", "detendue", "fiere"],
      ...["heroique", "nonchalante", "timide"],
    ]);
  });

  it("jamais deux fois de suite le même, et tous finissent par passer", () => {
    const seen = watch(new Idles(createRng(7)), 1200);
    for (const [i, { geste }] of seen.entries()) {
      expect(geste).not.toBe(seen[i - 1]?.geste);
    }
    expect(new Set(seen.map((s) => s.geste)).size).toBe(
      Object.keys(GESTES).length,
    );
  });

  it("une pause irrégulière, de 3 à 8 s, entre deux gestes", () => {
    const pauses = watch(new Idles(createRng(3)), 900).map((s) => s.before);
    for (const pause of pauses) {
      expect(pause).toBeGreaterThan(PAUSE.min - 0.05);
      expect(pause).toBeLessThan(PAUSE.max + 0.05);
    }
    expect(Math.max(...pauses) - Math.min(...pauses)).toBeGreaterThan(2);
  });

  it("même graine, même suite", () => {
    const run = () => watch(new Idles(createRng(11)), 200);
    expect(run()).toEqual(run());
  });

  it("expose le geste, son instant et son émotion ; neutre entre deux", () => {
    const idles = new Idles(createRng(1));
    expect([idles.geste, idles.emotion]).toEqual([null, "neutre"]);
    idles.play("saluer");
    idles.step(0.5);
    expect(idles.geste).toBe("saluer");
    expect(idles.at).toBeCloseTo(0.5);
    expect(idles.emotion).toBe(GESTES.saluer.emotion);
    idles.step(GESTES.saluer.time);
    expect([idles.geste, idles.emotion]).toEqual([null, "neutre"]);
  });

  it("ne choisit que parmi les gestes permis", () => {
    const seen = watch(new Idles(createRng(5), ["bras", "pied"]), 300);
    expect(new Set(seen.map((s) => s.geste))).toEqual(
      new Set(["bras", "pied"]),
    );
  });

  it("un seul geste permis : il se répète plutôt que de s'arrêter", () => {
    expect(watch(new Idles(createRng(5), ["pied"]), 60).length).toBeGreaterThan(
      2,
    );
  });

  it("un geste demandé mais exclu n'est pas joué", () => {
    const idles = new Idles(createRng(5), ["pied"]);
    idles.play("bras");
    expect(idles.geste).toBeNull();
  });

  it("écarte ce que le gabarit ne permet pas", () => {
    expect(gestesFor({ front: 0.14 })).toEqual(Object.keys(GESTES));
    const large = gestesFor({ front: 0.4 });
    expect(large).not.toContain("bras");
    expect(large).toContain("saluer");
  });
});
