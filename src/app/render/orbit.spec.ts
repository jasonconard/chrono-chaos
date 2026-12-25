import { STOREY } from "../craft/blueprint";
import { floorAt } from "../craft/pick";
import { Orbit } from "./orbit";

const bounds = { x: 0, z: 0, w: 40, d: 30 };
const DEG = Math.PI / 180;
function start(): Orbit {
  const orbit = new Orbit(bounds);
  orbit.resize(827, 374);
  return orbit;
}
/** Le point du sol sous ce pixel */
const under = (orbit: Orbit, x: number, y: number) =>
  floorAt(orbit.ray(x, y), orbit.level)!;

describe("la caméra de la maquette", () => {
  it("dit quels côtés elle a devant elle", () => {
    const orbit = start();
    const seen = [0, 45, 90, 180, 225, 270, 315].map((angle) => {
      orbit.state.yaw = angle * DEG;
      return orbit.ahead();
    });
    expect(seen).toEqual([1, 5, 4, 2, 10, 8, 9]);
    // (une marge, pour ne pas hésiter entre deux murs)
    orbit.state.yaw = 0.3;
    expect(orbit.ahead()).toBe(1);
  });

  it("garde le sol sous le doigt, où qu'il soit", () => {
    const orbit = start();
    orbit.state.far = 25;
    orbit.state.yaw = 0.7;
    for (const level of [0, 2]) {
      orbit.level = level;
      for (const [x, y] of [
        ...([
          [413, 187],
          [90, 330],
          [700, 60],
        ] as const),
      ]) {
        const before = under(orbit, x, y);
        orbit.pan(22, -13, x + 22, y - 13);
        const after = under(orbit, x + 22, y - 13);
        expect(after.x).toBeCloseTo(before.x, 6);
        expect(after.z).toBeCloseTo(before.z, 6);
      }
    }
  });

  it("zoome et tourne autour du point visé", () => {
    const orbit = start();
    orbit.state.far = 30;
    const before = under(orbit, 300, 200);
    orbit.zoom(1.5, 300, 200);
    expect(orbit.state.far).toBeCloseTo(20);
    orbit.turn(0.4, 300, 200);
    expect(orbit.state.yaw).toBeCloseTo(0.4);
    const after = under(orbit, 300, 200);
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.z).toBeCloseTo(before.z, 6);
  });

  it("s'arrête à 8 et 260 m", () => {
    const orbit = start();
    orbit.zoom(1000);
    expect(orbit.state.far).toBe(8);
    orbit.zoom(1 / 1000);
    expect(orbit.state.far).toBe(260);
  });

  it("ne quitte pas la carte de plus de 5 m", () => {
    const orbit = start();
    const drag = (dx: number, dy: number) => {
      for (let k = 0; k < 30; k++) {
        orbit.pan(dx, dy);
      }
    };
    drag(-99, -99);
    expect(orbit.state).toMatchObject({ x: 45, z: 35 });
    // (un doigt sorti de l'écran par le haut)
    drag(500, 5000);
    expect(orbit.state).toMatchObject({ x: -5, z: -5 });
    // (une carte qui rétrécit ramène la vue)
    orbit.bounds = { x: 10, z: 10, w: 10, d: 10 };
    expect(orbit.state).toMatchObject({ x: 5, z: 5 });
  });

  it("projette un point là d'où part son rayon", () => {
    const orbit = start();
    orbit.state.yaw = 2;
    const { x, z } = under(orbit, 610, 90);
    const [px, py] = orbit.project(x, 0, z);
    expect(px).toBeCloseTo(610, 6);
    expect(py).toBeCloseTo(90, 6);
    // (en haut d'un mur : plus haut à l'écran)
    expect(orbit.project(x, STOREY, z)[1]).toBeLessThan(90);
  });

  it("montre toute la carte à l'ouverture, et suit l'étage", () => {
    const orbit = start();
    const corners = [0, 40].flatMap((x) => [0, 30].map((z) => [x, z] as const));
    for (const [x, z] of corners) {
      const [px, py] = orbit.project(x, 0, z);
      expect(px).toBeGreaterThan(0);
      expect(px).toBeLessThan(827);
      expect(py).toBeGreaterThan(0);
      expect(py).toBeLessThan(374);
    }
    const [, before] = orbit.project(20, 0, 15);
    orbit.level = 1;
    expect(orbit.project(20, STOREY, 15)[1]).toBeCloseTo(before, 6);
  });

  it("laisse la place des barres : la carte tient dans ce qui reste libre", () => {
    const orbit = new Orbit(bounds);
    orbit.inset = { top: 60, right: 70, bottom: 130, left: 66 };
    orbit.resize(827, 374);
    for (const x of [0, 40]) {
      for (const z of [0, 30]) {
        const [px, py] = orbit.project(x, 0, z);
        expect(px).toBeGreaterThan(66);
        expect(px).toBeLessThan(827 - 70);
        expect(py).toBeGreaterThan(60);
        expect(py).toBeLessThan(374 - 130);
      }
    }
    // Le point visé est au milieu de la place libre
    const [cx, cy] = orbit.project(20, 0, 15);
    expect(cx).toBeCloseTo((66 + 757) / 2, 6);
    expect(cy).toBeCloseTo((60 + 244) / 2, 6);
    expect(orbit.middle).toEqual([(66 + 757) / 2, (60 + 244) / 2]);
    const { x, z } = under(orbit, 300, 100);
    expect(orbit.project(x, 0, z)[0]).toBeCloseTo(300, 6);
    // (zoomer sans doigt : autour de ce milieu)
    orbit.zoom(2);
    expect(orbit.state).toMatchObject({ x: 20, z: 15 });
  });

  it("sait d'où un endroit se verrait bien, sans bouger", () => {
    const orbit = start();
    const before = { ...orbit.state };
    const seen = orbit.framed({ x: 10, z: 10, w: 8, d: 6 });
    expect(orbit.state).toEqual(before);
    expect(seen).toMatchObject({ x: 14, z: 13, yaw: before.yaw });
    expect(seen.far).toBeLessThan(before.far / 2);
    // (un mètre du sol, au milieu de la vue)
    const [west] = orbit.project(before.x, 0, before.z);
    const [east] = orbit.project(before.x + 1, 0, before.z);
    expect(orbit.metre).toBeCloseTo(east - west, 6);
  });

  it("prévient quand la vue bouge", () => {
    const orbit = start();
    const moved = vi.fn();
    orbit.onMove = moved;
    orbit.pan(4, 0);
    orbit.zoom(1.1);
    orbit.turn(0.1);
    expect(moved).toHaveBeenCalledTimes(3);
  });
});
