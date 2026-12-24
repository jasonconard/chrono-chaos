import { HAUNT } from "./haunt";
import { MANOR } from "./manor";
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
const haunted = (MANOR.panes ?? []).flatMap((pane, at) =>
  pane.haunt ? [{ ...pane, at }] : [],
);

function setup(mirror = false) {
  const world = createWorld(MANOR, { bots: ["rosa"], mirror });
  const [me, bot] = world.fighters;
  bot!.brain = null;
  me!.safe = bot!.safe = 0;
  const log: WorldEvent[] = [];
  const run = (seconds: number) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, still, DT, (e) => log.push(e));
    }
  };
  const lunges = () => log.flatMap((e) => (e.type === "lunge" ? [e.at] : []));
  const pass = (who: typeof me, at: number) =>
    Object.assign(who!.body, { x: haunted[at]!.x, y: 0, z: -20.2 });
  return { world, me: me!, bot: bot!, log, run, lunges, pass };
}

describe("les fenêtres du couloir nord", () => {
  it("sont quatre, et éclatent chacune une fois au passage d'un joueur", () => {
    const { world, me, run, lunges, pass, log } = setup();
    expect(haunted).toHaveLength(4);
    for (const round of [1, 2]) {
      for (const [i, { at }] of haunted.entries()) {
        pass(me, i);
        run(HAUNT.rest + 0.5);
        expect([round, world.panes[at]!.broken]).toEqual([round, true]);
      }
    }
    expect(lunges()).toEqual(haunted.map(({ at }) => at));
    expect(log.filter(({ type }) => type === "shatter")).toHaveLength(4);
    // (rien qu'une peur bleue)
    expect(me.health).toBe(100);
    expect(log.some(({ type }) => type === "hurt")).toBe(false);
  });

  it("laissent souffler entre deux frayeurs", () => {
    const { me, run, lunges, pass } = setup();
    pass(me, 0);
    run(0.2);
    pass(me, 1);
    run(HAUNT.rest / 2);
    expect(lunges()).toHaveLength(1);
    run(HAUNT.rest);
    expect(lunges()).toHaveLength(2);
  });

  it("ignorent les bots, et une vitre déjà cassée", () => {
    const { world, me, bot, run, lunges, pass } = setup();
    pass(bot, 0);
    run(1);
    expect(lunges()).toEqual([]);
    world.panes[haunted[1]!.at]!.broken = true;
    pass(me, 1);
    run(1);
    expect(lunges()).toEqual([]);
  });

  it("recommencent à la partie suivante, et se racontent en ligne", () => {
    const { world, me, run, lunges, pass, log } = setup();
    pass(me, 0);
    run(0.2);
    restart(world);
    pass(me, 0);
    run(0.2);
    expect(lunges()).toHaveLength(2);
    const guest = setup(true);
    guest.pass(guest.me, 0);
    guest.run(0.5);
    expect(guest.lunges()).toEqual([]);
    const wire = packEvent(
      world,
      log.find((e) => e.type === "lunge")!,
    )!;
    expect(applyEvent(guest.world, wire)).toEqual({
      type: "lunge",
      at: haunted[0]!.at,
    });
  });
});
