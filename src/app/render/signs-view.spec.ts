import type { Mesh } from "three/webgpu";
import type { Thing } from "../craft/blueprint";
import { MOST_PLACARDS, placardsIn } from "../craft/placards";
import { CELL, SHEET, signShape } from "./signs-view";

const sign = (more: Partial<Thing> = {}): Thing => ({
  ...{ piece: "pancarte", x: 5, z: 6, text: "Bar" },
  ...more,
});
const shapeOf = (...things: Thing[]) => signShape(placardsIn(things, [0, 0]));
/** Les coins de chaque face, et vers où elle regarde, d'après l'ordre de ses triangles */
const facesOf = (geometry: Mesh["geometry"]) => {
  const { position, uv } = geometry.attributes;
  const index = geometry.index!;
  return Array.from({ length: index.count / 6 }, (_, face) => {
    const at = [0, 1, 2].map((k) => index.getX(face * 6 + k));
    const [a, b, c] = at.map(
      (k) => [position!.getX(k), position!.getY(k), position!.getZ(k)] as const,
    ) as [...(readonly [number, number, number])[]];
    const [u, v] = [b!, c!].map((p) => p.map((n, k) => n - a![k]!));
    const normal = [
      u![1]! * v![2]! - u![2]! * v![1]!,
      u![2]! * v![0]! - u![0]! * v![2]!,
      u![0]! * v![1]! - u![1]! * v![0]!,
    ];
    const long = Math.hypot(...normal);
    const corners = [0, 1, 2, 3].map((k) => ({
      x: position!.getX(face * 4 + k),
      y: position!.getY(face * 4 + k),
      z: position!.getZ(face * 4 + k),
      u: uv!.getX(face * 4 + k),
      v: uv!.getY(face * 4 + k),
    }));
    return {
      corners,
      normal: normal.map((n) => Math.round((n / long) * 100) / 100 + 0),
    };
  });
};

describe("le texte des pancartes", () => {
  it("se lit des deux côtés d'une pancarte plantée, d'un seul côté d'une plaque", () => {
    const [front, back, wall, ...rest] = facesOf(
      shapeOf(sign(), sign({ piece: "plaque", y: 1.8 })),
    );
    expect(rest).toEqual([]);
    expect(front!.normal).toEqual([0, 0, 1]);
    expect(back!.normal).toEqual([0, 0, -1]);
    expect(wall!.normal).toEqual([0, 0, 1]);
    // (de chaque côté de la planche)
    front!.corners.forEach(({ z }) => expect(z).toBeGreaterThan(6.075));
    back!.corners.forEach(({ z }) => expect(z).toBeLessThan(5.925));
  });

  it("n'est jamais à l'envers : le début du texte est à gauche de qui le regarde", () => {
    for (const { corners, normal } of facesOf(shapeOf(sign({ turn: 45 })))) {
      const [start, end] = [
        corners.reduce((a, b) => (b.u < a.u ? b : a)),
        corners.reduce((a, b) => (b.u > a.u ? b : a)),
      ];
      // (la droite de celui qui est devant la face)
      const right = [normal[2]!, -normal[0]!] as const;
      const along = (end.x - start.x) * right[0] + (end.z - start.z) * right[1];
      expect(along).toBeGreaterThan(0.9);
      const [low, high] = [
        corners.reduce((a, b) => (b.y < a.y ? b : a)),
        corners.reduce((a, b) => (b.y > a.y ? b : a)),
      ];
      expect(high.v).toBeGreaterThan(low.v);
    }
  });

  it("a chacun sa case, sans déborder sur celle d'à côté", () => {
    const things = Array.from({ length: MOST_PLACARDS }, (_, x) =>
      sign({ piece: "plaque", x }),
    );
    const cells = facesOf(shapeOf(...things)).map(({ corners }) => {
      const [us, vs] = [corners.map(({ u }) => u), corners.map(({ v }) => v)];
      const [x0, x1] = [Math.min(...us) * SHEET.w, Math.max(...us) * SHEET.w];
      const [y0, y1] = [Math.min(...vs) * SHEET.h, Math.max(...vs) * SHEET.h];
      expect(x1 - x0).toBeLessThanOrEqual(CELL.w);
      expect(y1 - y0).toBeLessThanOrEqual(CELL.h);
      const cell = [x0, y0].map((n, k) => Math.floor(n / [CELL.w, CELL.h][k]!));
      expect(Math.floor((x1 - 0.01) / CELL.w)).toBe(cell[0]);
      expect(Math.floor((y1 - 0.01) / CELL.h)).toBe(cell[1]);
      return cell.join();
    });
    expect(new Set(cells).size).toBe(MOST_PLACARDS);
  });
});
