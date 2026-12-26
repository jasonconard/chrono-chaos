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

/** Ce que cache une vitre d'un rang (de 0, en bas, à 1) : la part de largeur opaque */
const hidden = ({ geometry }: InstancedMesh, high: number) => {
  const [at, color] = [
    geometry.getAttribute("position"),
    geometry.getAttribute("color"),
  ];
  const index = geometry.index?.array ?? [...Array(at.count).keys()];
  const y = high - 0.5;
  const seen = Array.from({ length: 200 }, (_, k) => (k + 0.5) / 200 - 0.5);
  return (
    seen.filter((x) => {
      for (let t = 0; t < index.length; t += 3) {
        const three = [index[t]!, index[t + 1]!, index[t + 2]!];
        const sides = three.map((i, k) => {
          const j = three[(k + 1) % 3]!;
          return (
            (at.getX(j) - at.getX(i)) * (y - at.getY(i)) -
            (at.getY(j) - at.getY(i)) * (x - at.getX(i))
          );
        });
        if (
          color.getW(three[0]!) > 0.9 &&
          (sides.every((s) => s > 0) || sides.every((s) => s < 0))
        ) {
          return true;
        }
      }
      return false;
    }).length / seen.length
  );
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

  it("à la villa, une guillotine de petits carreaux, et une verrière sur son soubassement", () => {
    const view = new GlassView([
      ...[pane(0, { look: "sash" }), pane(2, { bare: true, look: "iron" })],
    ]);
    const sheets = sheetsOf(view);
    expect(sheets).toHaveLength(2);
    const [sash, iron] = sheets as [InstancedMesh, InstancedMesh];
    // (la traverse où les deux châssis se rejoignent, et les petits bois)
    expect(hidden(sash, 0.5)).toBe(1);
    expect(hidden(sash, 0.35)).toBeGreaterThan(0.08);
    expect(hidden(sash, 0.35)).toBeLessThan(0.3);
    expect(hidden(iron, 0.07)).toBe(1);
    expect(hidden(iron, 0.4)).toBeLessThan(0.25);
    // Une grande carte en a des dizaines
    for (const { geometry } of sheets) {
      const count = geometry.index?.count ?? 0;
      expect(count / 3).toBeGreaterThan(20);
      expect(count / 3).toBeLessThanOrEqual(150);
    }
  });

  it("à Bourbon Alley, deux guillotines côte à côte, et une devanture sur ses panneaux", () => {
    const view = new GlassView([
      ...[pane(0, { look: "hung" }), pane(2, { bare: true, look: "shop" })],
    ]);
    const sheets = sheetsOf(view);
    expect(sheets).toHaveLength(2);
    const [hung, shop] = sheets as [InstancedMesh, InstancedMesh];
    // (la traverse, où les châssis se rejoignent ; dessous, pas de petits bois)
    expect(hidden(hung, 0.5)).toBe(1);
    expect(hidden(hung, 0.25)).toBeLessThan(hidden(hung, 0.75));
    expect(hidden(hung, 0.75)).toBeLessThan(0.3);
    // Une devanture : un soubassement plein, une grande vitre nue, une imposte
    expect(hidden(shop, 0.07)).toBe(1);
    expect(hidden(shop, 0.45)).toBeLessThan(0.05);
    expect(hidden(shop, 0.88)).toBeGreaterThan(0.05);
    for (const { geometry } of sheets) {
      const count = geometry.index?.count ?? 0;
      expect(count / 3).toBeGreaterThan(20);
      expect(count / 3).toBeLessThanOrEqual(150);
    }
  });

  it("à la Planète K, de l'acier au bunker et des os au vaisseau, coins coupés, et des verrières à côtes", () => {
    const view = new GlassView([
      ...[pane(0, { look: "slit" }), pane(2, { bare: true, look: "truss" })],
      ...[pane(4, { look: "eye" }), pane(6, { bare: true, look: "ribs" })],
    ]);
    const sheets = sheetsOf(view) as InstancedMesh[];
    expect(sheets).toHaveLength(4);
    const [slit, truss, eye, ribs] = sheets as [
      ...[InstancedMesh, InstancedMesh, InstancedMesh, InstancedMesh],
    ];
    // Les coins sont pris dans le cadre : on y voit moins large qu'au milieu
    for (const one of [slit, eye]) {
      expect(hidden(one, 0.06)).toBeGreaterThan(hidden(one, 0.35) + 0.08);
      expect(hidden(one, 0.94)).toBeGreaterThan(hidden(one, 0.35) + 0.08);
      expect(hidden(one, 0.35)).toBeLessThan(0.2);
    }
    // (un hublot est plus rond qu'une meurtrière)
    expect(hidden(eye, 0.1)).toBeGreaterThan(hidden(slit, 0.1));
    // Une verrière : des côtes, et l'on voit entre elles
    for (const one of [truss, ribs]) {
      expect(hidden(one, 0.06)).toBe(1);
      expect(hidden(one, 0.4)).toBeGreaterThan(0.08);
      expect(hidden(one, 0.4)).toBeLessThan(0.35);
    }
    for (const { geometry } of sheets) {
      const count = geometry.index?.count ?? 0;
      expect(count / 3).toBeGreaterThan(20);
      expect(count / 3).toBeLessThanOrEqual(150);
    }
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
