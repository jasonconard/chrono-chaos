import { Mesh } from "three/webgpu";
import { createRng } from "../sim/rng";
import { PRIZES, PrizesView } from "./prizes-view";

function setup() {
  const made: string[] = [];
  const view = new PrizesView((name) => {
    made.push(name);
    return new Mesh();
  }, createRng(4));
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      view.update(1 / 60);
    }
  };
  const shown = () => view.root.children.filter(({ visible }) => visible);
  return { view, made, run, shown };
}

describe("les lots qui sautent de la pince", () => {
  it("ne coûtent rien tant qu'on n'a pas tiré, puis sont tous différents", () => {
    const { view, made } = setup();
    expect(made).toHaveLength(0);
    view.burst({ x: 0, y: 1.2, z: 0 }, 0, 1, 0);
    expect(new Set(made)).toEqual(new Set(PRIZES));
  });

  it("retombent devant la machine, sur son étage, puis disparaissent", () => {
    const { view, run, shown } = setup();
    view.burst({ x: 0, y: 8, z: 0 }, 0, 1, 6.8);
    run(2);
    for (const { position } of shown()) {
      expect(position.y).toBeGreaterThan(6.8);
      expect(position.y).toBeLessThan(7.3);
      expect(position.z).toBeGreaterThan(0.3);
    }
    run(4);
    expect(shown()).toHaveLength(0);
  });

  it("ne dépassent jamais une douzaine", () => {
    const { view, made } = setup();
    for (let i = 0; i < 9; i++) {
      view.burst({ x: 0, y: 1.2, z: 0 }, 1, 0, 0);
    }
    expect(made).toHaveLength(12);
  });

  it("respecte la taille d'un modèle compressé", () => {
    const view = new PrizesView(
      () => {
        const mesh = new Mesh();
        mesh.scale.setScalar(1 / 512);
        return mesh;
      },
      () => 0.5,
    );
    view.burst({ x: 0, y: 1, z: 0 }, 0, 1, 0);
    view.update(1 / 60);
    expect(view.root.children[0]!.scale.x).toBeLessThan(2 / 512);
  });
});
