import { Nav } from "./nav";
import { ROOM } from "./room";

const nav = new Nav(ROOM.blocks);
const path = (from: [number, number], to: [number, number]) => {
  const out: number[] = [];
  const found = nav.path(from[0], from[1], to[0], to[1], out);
  return { found, out };
};

describe("Nav", () => {
  it("trouve le sol, les caisses et les plateformes", () => {
    expect(nav.heightAt(0, 0)).toBeCloseTo(0);
    expect(nav.heightAt(9.5, -6.5)).toBeCloseTo(1.8);
    expect(nav.heightAt(-10, -7)).toBeCloseTo(1.2);
  });

  it("refuse l'intérieur d'un pilier", () => {
    expect(nav.walkable(-4.5, -1.5)).toBe(false);
  });

  it("passe la porte pour sortir du départ", () => {
    const { found, out } = path([0, 7.5], [0, 0]);
    expect(found).toBe(true);
    expect(out.length).toBeLessThan(24);
  });

  it("monte sur la plateforme par la rampe, sans mur à franchir", () => {
    const { found, out } = path([0, 0], [8, -8]);
    expect(found).toBe(true);
    for (let i = 1; i < out.length; i++) {
      const rise = nav.height(out[i]!) - nav.height(out[i - 1]!);
      expect(rise).toBeLessThan(0.41);
    }
    expect(out.some((cell) => nav.z(cell) > -2 && nav.x(cell) > 9)).toBe(true);
  });

  it("relie tous les points de départ entre eux", () => {
    const [first, ...others] = ROOM.spawns;
    for (const { x, z } of others) {
      expect(path([first!.x, first!.z], [x, z]).found).toBe(true);
      expect(path([x, z], [first!.x, first!.z]).found).toBe(true);
    }
  });

  it("voit une ligne droite libre, et le mur qui la coupe", () => {
    expect(nav.straight(-2, 0, 2, 0)).toBe(true);
    expect(nav.straight(-2, 2, -2, 7)).toBe(false);
  });
});
