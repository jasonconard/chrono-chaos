import { ARENAS } from "../sim/arenas";
import { KARAOKE_STEALTH } from "../sim/karaoke-stealth";
import { createWorld } from "../sim/world";
import { RADAR } from "./radar";
import { useHint } from "./use-hint";
import { WatchReader } from "./watch-signs";

const play = () => {
  const world = createWorld(ARENAS.karaoke, {
    ...{ drill: KARAOKE_STEALTH, set: ["nine"], bots: Array(7).fill("bruno") },
    rules: { time: Infinity, goal: 99, kits: false },
  });
  const guards = world.watch!.guards;
  const { lenses } = world.stealth!;
  const reader = new WatchReader(guards, lenses);
  return { world, lenses, guards, first: guards[0]!, reader };
};

describe("ce que le radar montre des gardes", () => {
  it("les place devant soi et à droite, quel que soit son regard", () => {
    const { world, first, reader } = play();
    const { body } = world.me;
    Object.assign(body, { x: 0, y: 0, z: 0, yaw: 0 });
    // (à yaw nul, on regarde vers les z négatifs)
    Object.assign(first.fighter.body, { x: 0, y: 0, z: -RADAR.range / 2 });
    const [sign] = reader.step(world, 1).guards;
    expect(sign!.x).toBeCloseTo(0);
    expect(sign!.y).toBeCloseTo(0.5);
    expect(sign!.level).toBe(0);
    body.yaw = Math.PI / 2;
    reader.step(world, 1);
    expect([sign!.x, sign!.y].map((v) => Math.round(v * 10))).toEqual([5, 0]);
    expect(sign!.angle).toBeCloseTo(Math.PI / 2);
    first.fighter.body.y = 3.4;
    reader.step(world, 1);
    expect(sign!.level).toBe(1);
  });

  it("dit leur humeur, leur sommeil et qui me voit", () => {
    const { world, first, reader } = play();
    Object.assign(first, { mood: "search", gauge: 0.4, rate: 1 });
    const [sign] = reader.step(world, 1).guards;
    expect(sign).toMatchObject({ mood: "search", gauge: 0.4, sees: true });
    first.fighter.alive = false;
    reader.step(world, 1);
    expect(sign).toMatchObject({ asleep: true, sees: false });
  });

  it("montre une caméra, de la couleur de son voyant, et ce qu'elle voit", () => {
    const { world, guards, lenses, reader } = play();
    const [lens] = lenses;
    const { x, z } = lens!.spot;
    Object.assign(world.me.body, { x: x - 1, y: 0, z: z + 4 });
    const read = () => reader.step(world, 1).guards[guards.length]!;
    expect(read()).toMatchObject({ camera: true, mood: "calm", level: 0 });
    expect(Math.hypot(...read().edge.slice(0, 2))).toBeGreaterThan(0.1);
    Object.assign(lens!, { gauge: 0.5, sees: true });
    expect(read()).toMatchObject({ mood: "search", gauge: 0.5, sees: true });
    lens!.red = 1;
    expect(read().mood).toBe("alert");
    lens!.blind = 3;
    expect(read()).toMatchObject({ asleep: true, sees: false });
  });

  it("ramène la suite du trajet au bord du cadran", () => {
    const { world, reader } = play();
    const { goal, ghosts } = reader.step(world, 1);
    expect(Math.hypot(goal.x, goal.y)).toBeLessThanOrEqual(1.0001);
    expect(ghosts).toHaveLength(0);
  });

  it("le bouton d'action propose d'assommer, dans le dos seulement", () => {
    const { world, first } = play();
    const { x, y, z, yaw } = first.fighter.body;
    const back = (side: number) =>
      Object.assign(world.me.body, {
        ...{ y, yaw: side > 0 ? yaw : yaw + Math.PI },
        x: x + side * 0.9 * Math.sin(yaw),
        z: z + side * 0.9 * Math.cos(yaw),
      });
    back(1);
    expect(useHint(world)).toBe("Assommer");
    back(-1);
    expect(useHint(world)).not.toBe("Assommer");
  });
});
