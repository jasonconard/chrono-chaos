import { createStunt } from "../sim/stunt";
import { createStance } from "../sim/stance";
import {
  armsClip,
  feralClip,
  gagClip,
  legsClip,
  shuffleClip,
  stuntClip,
} from "./fighter-view";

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

  it("prend à couvert la posture que la simulation touche", () => {
    const at = (hide: number, peek: number, hidden: boolean) =>
      legsClip(
        { mode: "cover", cover: { ...box, hide, peek }, hidden },
        ...([true, false] as const),
      );
    expect(at(0.55, 1, true)).toBe("Tuck");
    expect(at(1, 1.6, true)).toBe("Duck");
    expect(at(0.55, 1, false)).toBe("Low");
    expect(at(0.55, 1.36, false)).toBe("Crouch");
    expect(at(1, 1.6, false)).toBe("Aim");
    expect(armsClip("Tuck", true, { hold: "one" })).toBe("Tuck");
  });

  it("se baisse derrière une caisse, pas derrière un mur", () => {
    const stance = { ...still, mode: "cover", cover: box } as const;
    expect(legsClip(stance, true, false)).toBe("Crouch");
    expect(legsClip({ ...stance, hidden: true }, true, false)).toBe("Duck");
    const wall = { ...stance, cover: { ...box, hide: 1.6, peek: 1.6 } };
    expect(legsClip(wall, true, false)).toBe("Aim");
  });
});

describe("shuffleClip", () => {
  it("un mort-vivant armé ne traîne que ses pieds, et seulement debout", () => {
    expect(shuffleClip("RunAim", "zombie")).toBe("Shamble");
    expect(shuffleClip("RunAim", "mutant")).toBe("Lurch");
    for (const other of ["Aim", "Sneak", "Slide", "Air", "Duck"]) {
      expect(shuffleClip(other, "zombie")).toBe(other);
    }
    expect(shuffleClip("RunAim", null)).toBe("RunAim");
  });
});

describe("armsClip", () => {
  it("tient un seul revolver à deux mains, la paire bras écartés", () => {
    expect(armsClip("Sneak", false, { hold: "one" })).toBe("SneakOne");
    expect(armsClip("Sneak", false, { hold: "pair" })).toBe("Sneak");
    expect(armsClip("Air", false, { hold: "one" })).toBe("Air");
    expect(armsClip("Aim", true, { hold: "one" })).toBe("Duck");
  });

  it("tient son lance-pierre de la même façon", () => {
    expect(armsClip("RunAim", false, { hold: "sling" })).toBe("RunAimSling");
    expect(armsClip("Air", false, { hold: "sling" })).toBe("Air");
  });

  it("tient son arc devant lui dans toutes les postures de tir", () => {
    expect(armsClip("Slide", false, { hold: "bow" })).toBe("SlideBow");
    expect(armsClip("Air", false, { hold: "bow" })).toBe("Air");
    expect(armsClip("Aim", true, { hold: "bow" })).toBe("Duck");
  });

  it("épaule une arme longue, et tient une lame ou une bombe levée", () => {
    expect(armsClip("Aim", false, { hold: "rifle" })).toBe("AimRifle");
    expect(armsClip("RunAim", false, { hold: "melee" })).toBe("RunAimMelee");
    expect(armsClip("Low", false, { hold: "throw" })).toBe("LowMelee");
  });
});

describe("feralClip", () => {
  it("donne aux yōkai leur allure, et fait accourir celui qui n'a plus de visage", () => {
    expect(feralClip("RunAim", "personne")).toBe("Walk");
    expect(feralClip("RunAim", "personne", true)).toBe("Rush");
    expect(feralClip("RunAim", "pepin")).toBe("Hop");
    expect(feralClip("Aim", "pepin")).toBe("Loom");
    const stunt = (perk: "wipe" | "leap") =>
      stuntClip({ stunt: { ...createStunt(perk, 0), since: 0.2 } });
    expect(stunt("wipe")).toBe("Wipe");
    expect(stunt("leap")).toBe("Leap");
  });

  it("alourdit le kappa à sec, et laisse sonnée la femme au long cou", () => {
    expect(feralClip("RunAim", "glouglou")).toBe("Waddle");
    expect(feralClip("RunAim", "glouglou", true)).toBe("Droop");
    expect(feralClip("RunAim", "etirette")).toBe("Glide");
    const kappa = { ...createStunt("spout", 0), since: 0.2 };
    expect(stuntClip({ stunt: kappa })).toBe("Spout");
    expect(stuntClip({ stunt: { ...kappa, bow: true } })).toBe("Salut");
    const neck = createStunt("stretch", 0);
    expect(stuntClip({ stunt: { ...neck, since: 0.2 } })).toBe("Stretch");
    expect(stuntClip({ stunt: { ...neck, daze: 0.2 } })).toBe("Daze");
  });

  it("fait traîner les zombies et débouler les mutants", () => {
    expect(feralClip("RunAim", "zombie")).toBe("Shamble");
    expect(feralClip("RunAim", "mutant")).toBe("Lurch");
    expect(feralClip("Aim", "zombie")).toBe("Loom");
  });

  it("ne change rien en l'air", () => {
    expect(feralClip("Air", "mutant")).toBe("Air");
  });

  it("dans la horde, il joue le geste de son atout, et ses faux pas", () => {
    const stunt = (perk: "rush" | "acid" | "howl", since: number | null) =>
      stuntClip({ stunt: { ...createStunt(perk, 0), since } });
    expect(stunt("acid", 0.2)).toBe("Spit");
    expect(stunt("howl", 0.2)).toBe("Howl");
    // (elle se ramasse, puis court)
    expect(stunt("rush", 0.2)).toBe("Howl");
    expect(stunt("rush", 1)).toBeNull();
    expect(stunt("acid", null)).toBeNull();
    expect(gagClip({ zone: "leg", side: "R", fall: true })).toBe("Stumble");
    expect(gagClip({ zone: "leg", side: "R" })).toBe("HitLegR");
  });
});
