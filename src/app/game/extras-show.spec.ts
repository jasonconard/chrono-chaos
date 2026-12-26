import { Group, type Object3D, PerspectiveCamera } from "three/webgpu";
import type { Blueprint } from "../craft/blueprint";
import { dummy } from "../render/alive/dummy.testing";
import { ExtrasShow, extrasFor } from "./extras-show";

const YARD: Blueprint = {
  ...{ version: 1, name: "Cour", halls: [], arms: [] },
  ground: { x: 0, z: 0, w: 24, d: 24 },
  spawns: [
    { x: 2, z: 12 },
    { x: 22, z: 12 },
  ],
};
const load = () => vi.fn((): Promise<Object3D> => Promise.resolve(dummy()));
const eye = new PerspectiveCamera();

describe("les figurants pendant la partie", () => {
  it("une carte sans figurant ne charge rien, une arène du jeu non plus", async () => {
    const files = load();
    const things = [{ piece: "rocher", x: 5, z: 5 }];
    expect(await extrasFor({ ...YARD, things }, files)).toBeNull();
    expect(await extrasFor(undefined, files)).toBeNull();
    expect(files).not.toHaveBeenCalled();
  });

  it("un tir fait peur à ceux qu'il frôle ; une nouvelle partie calme tout le monde", async () => {
    const things = [
      { piece: "vie/lucienne", x: 12, z: 12 },
      { piece: "vie/johnny", x: 2, z: 2 },
    ];
    const troop = await extrasFor({ ...YARD, things }, load());
    const show = new ExtrasShow(troop!, undefined, []);
    const [near, far] = troop!.all;
    const pass = (seconds: number) => {
      for (let t = 0; t < seconds; t += 1 / 60) {
        show.update(1 / 60, eye);
      }
    };
    show.shot({ x: near!.x - 9, y: 1, z: near!.z }, { ...near!, x: 40, y: 1 });
    pass(0.6);
    expect([show.scared(0), show.scared(1)]).toEqual([true, false]);
    show.blast({ x: far!.x + 6, y: 0, z: far!.z });
    pass(0.6);
    expect(show.scared(1)).toBe(true);
    show.reset();
    expect([show.scared(0), show.scared(1)]).toEqual([false, false]);
    const scene = new Group().add(show.root);
    show.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
