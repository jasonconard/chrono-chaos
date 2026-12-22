import { cryOf } from "./voice";

const middle = () => 0.5;

describe("cris", () => {
  it("donnent à chacun sa voix", () => {
    const pitch = (cast: "cowboy" | "rosa" | "rascasse") =>
      Math.max(...cryOf(cast, "arm", false, middle).pitch);
    expect(pitch("rosa")).toBeGreaterThan(pitch("cowboy") * 1.5);
    expect(pitch("rascasse")).toBeLessThan(pitch("cowboy"));
  });

  it("sont courts quand on est touché, plus longs quand on tombe", () => {
    for (const zone of ["head", "torso", "arm", "leg", "foot"] as const) {
      const hit = cryOf("cowboy", zone, false, middle);
      expect(hit.length).toBeLessThan(0.5);
      expect(cryOf("cowboy", zone, true, middle).length).toBeGreaterThan(0.6);
    }
  });

  it("ne se répètent pas à l'identique", () => {
    const one = cryOf("rosa", "head", false, () => 0.1);
    const two = cryOf("rosa", "head", false, () => 0.9);
    expect(one.pitch).not.toEqual(two.pitch);
  });
});
