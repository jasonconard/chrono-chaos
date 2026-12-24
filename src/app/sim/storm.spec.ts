import { BOT } from "./bot";
import { PLANET } from "./planet";
import { ROOM, facing } from "./room";
import { STORM, sightIn, stormAt } from "./storm";
import { PlayerInput, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

describe("la tempête de sable", () => {
  it("prévient trois secondes avant, dure douze secondes et revient", () => {
    const { first, period, warn, last } = STORM;
    expect([period, warn, last]).toEqual([75, 3, 12]);
    for (const start of [first, first + period, first + 2 * period]) {
      expect(stormAt(start - warn - 0.1)).toEqual({ near: false, force: 0 });
      expect(stormAt(start - 0.1)).toEqual({ near: true, force: 0 });
      expect(stormAt(start + last / 2)).toEqual({ near: false, force: 1 });
      expect(stormAt(start + last + 0.1)).toEqual({ near: false, force: 0 });
    }
  });

  it("se lève et retombe en douceur", () => {
    const { first, last, rise } = STORM;
    expect(stormAt(first + rise / 2).force).toBeCloseTo(0.5);
    expect(stormAt(first + last - rise / 2).force).toBeCloseTo(0.5);
  });

  it("revient sans cesse quand l'épreuve le veut", () => {
    const { first, period } = STORM.eager;
    const twists = { stormy: true } as const;
    const world = createWorld(PLANET, { bots: ["xzirr"], twists });
    for (const start of [first, first + period, first + 2 * period]) {
      world.match!.played = start + 5;
      expect(sightIn(world)).toBeCloseTo(STORM.sight);
      world.match!.played = start + STORM.last + 1;
      expect(sightIn(world)).toBe(Infinity);
    }
  });

  it("ne dépend que du temps de la partie, et de la carte", () => {
    const at = STORM.first + 5;
    const planet = createWorld(PLANET, { bots: ["xzirr"], seed: 1 });
    const guest = createWorld(PLANET, {
      ...{ bots: ["xzirr"], seed: 9, mirror: true },
    });
    const hall = createWorld(ROOM, { bots: ["xzirr"], seed: 1 });
    for (const world of [planet, guest, hall]) {
      world.match!.played = at;
    }
    expect(sightIn(planet)).toBeCloseTo(12);
    expect(sightIn(guest)).toBe(sightIn(planet));
    expect(sightIn(hall)).toBe(Infinity);
    planet.match!.played = 0;
    expect(sightIn(planet)).toBe(Infinity);
    expect(sightIn(createWorld(PLANET))).toBe(Infinity);
  });

  it("cache aux bots ce qui est à plus de douze mètres", () => {
    const open = {
      ...PLANET,
      spawns: [facing(-14, 0, 1.5), { ...facing(4, 0, 1.5), yaw: Math.PI / 2 }],
    };
    const noticed = (played: number, x: number) => {
      const world = createWorld(open, { bots: ["xzirr"], seed: 3 });
      const [me, bot] = world.fighters;
      world.match!.played = played;
      me!.safe = 0;
      me!.body.x = x;
      for (let i = 0; i < 20; i++) {
        stepWorld(world, still, DT, () => undefined);
      }
      return bot!.brain!.enemy === me;
    };
    expect(18).toBeLessThan(BOT.sight);
    expect(noticed(0, -14)).toBe(true);
    expect(noticed(STORM.first + 3, -14)).toBe(false);
    expect(noticed(STORM.first + 3, -5)).toBe(true);
  });
});
