import { Color, InstancedMesh, Matrix4, Vector3 } from "three/webgpu";
import type { Pane } from "../sim/glass";
import { GlassView } from "./glass-view";

const pane = (x: number, more: Partial<Pane> = {}): Pane => ({
  ...{ x, y: 1.5, z: 0, along: "x", wide: 1.6, high: 3, broken: false },
  ...more,
});
/** Ses vitres : tout, sauf les éclats, qui viennent en dernier */
const sheetsOf = (view: GlassView) =>
  (view.root.children as InstancedMesh[]).slice(0, -1);
const wideAt = (mesh: InstancedMesh, at: number) => {
  const [matrix, scale] = [new Matrix4(), new Vector3()];
  mesh.getMatrixAt(at, matrix);
  matrix.decompose(new Vector3(), mesh.quaternion.clone(), scale);
  return scale.x;
};

describe("les vitres à l'écran", () => {
  it("un seul maillage quand elles se ressemblent, deux pour les grandes baies", () => {
    expect(sheetsOf(new GlassView([pane(0), pane(2)]))).toHaveLength(1);
    const view = new GlassView([
      ...[pane(0), pane(2, { bare: true }), pane(4)],
    ]);
    const sheets = sheetsOf(view);
    expect(sheets.map(({ count }) => count)).toEqual([2, 1]);
    // (les petits bois d'une fenêtre, et rien au milieu d'une baie)
    const [crossed, bare] = sheets.map(
      ({ geometry }) => geometry.getAttribute("position").count,
    );
    expect(crossed).toBeGreaterThan(bare!);
    // (la Tour officielle n'a que de grands carreaux)
    expect(sheetsOf(new GlassView([pane(0), pane(2)], true))).toHaveLength(1);
  });

  it("un vitrail a ses couleurs, et une fenêtre du château ses plombs", () => {
    const view = new GlassView([
      ...[pane(0), pane(2, { look: "lead" })],
      ...[pane(4, { bare: true, look: "stain" }), pane(6, { look: "lead" })],
    ]);
    const sheets = sheetsOf(view);
    expect(sheets.map(({ count }) => count)).toEqual([1, 2, 1]);
    const hues = sheets.map(({ geometry }) => {
      const color = geometry.getAttribute("color");
      return new Set(
        Array.from({ length: color.count }, (_, i) =>
          [color.getX(i), color.getY(i), color.getZ(i)]
            .map((v) => v.toFixed(2))
            .join(),
        ),
      ).size;
    });
    expect(hues[2]).toBeGreaterThanOrEqual(6);
    expect(hues[2]).toBeGreaterThan(hues[1]!);
    // Ses éclats sont de toutes les couleurs
    view.burst(2, 0, 1);
    const bits = view.root.children.at(-1) as InstancedMesh;
    const seen = new Set<string>();
    for (let i = 0; i < 34; i++) {
      const color = new Color();
      bits.getColorAt(i, color);
      seen.add(color.getHexString());
    }
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });

  it("retire celle qui casse, et ses éclats n'ont pas de bois si elle n'en a pas", () => {
    const panes = [pane(0), pane(2, { bare: true })];
    const view = new GlassView(panes);
    const [windows, bays] = sheetsOf(view) as [InstancedMesh, InstancedMesh];
    panes[1]!.broken = true;
    view.burst(1, 0, 1);
    expect(wideAt(windows, 0)).toBeCloseTo(1.6);
    expect(bays.visible).toBe(false);
    const bits = view.root.children.at(-1) as InstancedMesh;
    const tones = () => {
      const color = new Color();
      return new Set(
        Array.from({ length: 34 }, (_, i) => {
          bits.getColorAt(i, color);
          return color.getHexString();
        }),
      );
    };
    expect(tones().size).toBe(1);
    expect(bits.visible).toBe(true);
    view.update(2);
    expect(bits.visible).toBe(false);
  });
});
