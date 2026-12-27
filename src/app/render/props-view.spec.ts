import { InstancedMesh, Mesh } from "three/webgpu";
import { PropKind, PropSpot, createProps, mendProps } from "../sim/props";
import { PropsView } from "./props-view";

const KINDS: readonly PropKind[] = [
  ...(["screen", "neon", "plant", "bottle"] as const),
  ...(["lamp", "vase", "frame", "bauble"] as const),
  ...(["jug", "melon", "mug", "carafe"] as const),
];
const spots: PropSpot[] = KINDS.map((kind, i) => ({
  ...{ kind, x: i * 2, y: 1, z: 0, size: [0.6, 0.4, 0.2] },
  turn: (i * Math.PI) / 2,
}));

const meshOf = ({ root }: PropsView) =>
  root.children.find((o) => !(o instanceof InstancedMesh)) as Mesh;

/** Boîte des sommets autour d'un objet : [moins, plus] sur chaque axe */
function around({ geometry }: Mesh, x: number): number[] {
  const position = geometry.getAttribute("position");
  const at = Array.from({ length: position.count }, (_, i) => i).filter(
    (i) => Math.abs(position.getX(i) - x) < 1,
  );
  const span = (of: (i: number) => number) => {
    const all = at.map(of);
    return Math.max(...all) - Math.min(...all);
  };
  return [
    span((i) => position.getX(i)),
    span((i) => position.getY(i)),
    span((i) => position.getZ(i)),
  ];
}

describe("PropsView", () => {
  it("dessine tous les objets d'un coup, chacun dans sa boîte", () => {
    const view = new PropsView(createProps(spots));
    expect(view.root.children.length).toBe(2);
    KINDS.forEach((kind, i) => {
      const [x, y, z] = around(meshOf(view), i * 2) as [number, number, number];
      expect([kind, x <= 0.68, y <= 0.45, z <= 0.24]).toEqual([
        ...[kind, true, true, true],
      ]);
      expect(Math.max(x, y, z)).toBeGreaterThan(0.25);
    });
  });

  it("efface ce qui casse, et le remet à la partie suivante", () => {
    const props = createProps(spots);
    const view = new PropsView(props);
    const before = around(meshOf(view), 4);
    props[2]!.broken = true;
    view.burst(2, 1, 0);
    view.update(1 / 60);
    expect(around(meshOf(view), 4)).toEqual([0, 0, 0]);
    expect(around(meshOf(view), 6)[1]).toBeGreaterThan(0.2);
    mendProps(props);
    view.update(1 / 60);
    expect(around(meshOf(view), 4)).toEqual(before);
  });

  it("se contente de rien dans une arène sans objets", () => {
    const view = new PropsView([]);
    expect(() => view.update(1 / 60)).not.toThrow();
  });
});
