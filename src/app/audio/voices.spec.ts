import { CASTS, UNDEAD } from "../sim/cast";
import { voiceOf } from "./voices";

describe("souffle", () => {
  it("va avec la voix de chacun, toujours le même", () => {
    const breath = (cast: Parameters<typeof voiceOf>[0]) =>
      voiceOf(cast).breath;
    expect(["cowboy", "brutus"].map((c) => breath(c as "cowboy"))).toEqual([
      "rough",
      "rough",
    ]);
    expect([breath("johnny"), breath("noel"), breath("lenny")]).toEqual([
      "shaky",
      "shaky",
      "shaky",
    ]);
    expect([breath("rosa"), breath("hana")]).toEqual(["light", "light"]);
    expect([breath("alba"), breath("lucienne")]).toEqual(["deep", "deep"]);
  });

  it("distingue les derniers venus de leurs voisins de voix", () => {
    const heard = (cast: Parameters<typeof voiceOf>[0]) => {
      const { hit, pitch } = voiceOf(cast);
      return `${hit[0]![0]} à ${pitch}`;
    };
    const news = [
      ...(["vrac", "grabuge", "broutille"] as const),
      ...(["barbotin", "cabriole", "thermidor"] as const),
      ...(["piquant", "ramier", "cagouille"] as const),
      ...(["hortense", "coprin", "firmin"] as const),
      ...(["toner", "soupape", "planton"] as const),
    ];
    const others = CASTS.filter((cast) => !news.some((one) => one === cast));
    const known = new Set(others.map(heard));
    expect(news.map(heard).filter((one) => known.has(one))).toEqual([]);
    expect(new Set(news.map(heard)).size).toBe(news.length);
  });

  it("donne aux morts-vivants une voix râpeuse, plus grave, et à eux seuls", () => {
    for (const cast of CASTS) {
      expect(voiceOf(cast).rasp).toBe(cast in UNDEAD);
    }
    const dead = CASTS.filter((cast) => cast in UNDEAD);
    expect(dead.every((cast) => voiceOf(cast).pitch < 0.9)).toBe(true);
    const heard = dead.map((cast) => {
      const { hit, pitch } = voiceOf(cast);
      return `${hit[0]![0]} à ${pitch}`;
    });
    expect(new Set(heard).size).toBe(dead.length);
  });
});
