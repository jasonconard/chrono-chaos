import { type Object3D, PerspectiveCamera, Vector3 } from "three/webgpu";
import { ARENAS } from "../sim/arenas";
import { type Cat, createCats } from "../sim/cats";
import { CatsShow, glance } from "./cats-show";

describe("les chats à l'écran", () => {
  it("ne tord pas le cou des chats", () => {
    expect(glance(0, 5, 0)).toBeCloseTo(0);
    expect(glance(5, 5, 0)).toBeCloseTo(Math.PI / 4);
    expect(glance(0, -5, -0.1)).toBeCloseTo(-1.35);
    expect(glance(0, 5, 2 * Math.PI)).toBeCloseTo(0);
  });

  it.each(["alley", "karaoke"] as const)("sont tous posés : %s", (id) => {
    const cats = createCats(ARENAS[id]);
    const seen = new Map<number, Vector3>();
    const show = new CatsShow((name, i, pose: Object3D) => {
      if (name === "cat") {
        seen.set(i, pose.position.clone());
      }
    });
    show.update(1 / 60, new PerspectiveCamera(), cats);
    expect(cats.length).toBeGreaterThan(3);
    expect([...seen.values()].map(({ x, y, z }) => [x, y, z])).toEqual(
      cats.map(({ x, y, z }: Cat) => [x, y, z]),
    );
  });
});
