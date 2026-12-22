import { gagClip } from "./fighter-view";

describe("gagClip", () => {
  it("distingue le côté pour les bras, les jambes et les pieds", () => {
    expect(gagClip({ zone: "foot", side: "L" })).toBe("HitFootL");
    expect(gagClip({ zone: "arm", side: "R" })).toBe("HitArmR");
  });

  it("n'a qu'une version pour la tête et le torse", () => {
    expect(gagClip({ zone: "head", side: "L" })).toBe("HitHead");
    expect(gagClip({ zone: "torso", side: "R" })).toBe("HitTorso");
  });
});
