import { BoxGeometry, Matrix4, MeshLambertNodeMaterial } from "three/webgpu";
import { Swarm } from "./swarm";

describe("Swarm", () => {
  const swarm = () =>
    new Swarm(
      { cat: new BoxGeometry(), rat: new BoxGeometry() },
      { cat: 2, rat: 3 },
      new MeshLambertNodeMaterial(),
    );

  it("réunit toutes les copies, et chaque sommet sait laquelle est la sienne", () => {
    const { geometry } = swarm().mesh;
    const who = geometry.getAttribute("who");
    expect(geometry.getAttribute("position").count).toBe(5 * 24);
    expect(who.getX(0)).toBe(0);
    expect(who.getX(2 * 24)).toBe(2);
    expect(who.getX(5 * 24 - 1)).toBe(4);
  });

  it("place chaque copie à part, et la fait disparaître", () => {
    const all = swarm();
    const there = new Matrix4().makeTranslation(1, 2, 3);
    all.put("rat", 1, there);
    expect(all.at("rat", 1).equals(there)).toBe(true);
    expect(all.at("rat", 0).equals(there)).toBe(false);
    all.put("rat", 1, null);
    expect(all.at("rat", 1).elements[0]).toBe(0);
  });
});
