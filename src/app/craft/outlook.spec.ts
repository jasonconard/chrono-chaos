import type { Block } from "../sim/room";
import { outlook } from "./outlook";

const wall = (x0: number, z0: number, x1: number, z1: number): Block => ({
  look: "plank",
  ...{ min: [x0, 0, z0], max: [x1, 3, z1] },
});
/** Le côté où l'on regarde : 0 au nord (−z), 90 à l'ouest */
const degrees = (yaw: number) =>
  Math.round(((yaw * 180) / Math.PI + 720) % 360) % 360;

describe("la direction d'un départ", () => {
  it("regarde le centre de la carte quand rien ne le cache", () => {
    const { yaw } = outlook({ x: 0, y: 0, z: 9, yaw: 0 }, []);
    expect(degrees(yaw)).toBe(0);
    const [west] = [outlook({ x: 9, y: 0, z: 0, yaw: 0 }, [])];
    expect(degrees(west.yaw)).toBe(90);
  });

  it("tourne le dos au mur qu'on aurait devant le nez", () => {
    const near = wall(-5, 7, 5, 7.4);
    const { yaw } = outlook({ x: 0, y: 0, z: 9, yaw: 0 }, [near]);
    expect(degrees(yaw)).toBeGreaterThan(80);
    expect(degrees(yaw)).toBeLessThan(280);
  });

  it("choisit la vue la plus proche du centre parmi les bonnes", () => {
    // (devant et à droite, des murs ; à gauche et derrière, c'est libre)
    const walls = [wall(-1, 6, 12, 6.4), wall(2, 6, 2.4, 14)];
    const { yaw } = outlook({ x: 0, y: 0, z: 9, yaw: 0 }, walls);
    expect(degrees(yaw)).toBeGreaterThan(10);
    expect(degrees(yaw)).toBeLessThan(100);
  });

  it("ne déplace pas le départ, et regarde quelque part même enfermé", () => {
    const box = [
      ...[wall(-1, -1.4, 1, -1), wall(-1, 1, 1, 1.4)],
      ...[wall(-1.4, -1, -1, 1), wall(1, -1, 1.4, 1)],
    ];
    const spot = { x: 0.2, y: 0, z: 0.3, yaw: 0 };
    const turned = outlook(spot, box);
    expect(turned).toEqual({ ...spot, yaw: turned.yaw });
    expect(Number.isFinite(turned.yaw)).toBe(true);
  });
});
