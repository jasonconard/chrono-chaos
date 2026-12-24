import { FIGHT } from "./fighter";
import { MANOR } from "./manor";
import { TRAP } from "./trap";
import { WEAPONS } from "./armory";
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
const spot = MANOR.trap!;
const gun = MANOR.pickups[spot.pickup]!;

/** Le joueur devant le fusil ; les autres loin de là, figés */
function setup(mirror = false) {
  const world = createWorld(MANOR, { bots: ["rosa", "noel"], mirror });
  const [me, prey, other] = world.fighters;
  for (const fighter of world.fighters) {
    fighter.brain = null;
    fighter.safe = 0;
  }
  Object.assign(prey!.body, { x: -20, y: 0, z: 0 });
  Object.assign(other!.body, { x: 0, y: 0, z: -9 });
  Object.assign(me!.body, { x: gun.x, y: 0, z: gun.z });
  const log: WorldEvent[] = [];
  const run = (seconds: number, input: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, { ...still, ...input }, DT, (e) => log.push(e));
    }
  };
  /** Vise la poulie d'où l'on est, et tire une fois */
  const shoot = () => {
    const { x, y, z } = me!.body;
    const [dx, dz] = [spot.pulley.x - x, spot.pulley.z - z];
    const up = spot.pulley.y - y - 1.6;
    const aim = {
      yaw: Math.atan2(-dx, -dz),
      pitch: Math.atan2(up, Math.hypot(dx, dz)),
    };
    run(DT, { ...aim, fire: true });
    run(0.2, aim);
  };
  const seen = (type: WorldEvent["type"]) =>
    log.filter((event) => event.type === type);
  const trap = world.trap!;
  return { world, me: me!, prey: prey!, other: other!, run, shoot, seen, trap };
}

