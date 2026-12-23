import { createStance } from "../sim/stance";
import { armsClip, gagClip, legsClip } from "./fighter-view";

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

describe("legsClip", () => {
  const still = createStance();
  const box = { x: 0, z: 0, hide: 0.9, peek: 1.3, leanX: 0, leanZ: 0 };

  it("montre un joueur accroupi, immobile ou en marche", () => {
    const stance = { ...still, mode: "crouch" } as const;
    expect(legsClip(stance, true, false)).toBe("Low");
    expect(legsClip(stance, true, true)).toBe("Sneak");
  });

  it("montre la glissade", () => {
    expect(legsClip({ ...still, mode: "slide" }, true, true)).toBe("Slide");
  });

  it("reste debout sinon, et pédale en l'air", () => {
    expect(legsClip(still, true, false)).toBe("Aim");
    expect(legsClip(still, true, true)).toBe("RunAim");
    expect(legsClip({ ...still, mode: "crouch" }, false, true)).toBe("Air");
  });

  it("se baisse derrière une caisse, pas derrière un mur", () => {
    const stance = { ...still, mode: "cover", cover: box } as const;
    expect(legsClip(stance, true, false)).toBe("Crouch");
    expect(legsClip({ ...stance, hidden: true }, true, false)).toBe("Duck");
    const wall = { ...stance, cover: { ...box, hide: 1.6 } };
    expect(legsClip(wall, true, false)).toBe("Aim");
  });
});

describe("armsClip", () => {
  it("tient un seul revolver à deux mains, la paire bras écartés", () => {
    expect(armsClip("Sneak", false, "revolver")).toBe("SneakOne");
    expect(armsClip("Sneak", false, "pair")).toBe("Sneak");
    expect(armsClip("Air", false, "revolver")).toBe("Air");
    expect(armsClip("Aim", true, "revolver")).toBe("Duck");
  });

  it("tient son lance-pierre de la même façon", () => {
    expect(armsClip("RunAim", false, "sling")).toBe("RunAimSling");
    expect(armsClip("Air", false, "sling")).toBe("Air");
  });

  it("tient son arc devant lui dans toutes les postures de tir", () => {
    expect(armsClip("Slide", false, "bow")).toBe("SlideBow");
    expect(armsClip("Air", false, "bow")).toBe("Air");
    expect(armsClip("Aim", true, "bow")).toBe("Duck");
  });
});
