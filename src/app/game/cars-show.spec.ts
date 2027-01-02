import { type Car, carAt } from "../sim/cars";
import type { Fighter } from "../sim/fighter";
import { CarsShow } from "./cars-show";

const spot = carAt("sedan", 0, 0, 0, "x+", [2, 0.9, 1.6], [0.7, 1]);
const by = {} as Fighter;

function setup(mode: Car["mode"] = "whole") {
  const car: Car = { spot, mode, hurt: 0, since: 0, by: null };
  const heard: string[] = [];
  const puffs: boolean[] = [];
  const show = new CarsShow([car], {
    hear: (_, sound) => heard.push(sound),
    smoke: (_, pale) => puffs.push(pale),
  });
  const pass = (seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) {
      car.since += 1 / 60;
      show.update(1 / 60);
    }
  };
  const become = (state: "smoke" | "burn" | "wreck") => {
    Object.assign(car, { mode: state, since: 0 });
    show.on({ type: "engine", at: 0, by, state });
  };
  return { show, heard, puffs, pass, become };
}

describe("le spectacle d'une voiture", () => {
  it("se tait tant qu'on la laisse tranquille", () => {
    const { heard, puffs, pass, show } = setup();
    pass(3);
    expect([heard, puffs, show.lit]).toEqual([[], [], false]);
  });

  it("fume, brûle, explose, puis refroidit en silence", () => {
    const { heard, puffs, pass, become, show } = setup();
    become("smoke");
    pass(1);
    expect(puffs.length).toBeGreaterThan(5);
    expect(puffs.every(Boolean)).toBe(true);
    expect(show.lit).toBe(false);
    become("burn");
    pass(1);
    expect(show.lit).toBe(true);
    expect(puffs.at(-1)).toBe(false);
    become("wreck");
    pass(40);
    expect(heard).toEqual(["vapour", "kindle", "wreck", "scrap", "embers"]);
    expect(show.lit).toBe(false);
    const count = puffs.length;
    pass(5);
    expect(puffs).toHaveLength(count);
  });

  it("recommence à la partie suivante", () => {
    const { heard, pass, become } = setup();
    become("wreck");
    pass(4);
    become("wreck");
    pass(4);
    expect(heard.filter((one) => one === "scrap")).toHaveLength(2);
  });

  it("ne réveille pas une épave déjà là", () => {
    const { heard, pass } = setup("wreck");
    pass(5);
    expect(heard).toEqual([]);
  });

  it("tangue sous les balles, plus fort au capot, et saute en explosant", () => {
    const swing = (at: { x: number; y: number; z: number }) => {
      const { show } = setup();
      show.hit(at);
      let most = 0;
      for (let i = 0; i < 60; i++) {
        show.update(1 / 60);
        most = Math.max(most, Math.abs(show.sways[0]!.roll));
      }
      return most;
    };
    const door = swing({ x: -0.5, y: 1, z: 0.9 });
    expect(door).toBeGreaterThan(0.01);
    expect(swing({ x: 1.2, y: 0.7, z: 0.9 })).toBeGreaterThan(door * 1.3);
    expect(swing({ x: -0.5, y: 1, z: 1.5 })).toBe(0);
    const { become, pass, show } = setup();
    become("wreck");
    pass(0.2);
    expect(show.sways[0]!.lift).toBeGreaterThan(0.3);
  });

  it("tremble quand ça explose à côté, pas au loin", () => {
    const { show } = setup();
    show.shock({ x: 0, y: 0, z: 30 });
    expect(show.sways[0]!.still).toBe(true);
    show.shock({ x: 0, y: 0, z: 4 });
    expect(show.sways[0]!.still).toBe(false);
  });

  it("sonne sous les balles, sans couvrir une rafale, et pas à côté", () => {
    const { heard, pass, show } = setup();
    show.hit({ x: 0, y: 1, z: 0.9 });
    show.hit({ x: 0, y: 1, z: 0.9 });
    expect(heard).toEqual(["dent"]);
    pass(0.2);
    show.hit({ x: 0, y: 1, z: 1.4 });
    expect(heard).toEqual(["dent"]);
    show.hit({ x: 1, y: 0.8, z: -0.9 });
    expect(heard).toEqual(["dent", "dent"]);
  });
});
