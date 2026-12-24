import type { CastId } from "./cast";
import { TOLL, paceAt, prize } from "./countdown";
import { FIGHT, Fighter } from "./fighter";
import { ROOM } from "./room";
import { byRank, isOut, settled, standing, wins } from "./score";
import { TOWN } from "./town";
import {
  PlayerInput,
  Rules,
  WorldEvent,
  createWorld,
  hurt,
  restart,
  stepWorld,
} from "./world";
import type { Zone } from "./zones";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const TROUPE: CastId[] = [
  ...(["cowboy", "rosa", "rascasse", "goro", "hana", "lenny", "nyx"] as const),
];

const setup = (rules: Partial<Rules> = {}, count = 3, room = ROOM) => {
  const world = createWorld(room, {
    bots: TROUPE.slice(0, count),
    rules: { mode: "countdown", clock: 60, bonus: 10, ...rules },
  });
  const events: WorldEvent[] = [];
  const emit = (event: WorldEvent) => events.push(event);
  const go = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / DT) && !world.match!.over; i++) {
      stepWorld(world, still, DT, emit);
    }
  };
  const freeze = () => world.fighters.forEach((f) => (f.brain = null));
  const kill = (who: Fighter, by: Fighter, zone: Zone = "torso") => {
    who.safe = 0;
    who.health = 1;
    hurt(world, who, by, zone, "R", 90, emit);
  };
  return { world, events, go, freeze, kill };
};

describe("compte à rebours", () => {
  it("donne à chacun un chrono, qui s'écoule de plus en plus vite", () => {
    const { world, freeze, go } = setup();
    freeze();
    expect(world.fighters.map(({ clock }) => clock)).toEqual([60, 60, 60, 60]);
    go(10);
    expect(world.me.clock).toBeCloseTo(50, 3);
    // (les deux premières minutes à vitesse normale)
    expect([0, 120, 240, 360].map(paceAt)).toEqual([1, 1, 2, 3]);
  });

  it("rend des secondes au vainqueur, plus pour une tête, et en prend au vaincu", () => {
    const { world, freeze, kill } = setup();
    freeze();
    const [me, a, b] = world.fighters as Fighter[];
    kill(a!, me!);
    expect([me!.clock, a!.clock]).toEqual([70, 60 - TOLL]);
    kill(b!, me!, "head");
    expect(me!.clock).toBe(70 + prize(world.rules, "head"));
    expect(prize(world.rules, "head")).toBe(15);
    // (le lustre tombe sur la tête : ce n'est pas de l'adresse)
    expect(prize(world.rules, "head", true)).toBe(10);
  });

  it("ne rapporte rien à qui se fait sauter", () => {
    const { world, freeze, kill } = setup();
    freeze();
    kill(world.me, world.me);
    expect(world.me.clock).toBe(60 - TOLL);
  });

  it("s'arrête à terre, puis fait revenir", () => {
    const { world, freeze, kill, go } = setup();
    freeze();
    const [me, a] = world.fighters as Fighter[];
    kill(a!, me!);
    go(FIGHT.respawn - 0.2);
    expect(a!.clock).toBe(60 - TOLL);
    go(0.4);
    expect(a!.alive).toBe(true);
  });

  it("élimine celui qui n'a pas de quoi payer sa chute", () => {
    const { world, freeze, kill, go } = setup();
    freeze();
    const [me, a] = world.fighters as Fighter[];
    a!.clock = TOLL - 1;
    kill(a!, me!);
    expect(a!.clock).toBe(0);
    expect(isOut(world, a!)).toBe(true);
    go(FIGHT.respawn * 2);
    expect(a!.alive).toBe(false);
    expect(standing(world)).toBe(3);
  });

  it("fait tomber à zéro, sans vainqueur", () => {
    const { world, freeze, go, events } = setup();
    freeze();
    const [, a] = world.fighters as Fighter[];
    a!.clock = 0.5;
    go(1);
    expect(a!.alive).toBe(false);
    expect(isOut(world, a!)).toBe(true);
    expect(a!.killer).toBeNull();
    expect(events.filter(({ type }) => type === "expire")).toEqual([
      { type: "expire", who: a },
    ]);
  });

  it("ne ranime pas un éliminé dont la flèche touche après coup", () => {
    const { world, freeze, kill } = setup();
    freeze();
    const [, a, b] = world.fighters as Fighter[];
    a!.clock = 0;
    kill(b!, a!);
    expect(a!.clock).toBe(0);
  });

  it("finit au dernier debout, classé par ordre d'élimination", () => {
    const { world, freeze, go } = setup();
    freeze();
    const [me, a, b, c] = world.fighters as Fighter[];
    me!.kills = 50;
    a!.clock = 1;
    me!.clock = 2;
    c!.clock = 3;
    go(2.5);
    expect(world.match!.over).toBe(false);
    go(1);
    expect(world.match!.over).toBe(true);
    expect(settled(world)).toBe(true);
    expect([...world.fighters].sort(byRank(world))).toEqual([b, c, me, a]);
    expect(world.fighters.map((f) => wins(world, f))).toEqual([
      ...[false, false, true, false],
    ]);
  });

  it("n'a pas d'autre limite, et rend les chronos à la revanche", () => {
    const { world, freeze, go } = setup({ time: 5, clock: 60 });
    freeze();
    go(6);
    expect(world.match!.over).toBe(false);
    restart(world);
    expect(world.fighters.every(({ clock }) => clock === 60)).toBe(true);
    expect(world.match!.left).toBe(Infinity);
  });

  it("laisse les autres modes sans chrono", () => {
    const { world, freeze, kill } = setup({ mode: "solo" });
    freeze();
    kill(world.fighters[1]!, world.me);
    expect(world.fighters.every(({ clock }) => clock === Infinity)).toBe(true);
    expect(isOut(world, world.me)).toBe(false);
  });

  it("se joue jusqu'au bout entre bots, même avec de gros gains", () => {
    const { world, go } = setup({ clock: 30, bonus: 30 }, 3, TOWN);
    go(400);
    expect(settled(world)).toBe(true);
    expect(world.match!.played).toBeGreaterThan(29);
  });
});
