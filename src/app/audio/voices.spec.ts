import { CASTS, UNDEAD, YOKAI } from "../sim/cast";
import { CRIES, GROANS } from "./bank";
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

  it("ne fait jamais crier un mort-vivant ni un yōkai : il râle, de sa voix à lui", () => {
    const cries = Object.values(CRIES).flatMap((c) => [...c.hit, ...c.fall]);
    for (const cast of CASTS) {
      const { groans, hit, fall } = voiceOf(cast);
      expect(groans).toBe(cast in UNDEAD || cast in YOKAI);
      const human = [...hit, ...fall].some((clip) =>
        cries.some(([at]) => at === clip[0]),
      );
      expect(human).toBe(!groans);
    }
    expect(voiceOf("compost").fall).toEqual([GROANS.compost.rale]);
    // (le cri d'attaque ne sert qu'à l'attaque)
    expect(voiceOf("compost").hit).not.toContainEqual(GROANS.compost.cri);
  });
});
