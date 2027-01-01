import { Group, Light, PointLight } from "three/webgpu";
import { PAIR, REVOLVER, createWeapon, handOf } from "../sim/weapon";
import { HandsView, dipOf } from "./hands-view";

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

  it("gardent leur lumière en disparaissant : la scène en compte toujours autant", () => {
    const view = () => ({
      ...{ root: new Group(), light: new PointLight() },
      loosen: () => undefined,
    });
    const [right, left] = [view(), view()];
    const hands = Reflect.construct(HandsView, [
      ...[right, left, view(), view(), view(), view()],
    ]) as HandsView;
    const lights = () => {
      let count = 0;
      hands.root.traverseVisible(
        (one) => (count += one instanceof Light ? 1 : 0),
      );
      return count;
    };
    expect(lights()).toBe(1);
    right.light.intensity = 14;
    hands.show(false);
    expect(lights()).toBe(1);
    expect(right.light.intensity).toBe(0);
    let shown = false;
    hands.root.traverseVisible((one) => (shown ||= one === right.root));
    expect(shown).toBe(false);
  });
});
