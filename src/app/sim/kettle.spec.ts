import { KARAOKE } from "./karaoke";
import { KETTLE, frontOf, inSteam } from "./kettle";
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
const { lane, eye } = KARAOKE.kettle!;
/** Au bout de la bande, encore dessous : la vapeur y arrive en dernier */
const [START, END] = [lane.min[0], lane.max[0]];

/** Le tireur sur le trottoir d'en face, la victime au milieu de la chaussée */
function setup(mirror = false) {
  const world = createWorld(KARAOKE, { bots: ["rosa", "noel"], mirror });
  const [me, prey, other] = world.fighters;
  for (const fighter of world.fighters) {
    fighter.brain = null;
    fighter.safe = 0;
  }
  Object.assign(me!.body, { x: eye.x, y: 0, z: 4.6 });
  Object.assign(prey!.body, { x: eye.x + 2, y: lane.min[1], z: 0 });
  Object.assign(other!.body, { x: eye.x - 2, y: 0, z: 4.4 });
  const log: WorldEvent[] = [];
  const run = (seconds: number, input = still) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, { ...input, fire: input.fire && i === 0 }, DT, (e) =>
        log.push(e),
      );
    }
  };
  const shoot = (seconds: number, off = 0) => {
    const { x, y, z } = me!.body;
    const pitch = Math.atan2(eye.y - y - 1.62, z - eye.z) + off;
    run(seconds, {
      ...{ ...still, yaw: Math.atan2(x - eye.x, z - eye.z) },
      ...{ pitch, fire: true },
    });
  };
  const seen = (type: WorldEvent["type"]) => log.filter((e) => e.type === type);
  return { world, me: me!, prey: prey!, other: other!, log, run, shoot, seen };
}

describe("la pieuvre-bouilloire", () => {
  it("gronde une seconde quand on tire dessus, puis ébouillante l'avenue", () => {
    const { world, me, prey, other, shoot, run, seen } = setup();
    const full = prey.health;
    shoot(KETTLE.growl - 0.1);
    expect(seen("growl")).toHaveLength(1);
    expect(world.kettle?.mode).toBe("growl");
    expect(prey.health).toBe(full);
    run(KETTLE.blow + 0.3);
    expect(prey.health).toBeLessThan(full * 0.5);
    // (il fait très mal, mais il ne tue pas quelqu'un en pleine santé)
    expect(prey.alive).toBe(true);
    expect(seen("hurt")).toHaveLength(1);
    // (sur le trottoir, on ne craint rien)
    expect(me.health).toBe(full);
    expect(other.health).toBe(full);
    expect(world.kettle?.mode).toBe("rest");
  });

  it("donne le point au tireur", () => {
    const { me, prey, shoot, seen } = setup();
    prey.health = 20;
    shoot(KETTLE.growl + KETTLE.blow);
    expect(prey.alive).toBe(false);
    expect(prey.killer).toBe(me);
    expect(me.kills).toBe(1);
    const hurt = seen("hurt")[0];
    expect(hurt?.type === "hurt" && hurt.burn).toBe(true);
  });

  it("se repose vingt secondes, puis se laisse réveiller à nouveau", () => {
    const { world, prey, shoot, run, seen } = setup();
    prey.body.z = 4;
    shoot(KETTLE.growl + KETTLE.blow + 0.1);
    shoot(1);
    expect(seen("growl")).toHaveLength(1);
    run(KETTLE.rest);
    expect(world.kettle?.mode).toBe("ready");
    shoot(0.2);
    expect(seen("growl")).toHaveLength(2);
  });

  it("ne bronche pas quand le tir passe à côté", () => {
    const { shoot, seen } = setup();
    shoot(1, 0.35);
    expect(seen("growl")).toHaveLength(0);
  });

  it("balaie d'un bout à l'autre, sans monter sur les balcons", () => {
    const { world, prey, shoot, run } = setup();
    shoot(KETTLE.growl + 0.05);
    const first = frontOf(world.kettle!)!;
    run(KETTLE.blow / 2);
    const later = frontOf(world.kettle!)!;
    expect(first).toBeLessThan(START + 2);
    expect(later).toBeGreaterThan(first + (END - START) * 0.4);
    expect(inSteam(world.kettle!, { ...prey.body, y: 3.4 }, 0)).toBe(false);
  });

  it("se calme quand une partie recommence", () => {
    const { world, shoot } = setup();
    shoot(0.2);
    restart(world);
    expect(world.kettle?.mode).toBe("ready");
  });

  it("en ligne, l'hôte seul la réveille et compte les brûlures", () => {
    const guest = setup(true);
    guest.shoot(KETTLE.growl + KETTLE.blow);
    expect(guest.seen("growl")).toHaveLength(0);

    const host = setup();
    host.shoot(0.1);
    const wire = packEvent(host.world, host.seen("growl")[0]!);
    expect(wire).not.toBeNull();
    const event = applyEvent(guest.world, wire!, () => undefined);
    expect(event).toMatchObject({ type: "growl" });
    expect(guest.world.kettle?.mode).toBe("growl");
    guest.run(KETTLE.growl + KETTLE.blow + 0.1);
    expect(guest.seen("hurt")).toHaveLength(0);
    expect(guest.world.kettle?.mode).toBe("rest");
  });
});

describe("les bots et la vapeur", () => {
  const bot = (level: "normal" | "hard") => {
    const world = createWorld(KARAOKE, { bots: ["rosa"] });
    world.level = level;
    const [me, foe] = world.fighters;
    me!.safe = foe!.safe = 0;
    return { world, me: me!, foe: foe! };
  };

  it("quittent la chaussée pendant qu'elle gronde", () => {
    const { world, me, foe } = bot("hard");
    Object.assign(me.body, { x: -26, y: 0, z: 9 });
    Object.assign(foe.body, { x: END - 3, y: lane.min[1], z: 0.6 });
    const full = foe.health;
    world.kettle!.mode = "growl";
    world.kettle!.by = me;
    for (let t = 0; t < KETTLE.growl + KETTLE.blow; t += DT) {
      stepWorld(world, still, DT, () => undefined);
    }
    expect(foe.health).toBe(full);
  });

  it("la réveillent quand ils sont forts, et que l'autre est dessous", () => {
    const { world, me, foe } = bot("hard");
    const start = { x: eye.x, y: lane.min[1], z: 0 };
    let woken = false;
    for (let t = 0; t < 12 && !woken; t += DT) {
      // (l'un sur le trottoir d'en face, l'autre qui traîne sur la chaussée)
      Object.assign(me.body, start);
      Object.assign(foe.body, { x: eye.x + 1.5, y: 0, z: 4.6 });
      me.health = foe.health = 100;
      foe.brain!.prank = true;
      stepWorld(world, still, DT, (e) => {
        woken ||= e.type === "growl" && e.by === foe;
      });
    }
    expect(woken).toBe(true);
  });
});
