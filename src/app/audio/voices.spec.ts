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
});
