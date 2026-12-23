import { emptyActions } from "../input/actions";
import { give } from "../sim/arsenal";
import { ROOM } from "../sim/room";
import { createWorld } from "../sim/world";
import { BOW, createWeapon } from "../sim/weapon";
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

  it("garde l'arc tendu quand deux pas tombent dans la même image", () => {
    const events: string[] = [];
    const world = createWorld(ROOM);
    world.me.weapon = createWeapon(BOW);
    const player = new LocalPlayer(world, (e) => events.push(e.type));
    for (let i = 0; i < 10; i++) {
      player.look({ ...emptyActions(), fire: true });
      player.tick(STEP);
      player.tick(STEP);
    }
    expect(events).toEqual([]);
    expect(world.me.weapon.drawn).toBeCloseTo(20 * STEP, 6);
    player.look(emptyActions());
    player.tick(STEP);
    expect(events).toContain("loose");
  });

  it("garde un changement d'arme demandé entre deux pas, une seule fois", () => {
    const world = createWorld(ROOM);
    give(world.me, BOW);
    const player = new LocalPlayer(world, () => undefined);
    player.look({ ...emptyActions(), switchWeapon: true });
    player.look(emptyActions());
    player.tick(STEP);
    player.tick(STEP);
    expect(world.me.weapon.def.id).toBe("revolver");
  });

  it("détend l'arc sans tirer quand le jeu se met en pause", () => {
    const events: string[] = [];
    const world = createWorld(ROOM);
    world.me.weapon = createWeapon(BOW);
    const player = new LocalPlayer(world, (e) => events.push(e.type));
    player.look({ ...emptyActions(), fire: true });
    player.tick(STEP);
    player.lower();
    player.look(emptyActions());
    player.tick(STEP);
    expect(world.me.weapon.drawn).toBe(0);
    expect(events).toEqual([]);
  });

  it("regarde vers le centre en réapparaissant, sans glisser jusque-là", () => {
    const world = createWorld(ROOM, { bots: ["rosa"] });
    const player = new LocalPlayer(world, () => undefined);
    world.me.alive = false;
    world.me.since = 3.19;
    player.look({ ...emptyActions(), yaw: 2 });
    player.tick(STEP);
    const view = { ...player.view(0) };
    expect(world.me.alive).toBe(true);
    expect(view.yaw).toBeCloseTo(world.me.body.yaw, 6);
    expect(view.x).toBeCloseTo(world.me.body.x, 6);
  });

  it("garde le bouton accroupi tenu, même avec deux pas par image", () => {
    const world = createWorld(ROOM);
    const player = new LocalPlayer(world, () => undefined);
    player.look({ ...emptyActions(), crouch: true });
    player.tick(STEP);
    player.tick(STEP);
    expect(world.me.body.stance.held).toBeCloseTo(STEP * 2, 6);
    // Un appui plus court qu'un pas compte quand même
    player.look(emptyActions());
    player.tick(STEP);
    player.look({ ...emptyActions(), crouch: true });
    player.look(emptyActions());
    player.tick(STEP);
    expect(world.me.body.stance.held).toBeCloseTo(STEP, 6);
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
