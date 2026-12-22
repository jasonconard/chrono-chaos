import { PAIR, REVOLVER, createWeapon, handOf } from "../sim/weapon";
import { dipOf } from "./hands-view";

describe("mains", () => {
  it("tirent tour à tour avec la paire, la droite d'abord", () => {
    const pair = createWeapon(PAIR);
    const hands = [11, 10, 9].map((ammo) => handOf({ ...pair, ammo }));
    expect(hands).toEqual(["R", "L", "R"]);
    const one = createWeapon(REVOLVER);
    expect([5, 4].map((ammo) => handOf({ ...one, ammo }))).toEqual(["R", "R"]);
  });

  it("sortent de l'écran pour recharger la paire, puis reviennent", () => {
    const at = (reloading: number) =>
      dipOf({ ...createWeapon(PAIR), reloading });
    expect(at(PAIR.reload)).toBe(0);
    expect(at(PAIR.reload / 2)).toBe(1);
    expect(at(0.01)).toBeLessThan(0.01);
    expect(at(0)).toBe(0);
    expect(dipOf({ ...createWeapon(REVOLVER), reloading: 0.7 })).toBe(0);
  });
});
