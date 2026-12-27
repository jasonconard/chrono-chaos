import { InstancedMesh } from "three/webgpu";
import type { Boost } from "../sim/boosts";
import { BoostsView } from "./boosts-view";

const spot = (gives: Boost["gives"], wait = 0): Boost => ({
  ...{ x: 1, y: 0, z: 2, gives, wait },
});
const shown = (view: BoostsView) =>
  view.root.children.filter(({ visible }) => visible) as InstancedMesh[];

describe("les bonus à l'image", () => {
  it("ne dessinent que les sortes présentes, et leurs rayons", () => {
    const view = new BoostsView([
      spot("force"),
      spot("force"),
      spot("ghost", 5),
    ]);
    view.update(0.1);
    expect(shown(view).map(({ count }) => count)).toEqual([2, 2]);
    view.dispose();
  });

  it("s'effacent quand tout est pris", () => {
    const boost = spot("rapid");
    const view = new BoostsView([boost]);
    view.update(0.1);
    expect(shown(view).length).toBe(2);
    (boost as { wait: number }).wait = 30;
    view.update(0.1);
    expect(shown(view)).toEqual([]);
    view.dispose();
  });

  it("ne coûtent rien sans la règle", () => {
    const view = new BoostsView([]);
    view.update(0.1);
    expect(shown(view)).toEqual([]);
    view.dispose();
  });
});
