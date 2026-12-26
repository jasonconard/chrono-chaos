import { castRay } from "../sim/ray";
import { BODY, type Body, moveBody } from "../sim/collide";
import type { Blueprint, Hall } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { type Axis, Lattice } from "./lattice";
import { placePieces } from "./place-pieces";
import { readBlueprint } from "./read";
import { partsOf } from "./rim-pieces";

const keep = (more: Partial<Hall> = {}, w = 6, d = 5): Blueprint => ({
  ...{ version: 1, name: "essai", spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 20, d: 20 },
  halls: [{ x: 4, z: 4, w, d, dress: "castle/keep", top: "terrace", ...more }],
});
/** Les pleins (1) et les creux (0) d'un bord de la terrasse, d'un coin à l'autre */
const teeth = (plan: Blueprint, axis: Axis, long: number, at = 4) => {
  const lattice = new Lattice(plan);
  return Array.from({ length: long }, (_, k) => {
    const edge = lattice.edge(
      1,
      axis,
      ...((axis === "x" ? [4 + k, at] : [at, 4 + k]) as [number, number]),
    );
    expect(edge.kind).toBe("battlement");
    return edge.part;
  }).join("");
};

describe("les créneaux", () => {
  it("bordent d'eux-mêmes la terrasse d'un château, pas les autres", () => {
    const kind = (dress: string, rim?: Hall["rim"]) =>
      new Lattice(keep({ dress, ...(rim ? { rim } : {}) })).edge(1, "x", 5, 4)
        .kind;
    expect(kind("castle/keep")).toBe("battlement");
    expect(kind("castle/keep", "rail")).toBe("rail");
    expect(kind("saloon")).toBe("parapet");
    expect(kind("tower/office")).toBe("parapet");
    expect(kind("saloon", "battlement")).toBe("battlement");
  });

  it("alternent, un plein à chaque coin, pareils dans les deux sens", () => {
    expect(teeth(keep(), "x", 6)).toBe("101101");
    expect(teeth(keep(), "x", 6, 9)).toBe("101101");
    expect(teeth(keep(), "z", 5)).toBe("10101");
    expect(teeth(keep({}, 12, 4), "x", 12)).toBe("101010010101");
    expect(teeth(keep({}, 3, 4), "z", 4)).toBe("1001");
  });

  it("un tir passe par le creux et s'arrête sur le plein", () => {
    const plan = keep({}, 5, 5);
    const { blocks } = buildRoom(plan);
    const [dx, dz] = shiftOf(new Lattice(plan));
    /** Tire vers le nord, à travers la bordure sud, au milieu de cette case */
    const shot = (k: number, up: number) => {
      const from = { x: 4 + k + 0.5 + dx, y: 3.8 + up, z: 12 + dz };
      const hit = castRay({ ...from, dx: 0, dy: 0, dz: -1 }, blocks, [], 4);
      return hit ? Math.round(100 * (12 - hit.t)) / 100 : null;
    };
    for (const k of [0, 2, 4]) {
      expect([k, shot(k, 0.5), shot(k, 1.2), shot(k, 1.7)]).toEqual([
        ...[k, 9.18, 9.18, null],
      ]);
    }
    for (const k of [1, 3]) {
      expect([k, shot(k, 0.5), shot(k, 1.2), shot(k, 1.7)]).toEqual([
        ...[k, 9.18, null, null],
      ]);
    }
  });

  it("on ne passe ni par le plein, ni par le creux", () => {
    const plan = keep({}, 5, 5);
    const { blocks } = buildRoom(plan);
    const [dx, dz] = shiftOf(new Lattice(plan));
    for (const x of [5.5, 6, 6.5]) {
      const body: Body = {
        ...{ x: x + dx, y: 3.8, z: 6.5 + dz, vx: 0, vy: 0, vz: 0 },
        grounded: true,
      };
      for (let i = 0; i < 120; i++) {
        [body.vx, body.vy, body.vz] = [0, -4, 4];
        moveBody(body, blocks, 1 / 60);
      }
      expect(body.z - dz).toBeCloseTo(9 - 0.175 - BODY.radius, 1);
      expect(body.y).toBeCloseTo(3.8, 1);
    }
  });

  it("ce qu'on voit est ce qui arrête", () => {
    const plan = keep({}, 6, 5);
    const lattice = new Lattice(plan);
    const { blocks } = buildRoom(plan);
    const seen = placePieces(lattice)
      .filter(({ piece }) => /^(creneau|merlon)/.test(piece))
      .flatMap(({ piece, x, y, z, turn }) => {
        const spin = (turn * Math.PI) / 180;
        const [cos, sin] = [Math.cos(spin), Math.sin(spin)];
        return partsOf(new Map(), piece)!.map(({ places }) => {
          const [min, max] = [
            [9e9, 9e9, 9e9],
            [-9e9, -9e9, -9e9],
          ];
          for (let i = 0; i < places.length; i += 3) {
            const [px, py, pz] = [places[i]!, places[i + 1]!, places[i + 2]!];
            const at = [
              x + px * cos + pz * sin,
              y + py,
              z + pz * cos - px * sin,
            ];
            at.forEach((v, k) => {
              min[k] = Math.min(min[k]!, v);
              max[k] = Math.max(max[k]!, v);
            });
          }
          return { min, max };
        });
      });
    expect(seen.length).toBeGreaterThan(20);
    const [dx, dz] = shiftOf(lattice);
    const inside = (
      list: readonly { min: readonly number[]; max: readonly number[] }[],
      at: readonly number[],
    ) =>
      list.some(({ min, max }) =>
        at.every((v, k) => v > min[k]! && v < max[k]!),
      );
    // Au milieu de chaque case et sur chaque coin, du plancher au-dessus des pleins
    for (const up of [0.4, 0.85, 1, 1.55, 1.7]) {
      for (let k = 0; k <= 6; k += 0.5) {
        for (const at of [
          [4 + k + dx, 3.8 + up, 9 + dz],
          [4 + dx, 3.8 + up, 4 + Math.min(5, k) + dz],
        ]) {
          expect([at, inside(seen, at)]).toEqual([at, inside(blocks, at)]);
        }
      }
    }
  });

  it("se lisent dans un fichier, sur un toit comme sur un côté", () => {
    const plan = keep({ rim: "battlement", walls: { s: "battlement" } });
    const read = readBlueprint(JSON.parse(JSON.stringify(plan)));
    expect(read?.halls[0]).toMatchObject({
      ...{ rim: "battlement", walls: { s: "battlement" } },
    });
  });
});
