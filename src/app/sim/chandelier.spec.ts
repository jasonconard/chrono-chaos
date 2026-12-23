import { CASTLE, CHANDELIER } from "./castle";
import { LUSTRE } from "./chandelier";
import { BOW, REVOLVER } from "./weapon";
import { give } from "./arsenal";
import { applyEvent, packEvent } from "./wire";
import {
  PlayerInput,
  WorldEvent,
  createWorld,
  restart,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const { x, z, hung } = CHANDELIER;

/** Le joueur sur la galerie, au nord ; la victime dessous, figée */
function setup(mirror = false) {
  const world = createWorld(CASTLE, { bots: ["rosa", "noel"], mirror });
  const [me, prey, other] = world.fighters;
  for (const fighter of world.fighters) {
    fighter.brain = null;
    fighter.safe = 0;
  }
  Object.assign(me!.body, { x: 0, y: 3.8, z: -15.6 });
  Object.assign(prey!.body, { x: x + 0.6, y: 0, z });
  Object.assign(other!.body, { x: x + 4, y: 0, z: z + 3 });
  const log: WorldEvent[] = [];
  /** Vise ce point et tire une fois */
  const shoot = (at: number, seconds: number) => {
    const eye = me!.body.y + 1.62;
    const yaw = Math.PI;
    const pitch = Math.atan2(at - eye, z - me!.body.z);
    for (let i = 0; i < seconds / DT; i++) {
      const input = { ...still, yaw, pitch, fire: i === 0 };
      stepWorld(world, input, DT, (event) => log.push(event));
    }
  };
  const seen = (type: WorldEvent["type"]) =>
    log.filter((event) => event.type === type);
  return { world, me: me!, prey: prey!, other: other!, log, shoot, seen };
}

describe("le lustre", () => {
  it("tombe quand on tire sur sa chaîne, et le point va au tireur", () => {
    const { me, prey, other, shoot, seen, world } = setup();
    shoot(hung + 1.6, 1.6);
    expect(seen("snap")).toHaveLength(1);
    expect(seen("crash")).toHaveLength(1);
    expect(prey.alive).toBe(false);
    expect(prey.killer).toBe(me);
    expect(me.kills).toBe(1);
    expect(other.alive).toBe(true);
    expect(world.chandelier?.y).toBe(CHANDELIER.floor);
    const hurt = seen("hurt")[0];
    expect(hurt?.type === "hurt" && hurt.crush).toBe(true);
  });

  it("ne bouge pas quand le tir passe à côté", () => {
    const { shoot, seen, prey } = setup();
    shoot(hung - 1.5, 2);
    expect(seen("snap")).toHaveLength(0);
    expect(prey.alive).toBe(true);
  });

  it("écrase aussi son tireur, sans lui donner de point", () => {
    const { me, prey, shoot } = setup();
    Object.assign(me.body, { x, y: 0, z: z - 1.2 });
    Object.assign(prey.body, { x: 6, z: -7 });
    shoot(hung + 1.6, 1.6);
    expect(me.alive).toBe(false);
    expect(me.kills).toBe(0);
  });

  it("épargne ceux de la galerie, et remonte après un moment", () => {
    const { me, world, shoot, seen } = setup();
    shoot(hung + 1.6, 1.4 + LUSTRE.down + LUSTRE.rise);
    expect(me.alive).toBe(true);
    expect(world.chandelier).toMatchObject({ mode: "hung", y: hung });
    shoot(hung + 1.6, 0.3);
    expect(seen("snap")).toHaveLength(2);
  });

  it("tombe aussi d'une flèche", () => {
    const { me, world, seen } = setup();
    give(me, BOW);
    me.weapon.drawn = 1;
    const eye = me.body.y + 1.62;
    const input = {
      ...still,
      yaw: Math.PI,
      pitch: Math.atan2(hung + 1.7 - eye, z - me.body.z),
    };
    const log: WorldEvent[] = [];
    for (let i = 0; i < 90; i++) {
      stepWorld(world, input, DT, (event) => log.push(event));
    }
    expect(seen("snap")).toHaveLength(0);
    expect(log.some(({ type }) => type === "snap")).toBe(true);
  });

  it("se raccroche à la partie suivante", () => {
    const { world, shoot } = setup();
    shoot(hung + 1.6, 1.6);
    restart(world);
    expect(world.chandelier).toMatchObject({ mode: "hung", y: hung });
  });

  it("chez un invité, attend l'hôte puis tombe pareil", () => {
    const host = setup();
    const guest = setup(true);
    guest.shoot(hung + 1.6, 0.3);
    expect(guest.world.chandelier?.mode).toBe("hung");
    host.shoot(hung + 1.6, 1.6);
    for (const event of host.log) {
      const wire = packEvent(host.world, event);
      if (wire && (event.type === "snap" || event.type === "hurt")) {
        applyEvent(
          guest.world,
          JSON.parse(JSON.stringify(wire)) as typeof wire,
        );
      }
    }
    expect(guest.world.chandelier?.mode).toBe("fall");
    expect(guest.prey.alive).toBe(false);
    expect(guest.me.weapon.def).toBe(REVOLVER);
    guest.shoot(0, 1.6);
    expect(guest.seen("crash")).toHaveLength(1);
  });

  it("donne une idée aux bots", () => {
    let falls = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const world = createWorld(CASTLE, { bots: ["rosa"], seed });
      const [me, bot] = world.fighters;
      Object.assign(bot!.body, { x: 0, y: 3.8, z: -15.6, yaw: Math.PI });
      for (let i = 0; i < 12 * 60; i++) {
        me!.health = 100;
        me!.safe = 0;
        Object.assign(me!.body, { x, y: 0, z: z + 0.4 });
        stepWorld(world, still, DT, ({ type }) => {
          falls += type === "snap" ? 1 : 0;
        });
      }
    }
    expect(falls).toBeGreaterThan(2);
    // (douze parties à la suite : long sur une machine occupée)
  }, 20_000);
});
