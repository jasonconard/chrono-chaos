import { Matrix4, MeshLambertNodeMaterial } from "three/webgpu";
import { box, lamp, wood } from "./form";
import { Rig } from "./rig";

const cube = box([0, 1], [0, 1], [0, 1], wood("#806040"));
const light = box([0, 1], [0, 1], [0, 1], lamp("#404040"));
const make = () => new Rig([cube, light, cube], new MeshLambertNodeMaterial());
const attribute = ({ mesh }: Rig, name: string) =>
  mesh.geometry.getAttribute(name) as import("three/webgpu").BufferAttribute;
/** La boîte d'un morceau : 24 sommets chacun */
const span = (rig: Rig, part: number, axis: number) => {
  const { array } = attribute(rig, "position");
  const all = Array.from(array.slice(72 * part, 72 * (part + 1))).filter(
    (_, k) => k % 3 === axis,
  );
  return [Math.min(...all), Math.max(...all)];
};

describe("un maillage dont des morceaux bougent", () => {
  it("ne déplace que celui qu'on lui dit", () => {
    const rig = make();
    rig.place(1, new Matrix4().makeTranslation(5, 0, 0));
    expect(span(rig, 0, 0)).toEqual([0, 1]);
    expect(span(rig, 1, 0)).toEqual([5, 6]);
    expect(span(rig, 2, 0)).toEqual([0, 1]);
    // (seul ce morceau repart vers la carte graphique)
    expect(attribute(rig, "position").updateRanges).toEqual([
      { start: 72, count: 72 },
    ]);
    // (et toujours depuis sa forme d'origine)
    rig.place(1, new Matrix4().makeTranslation(7, 0, 0));
    expect(span(rig, 1, 0)).toEqual([7, 8]);
  });

  it("coupe ce qui dépasserait du passage", () => {
    const rig = make();
    rig.place(0, new Matrix4().makeTranslation(0, 0.6, 0), 1.2);
    const [low, high] = span(rig, 0, 1);
    expect(low).toBeCloseTo(0.6);
    expect(high).toBeCloseTo(1.2);
    rig.place(0, new Matrix4().makeTranslation(0, 3, 0), 1.2);
    expect(span(rig, 0, 1)[1]).toBeCloseTo(1.2);
  });

  it("allume un morceau, sans rien réécrire s'il l'est déjà", () => {
    const rig = make();
    const live = attribute(rig, "live");
    rig.light(1, 1);
    expect(Array.from(live.array.slice(0, 24)).some((v) => v > 0)).toBe(false);
    expect(Array.from(live.array.slice(24, 48)).every((v) => v === 1)).toBe(
      true,
    );
    const { version } = live;
    rig.light(1, 1);
    expect(live.version).toBe(version);
  });
});
