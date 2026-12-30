import type { Fighter } from "../sim/fighter";
import { SLIDERS } from "../sim/karaoke-fittings";
import { Sliders } from "./sliders";

const DOOR = SLIDERS[0];
const at = (z: number, more: { alive?: boolean; y?: number } = {}) =>
  ({
    alive: more.alive ?? true,
    body: { x: DOOR.x, y: more.y ?? 0, z: DOOR.z + z },
  }) as Fighter;
const run = (sliders: Sliders, seconds: number, ...who: Fighter[]) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    sliders.update(1 / 60, who);
  }
  return sliders.doors.map(({ gap }) => gap);
};

describe("les portes automatiques", () => {
  it("s'écartent devant quelqu'un, et pas celle d'à côté", () => {
    const sliders = new Sliders(SLIDERS);
    expect(run(sliders, 1)).toEqual([0, 0]);
    expect(run(sliders, 0.6, at(-1.5))).toEqual([1, 0]);
  });

  it("sont ouvertes avant qu'un coureur n'y arrive", () => {
    const sliders = new Sliders(SLIDERS);
    for (let z = -4; z < -0.3; z += 7 / 60) {
      sliders.update(1 / 60, [at(z)]);
    }
    expect(sliders.doors[0]!.gap).toBe(1);
  });

  it("attendent un peu, puis se referment", () => {
    const sliders = new Sliders(SLIDERS);
    run(sliders, 1, at(1));
    expect(run(sliders, 0.5)[0]).toBe(1);
    expect(run(sliders, 2)[0]).toBe(0);
  });

  it("s'entendent une fois en s'ouvrant, une fois en se refermant", () => {
    const heard: string[] = [];
    const sliders = new Sliders(SLIDERS, ({ x }, opens) =>
      heard.push(`${x === DOOR.x} ${opens}`),
    );
    run(sliders, 1);
    expect(heard).toEqual([]);
    run(sliders, 2, at(1));
    expect(heard).toEqual(["true true"]);
    run(sliders, 3);
    expect(heard).toEqual(["true true", "true false"]);
  });

  it("ne bougent ni pour un vaincu, ni pour quelqu'un à l'étage", () => {
    const sliders = new Sliders(SLIDERS);
    expect(run(sliders, 1, at(0, { alive: false }), at(0, { y: 3.4 }))).toEqual(
      [0, 0],
    );
  });
});
