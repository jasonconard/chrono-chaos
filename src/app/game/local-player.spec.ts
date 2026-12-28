import { type Actions, emptyActions } from "../input/actions";
import { give } from "../sim/arsenal";
import { ROOM } from "../sim/room";
import { createWorld, hurt, stepWorld } from "../sim/world";
import { ARMS } from "../sim/armory";
import { BOW, REVOLVER, WeaponDef, createWeapon } from "../sim/weapon";
import { roomOf } from "../sim/works.testing";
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

  it("dans un casque, la vue suit la tête et le corps sans glisser", () => {
    const world = createWorld(ROOM);
    const player = new LocalPlayer(world, () => undefined);
    const { x, z } = world.me.body;
    player.face(2, 9);
    player.shift((body) => {
      body.x += 0.2;
    });
    expect(player.heading()).toBe(2);
    expect(player.view(0)).toMatchObject({ x: x + 0.2, z, yaw: 2, pitch: 1.5 });
    expect(player.view(1).x).toBeCloseTo(x + 0.2);
  });

  it("commence en regardant où l'on regardait déjà", () => {
    const world = createWorld(ROOM);
    Object.assign(world.me.body, { yaw: 1, pitch: -0.4 });
    const player = new LocalPlayer(world, () => undefined);
    expect(player.view(0)).toMatchObject({ yaw: 1, pitch: -0.4 });
  });

  it("n'accumule pas le regard au-delà de la verticale", () => {
    const { player, act } = setup();
    act({ pitch: 9 });
    act({ pitch: -0.5 });
    expect(player.view(0).pitch).toBeCloseTo(1, 6);
  });

  it("regarde vers la sortie d'un téléporteur, et la vue ne glisse pas jusque-là", () => {
    const ends = [
      { x: 0, y: 0, z: 0, yaw: 0 },
      { x: 8, y: 0, z: -8, yaw: 2 },
    ] as const;
    const world = createWorld(
      roomOf({ portals: [{ style: "town", ends, by: [] }] }),
    );
    Object.assign(world.me.body, { x: 0, y: 0, z: 0, yaw: 0.4 });
    const player = new LocalPlayer(world, () => undefined);
    player.look(emptyActions());
    player.tick(STEP);
    expect(player.view(0)).toMatchObject({ x: 8, z: -8, yaw: 2 });
    player.look({ ...emptyActions(), yaw: 0.5 });
    player.tick(STEP);
    expect(world.me.body.yaw).toBeCloseTo(2.5);
  });

  it("à l'ordinateur, il voit par la caméra ; il se relève où il était", () => {
    const at = { style: "tower", y: 0 } as const;
    const world = createWorld(
      roomOf({
        screens: [{ ...at, x: 0, z: 0, yaw: 1, cams: [] }],
        cameras: [{ ...at, x: 6, y: 2.7, z: -6, yaw: 3 }],
      }),
    );
    Object.assign(world.me.body, { x: 0, y: 0, z: 0, yaw: 0.4 });
    const player = new LocalPlayer(world, () => undefined);
    const act = (more: Partial<Actions>) => {
      player.look({ ...emptyActions(), ...more });
      player.tick(STEP);
    };
    act({ use: true });
    // (tout de suite, sans traverser la salle)
    expect(player.view(0)).toMatchObject({ y: 2.7, yaw: 3 });
    expect(player.view(0).x).toBeCloseTo(6, 0);
    act({ yaw: 0.5 });
    expect(player.view(0).yaw).toBeCloseTo(3.5);
    // (elle a ses butées)
    act({ yaw: 2 });
    expect(player.view(0).yaw).toBeCloseTo(3 + 1.25);
    act({ use: true });
    expect(player.view(0)).toMatchObject({ x: 0, z: 0, yaw: 1 });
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

  it("garde un appui sur la porte entre deux pas, une seule fois", () => {
    const spot = { x: 0, y: 0, z: 6.4, along: "x", wide: 1, high: 2 } as const;
    const world = createWorld({
      ...ROOM,
      doors: [{ ...spot, hinge: 1, into: -1 }],
    });
    const player = new LocalPlayer(world, () => undefined);
    player.look({ ...emptyActions(), use: true });
    player.look(emptyActions());
    player.tick(STEP);
    player.tick(STEP);
    expect(world.doors[0]!.open).toBe(false);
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

  describe("secousses du viseur", () => {
    const still = emptyActions();
    const shaken = (def: WeaponDef) => {
      const world = createWorld(ROOM, { bots: ["rosa"] });
      const foe = world.fighters[1]!;
      foe.brain = null;
      Object.assign(foe.body, { x: 9, z: -9 });
      world.me.weapon = createWeapon(def);
      const player = new LocalPlayer(
        world,
        () => undefined,
        (input, step, emit) => {
          stepWorld(world, input, step, emit);
          if (blow) {
            blow = false;
            world.me.safe = 0;
            hurt(world, world.me, foe, "torso", "R", 10, emit);
          }
        },
      );
      let blow = false;
      const go = (seconds: number, over = {}) => {
        for (let i = 0; i < Math.round(seconds / STEP); i++) {
          player.look({ ...still, ...over }, 1, STEP);
          player.tick(STEP);
        }
        return player.view(1);
      };
      return { world, go, hit: () => (blow = true) };
    };

    it("le revolver fait monter le viseur, qui redescend seul", () => {
      const { go } = shaken(REVOLVER);
      const base = go(STEP).pitch;
      go(STEP, { fire: true });
      const top = go(0.08).pitch;
      expect(top - base).toBeGreaterThan(0.025);
      // (en marche : la respiration ne s'y ajoute pas)
      expect(go(2, { moveY: 1 }).pitch).toBeCloseTo(base, 3);
    });

    it("retenir l'arme de la main ne fait pas plonger le viseur ensuite", () => {
      const { go } = shaken(REVOLVER);
      go(STEP, { fire: true });
      const top = go(0.08).pitch;
      go(STEP, { pitch: -top });
      expect(go(2, { moveY: 1 }).pitch).toBeCloseTo(0, 2);
    });

    it("une arme légère ne bouge pas le viseur", () => {
      const { go } = shaken(ARMS.sten);
      go(0.5, { fire: true });
      expect(go(0.05).pitch).toBe(0);
    });

    it("touché en tendant l'arc, le viseur bouge un peu puis revient", () => {
      const { world, go, hit } = shaken(BOW);
      go(0.5, { fire: true });
      hit();
      go(STEP, { fire: true });
      const { yaw, pitch } = { ...go(0.08, { fire: true }) };
      const off = Math.hypot(yaw - world.room.spawns[0]!.yaw, pitch);
      expect(off).toBeGreaterThan(0.01);
      expect(off).toBeLessThan(0.05);
      expect(world.me.weapon.drawn).toBeGreaterThan(0.5);
      expect(go(2, { fire: true }).pitch).toBeCloseTo(0, 3);
    });

    it("touché sans rien tendre, le viseur ne bouge pas", () => {
      const { go, hit } = shaken(BOW);
      hit();
      go(STEP);
      expect(go(0.08).pitch).toBe(0);
    });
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

  it("fait respirer le viseur au repos, pas quand on marche", () => {
    const sway = (over = {}) => {
      const { player, act } = setup();
      let most = 0;
      for (let i = 0; i < 300; i++) {
        player.look({ ...emptyActions(), ...over }, 1, STEP);
        most = Math.max(most, Math.abs(player.view(0).pitch));
      }
      act();
      return most;
    };
    expect(sway()).toBeGreaterThan(0.005);
    expect(sway({ moveY: 1 })).toBe(0);
    expect(sway({ fire: true })).toBe(0);
  });
});
