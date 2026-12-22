import { emptyActions } from "../input/actions";
import { ROOM } from "../sim/room";
import { createWorld } from "../sim/world";
import { LocalPlayer } from "./local-player";

const STEP = 1 / 60;
const setup = () => {
  const player = new LocalPlayer(createWorld(ROOM), () => undefined);
  const act = (over = {}) => player.look({ ...emptyActions(), ...over });
  return { player, act };
};

describe("LocalPlayer", () => {
  it("tourne la vue tout de suite, sans attendre un pas de simulation", () => {
    const { player, act } = setup();
    act({ yaw: 0.5, pitch: 0.2 });
    expect(player.view(0)).toMatchObject({ yaw: 0.5, pitch: 0.2 });
  });

  it("n'accumule pas le regard au-delà de la verticale", () => {
    const { player, act } = setup();
    act({ pitch: 9 });
    act({ pitch: -0.5 });
    expect(player.view(0).pitch).toBeCloseTo(1, 6);
  });

  it("garde un saut demandé entre deux pas", () => {
    const { player, act } = setup();
    act({ jump: true });
    act();
    player.tick(STEP);
    player.tick(STEP);
    expect(player.view(1).y).toBeGreaterThan(1.7);
  });

  it("garde un tir plus court qu'un pas de simulation", () => {
    const events: string[] = [];
    const player = new LocalPlayer(createWorld(ROOM), (e) =>
      events.push(e.type),
    );
    player.look({ ...emptyActions(), fire: true });
    player.look(emptyActions());
    player.tick(STEP);
    expect(events).toEqual(["shot"]);
  });

  it("ralentit le regard, sauf à la souris", () => {
    const { player } = setup();
    player.look({ ...emptyActions(), yaw: 0.4 }, 0.5);
    expect(player.view(0).yaw).toBeCloseTo(0.2, 6);
  });

  it("interpole la position entre deux pas", () => {
    const { player, act } = setup();
    act({ moveY: 1 });
    for (let i = 0; i < 20; i++) {
      player.tick(STEP);
    }
    const [a, m, b] = [0, 0.5, 1].map((t) => player.view(t).z);
    expect(m).toBeCloseTo((a! + b!) / 2, 6);
    expect(b).toBeLessThan(a!);
  });
});
