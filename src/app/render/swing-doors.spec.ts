import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
} from "three/webgpu";
import type { Fighter } from "../sim/fighter";
import { SwingDoors } from "./swing-doors";

const someone = (z: number) =>
  ({
    ...{ alive: true, body: { x: 0, y: 0, z, vx: 0, vy: 0, vz: 3 } },
  }) as unknown as Fighter;
const door = (slides: boolean) => {
  const leaf = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
  return new SwingDoors(leaf, [{ x: 0, y: 0, z: 0, along: "x" }], 0.82, slides);
};
const leaves = (doors: SwingDoors): Object3D[] =>
  doors.root.children.find(({ children }) => children.length === 2)!.children;

describe("les battants d'un passage", () => {
  it("tournent quand on les pousse", () => {
    const doors = door(false);
    doors.update(0.1, [someone(-0.5)]);
    doors.update(0.1, [someone(-0.2)]);
    expect(leaves(doors)[0]!.position.x).toBeCloseTo(-0.82);
    expect(leaves(doors)[0]!.rotation.y).not.toBeCloseTo(0);
  });

  it("à Karaoké-chō, coulissent dans le mur avant qu'on arrive, puis se referment", () => {
    const doors = door(true);
    const pushes: number[] = [];
    doors.onPush = (x) => pushes.push(x);
    for (let k = 0; k < 20; k++) {
      doors.update(1 / 60, [someone(-1.6 + k * 0.05)]);
    }
    const [left, right] = leaves(doors);
    // (le bord du battant dégage tout le passage, à 5 cm près)
    expect(left!.position.x + 0.82).toBeLessThan(-0.77);
    expect(right!.position.x - 0.82).toBeGreaterThan(0.77);
    expect(left!.rotation.y).toBe(0);
    expect(pushes).toEqual([0]);
    for (let k = 0; k < 60; k++) {
      doors.update(1 / 60, [someone(6)]);
    }
    expect(left!.position.x).toBeCloseTo(-0.82);
  });
});
