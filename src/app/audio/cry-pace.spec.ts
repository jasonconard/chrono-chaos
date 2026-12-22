import { CryPace } from "./cry-pace";

const always = () => 0;
const never = () => 0.99;
const hit = { dead: false, mine: true };
const fall = { dead: true, mine: true };

describe("rythme des cris", () => {
  it("laisse souffler entre deux cris de blessure, qui que ce soit", () => {
    const pace = new CryPace(always);
    expect(pace.allows(10, 1, hit)).toBe(true);
    expect(pace.allows(10.5, 2, hit)).toBe(false);
    expect(pace.allows(11.6, 2, hit)).toBe(true);
  });

  it("attend plus longtemps pour la même personne", () => {
    const pace = new CryPace(always);
    pace.allows(10, 1, hit);
    expect(pace.allows(12, 1, hit)).toBe(false);
    expect(pace.allows(13.1, 1, hit)).toBe(true);
  });

  it("ne crie pas à chaque balle", () => {
    expect(new CryPace(never).allows(10, 1, hit)).toBe(false);
  });

  it("garde toujours le cri de chute", () => {
    const pace = new CryPace(never);
    expect(pace.allows(10, 1, fall)).toBe(true);
    expect(pace.allows(10.1, 2, fall)).toBe(true);
  });

  it("tait les blessures des bots entre eux", () => {
    const pace = new CryPace(always);
    expect(pace.allows(10, 1, { dead: false, mine: false })).toBe(false);
    expect(pace.allows(10, 1, { dead: true, mine: false })).toBe(true);
  });
});