describe("le fusil piégé", () => {
  it("ferme les grilles et fait descendre le plafond quand on le décroche", () => {
    const { trap, run, seen, me } = setup();
    expect(trap.mode).toBe("set");
    expect(trap.gates.every(({ open }) => open)).toBe(true);
    run(DT);
    expect(seen("spring")).toHaveLength(1);
    expect(trap.gates.every(({ open }) => !open)).toBe(true);
    const high = trap.y;
    run(TRAP.time / 2);
    expect(trap.y).toBeLessThan(high - 0.5);
    expect(me.alive).toBe(true);
  });

  it("retient dedans, puis écrase au bout de huit secondes, sans point pour personne", () => {
    const { run, seen, me, other, trap } = setup();
    run(DT);
    Object.assign(me.body, { x: 0, z: -14.5 });
    run(2, { moveY: 1, yaw: Math.PI });
    expect(me.body.z).toBeLessThan(-13.4);
    expect(me.alive).toBe(true);
    run(TRAP.time - 2 - 0.1);
    expect(me.alive).toBe(true);
    run(0.6);
    expect(seen("slam")).toHaveLength(1);
    expect(me.alive).toBe(false);
    expect(me.kills).toBe(0);
    expect(other.alive).toBe(true);
    // Il remonte, les grilles se lèvent
    run(TRAP.down + TRAP.rise + 0.5);
    expect(trap.mode).toBe("set");
    expect(trap.gates.every(({ open }) => open)).toBe(true);
  });

  it("donne le point à celui qui l'a déclenché quand un autre y reste", () => {
    const { run, me, prey } = setup();
    Object.assign(prey.body, { x: -4, y: 0, z: -14.5 });
    run(DT);
    Object.assign(me.body, { x: -12, y: 0, z: -16 });
    run(TRAP.time + 0.6);
    expect(prey.alive).toBe(false);
    expect(prey.killer).toBe(me);
    expect(me.kills).toBe(1);
    expect(me.health).toBe(FIGHT.health);
  });

  it("se bloque quand on tire sur la poulie, de dedans ou depuis le hall", () => {
    for (const [x, z] of [
      [gun.x, gun.z],
      [-1, -9],
    ] as const) {
      const { run, shoot, seen, me, trap } = setup();
      run(DT);
      Object.assign(me.body, { x, z });
      run(3);
      shoot();
      expect([x, seen("free").length]).toEqual([x, 1]);
      expect(trap.gates.every(({ open }) => open)).toBe(true);
      run(TRAP.time);
      expect(seen("slam")).toHaveLength(0);
      expect(me.alive).toBe(true);
    }
  });

  it("n'écoute pas la poulie quand rien ne descend", () => {
    const { run, shoot, seen, me } = setup();
    Object.assign(me.body, { x: 0, z: -15 });
    run(DT);
    shoot();
    expect(seen("spring")).toHaveLength(0);
    expect(seen("free")).toHaveLength(0);
  });

  it("laisse sortir par la cheminée qui pivote", () => {
    const { run, me } = setup();
    run(DT);
    Object.assign(me.body, { x: -6, y: 0, z: -15.9 });
    const west = { yaw: Math.PI / 2 };
    run(DT, { ...west, use: true });
    run(1.2, { ...west, moveY: 1 });
    expect(me.body.x).toBeLessThan(-7.6);
    run(TRAP.time);
    expect(me.alive).toBe(true);
  });

  it("se réarme avec le fusil, et repart de zéro à la partie suivante", () => {
    const { world, run, seen, me, trap } = setup();
    run(DT);
    Object.assign(me.body, { x: -12, y: 0, z: -16 });
    run(24);
    expect(world.pickups[spot.pickup]!.wait).toBe(0);
    me.bag.length = 0;
    me.weapon.spare = 0;
    Object.assign(me.body, { x: gun.x, y: 0, z: gun.z });
    run(DT);
    expect(seen("spring")).toHaveLength(2);
    restart(world);
    expect(trap.mode).toBe("set");
    expect(trap.gates.every(({ open }) => open)).toBe(true);
  });

  it("n'attrape pas les bots : ils laissent le fusil, et fuient par la cheminée", () => {
    const { bots } = { bots: ["rosa", "noel"] as const };
    const world = createWorld(MANOR, { bots, seed: 4 });
    const [me, bot, other] = world.fighters;
    other!.brain = null;
    me!.safe = Infinity;
    const log: WorldEvent[] = [];
    const run = (seconds: number) => {
      for (let i = 0; i < seconds / DT; i++) {
        stepWorld(world, still, DT, (e) => log.push(e));
      }
    };
    Object.assign(bot!.body, { x: gun.x, y: 0, z: gun.z });
    run(1);
    expect(log.some(({ type }) => type === "spring")).toBe(false);
    // Le joueur décroche le fusil : tous deux sont pris
    Object.assign(me!.body, { x: gun.x, y: 0, z: gun.z });
    Object.assign(bot!.body, { x: 3, y: 0, z: -17 });
    run(TRAP.time - 0.5);
    expect(log.some(({ type }) => type === "spring")).toBe(true);
    const { x, z } = bot!.body;
    const inside = x > -7 && x < 7 && z > -18.4 && z < -13.4;
    expect([x, z, inside]).toEqual([x, z, false]);
  });

  it("se raconte en ligne : un invité voit le piège se fermer et se bloquer", () => {
    const host = setup();
    const guest = setup(true);
    guest.run(DT);
    expect(guest.trap.mode).toBe("set");
    const tell = (event: WorldEvent) => {
      const wire = packEvent(host.world, event);
      expect(wire).not.toBeNull();
      return applyEvent(guest.world, wire!);
    };
    expect(WEAPONS).toContain(gun.gives);
    host.run(DT);
    expect(tell(host.seen("spring")[0]!)?.type).toBe("spring");
    expect(guest.trap.mode).toBe("fall");
    host.run(2);
    host.shoot();
    expect(tell(host.seen("free")[0]!)?.type).toBe("free");
    expect(guest.trap.mode).toBe("rise");
    // (seul l'hôte écrase)
    const late = setup(true);
    applyEvent(late.world, ["spring", late.me.id]);
    late.run(TRAP.time + 0.6);
    expect(late.seen("slam")).toHaveLength(1);
    expect(late.me.alive).toBe(true);
  });
});
