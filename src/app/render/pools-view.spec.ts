import {
  type Mesh,
  type MeshLambertNodeMaterial,
  Object3D,
} from "three/webgpu";
import type { Blueprint } from "../craft/blueprint";
import { packed } from "../craft/mask";
import { POOL, reliefOf } from "../craft/relief";
import { Murk, poolsOf } from "./pools-view";

const [W, D] = [20, 16];
const planOf = (more: Partial<Blueprint>): Blueprint => ({
  ...{ version: 1, name: "essai", halls: [], spawns: [], arms: [] },
  ...{ ground: { x: 0, z: 0, w: W, d: D }, ...more },
});
const meshOf = (more: Partial<Blueprint>) =>
  poolsOf(reliefOf(planOf(more)), [-10, -8]);
/** Ses sommets : où, et combien d'eau dessous */
const vertices = ({ geometry }: Mesh) => {
  const { position, deep } = geometry.attributes;
  return Array.from({ length: position!.count }, (_, k) => ({
    x: position!.getX(k),
    y: position!.getY(k),
    z: position!.getZ(k),
    deep: deep!.getX(k),
  }));
};
const pools = [
  { x: 3, z: 3, w: 4, d: 5, deep: true as const },
  { x: 12, z: 4, w: 2, d: 6 },
];

describe("la surface de l'eau", () => {
  it("n'existe pas sur une carte sans eau", () => {
    expect(meshOf({})).toBeNull();
    const mounds = [{ x: 3, z: 3, w: 4, d: 4, high: 1 as const }];
    expect(meshOf({ mounds })).toBeNull();
  });

  it("couvre toutes les nappes d'un seul maillage, à sa place dans le monde", () => {
    const mesh = meshOf({ pools })!;
    expect(mesh.geometry.index!.count).toBe(6 * (4 * 5 + 2 * 6));
    expect(mesh.position.toArray()).toEqual([-10, 0, -8]);
    const at = vertices(mesh);
    expect(at.every(({ y }) => Math.abs(y + POOL.below) < 1e-6)).toBe(true);
    for (const [x, deep] of [
      [5, POOL.deep],
      [13, POOL.shallow],
    ] as const) {
      const found = at.filter((one) => one.x === x);
      expect(found.length).toBeGreaterThan(0);
      found.forEach((one) => expect(one.deep).toBeCloseTo(deep, 2));
    }
    expect(mesh.castShadow).toBe(false);
  });

  it("dit jusqu'où l'eau monte sur une berge adoucie, à l'endroit exact", () => {
    const soft = packed(
      Uint8Array.from({ length: W * D }, (_, k) => {
        const [x, z] = [k % W, Math.floor(k / W)];
        const [across, along] = [Math.abs(x - 5), Math.abs(z - 5.5)];
        // (tout autour du milieu, qui garde son fond)
        return Math.max(across, along) < 4 && across + along > 2 ? 1 : 0;
      }),
    );
    const plan = planOf({ pools: [pools[0]!], soft });
    const relief = reliefOf(plan);
    const at = vertices(poolsOf(relief)!);
    // (la nappe déborde sous le sol : la profondeur y passe sous zéro)
    expect(at.some(({ deep }) => deep < 0)).toBe(true);
    expect(at.some(({ deep }) => deep > 0.5)).toBe(true);
    at.forEach(({ x, y, z, deep }) => {
      const near = [0.001, -0.001].flatMap((a) =>
        [0.001, -0.001].map((b) => y - relief.heightAt(x + a, z + b)),
      );
      expect(Math.min(...near.map((one) => Math.abs(one - deep)))).toBeLessThan(
        0.01,
      );
    });
  });

  it("garde la matière qu'on lui donne", () => {
    const own = meshOf({ pools })!.material as MeshLambertNodeMaterial;
    expect(own.transparent).toBe(true);
    expect(own.depthWrite).toBe(false);
    const relief = reliefOf(planOf({ pools }));
    expect(poolsOf(relief, [0, 0], own)!.material).toBe(own);
  });
});

describe("l'œil sous la surface", () => {
  it("ne voit bleu que là", () => {
    const waters = [{ x0: 0, z0: 0, x1: 4, z1: 4, y: -0.05 }];
    const murk = new Murk({ waters });
    const eye = new Object3D();
    const seen = (x: number, y: number, z: number) => {
      eye.position.set(x, y, z);
      murk.update(eye);
      return murk.mesh.visible;
    };
    // (une première fois, pour que son programme soit prêt)
    expect(seen(2, 1, 2)).toBe(true);
    expect(seen(2, 1, 2)).toBe(false);
    expect(seen(2, -1, 2)).toBe(true);
    expect(seen(6, -1, 2)).toBe(false);
  });
});
