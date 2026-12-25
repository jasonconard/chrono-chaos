import { ARENAS } from "./arenas";
import type { CastId } from "./cast";
import { ESCORT, escortTotal } from "./escort";
import type { Fighter } from "./fighter";
import { MAP_IDS } from "./maps";
import { settled, wins } from "./score";
import { stormOf } from "./storm";
import {
  PlayerInput,
  Rules,
  WorldEvent,
  createWorld,
  hurt,
  restart,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const TROUPE: CastId[] = [
  ...(["cowboy", "rosa", "rascasse", "goro", "hana", "lenny", "nyx"] as const),
];

const setup = (
  rules: Partial<Rules> = {},
  { count = 7, seed = 5, room = ARENAS.town, dumb = true } = {},
) => {
  const world = createWorld(room, {
    ...{ bots: TROUPE.slice(0, count), seed },
    rules: { mode: "escort", round: 60, ...rules },
  });
  const events: WorldEvent[] = [];
  const emit = (event: WorldEvent) => events.push(event);
  const input: PlayerInput = {
    ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
    ...{ jump: false, fire: false, reload: false },
  };
  if (dumb) {
    world.fighters.forEach((f) => (f.brain = null));
  }
  const go = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / DT) && !world.match!.over; i++) {
      stepWorld(world, input, DT, emit);
    }
  };
  const escort = world.escort!;
  const vip = () => escort.vips[escort.camp];
  const foe = () => world.fighters.find((f) => f.camp !== escort.camp)!;
  const fell = (who: Fighter = vip()) => {
    who.safe = 0;
    who.health = 1;
    hurt(world, who, foe(), "torso", "R", 90, emit);
  };
  const start = () => go(ESCORT.ready + 0.05);
  return { world, events, input, go, emit, escort, vip, foe, fell, start };
};

const kinds = (events: WorldEvent[]) =>
  events.flatMap((e) => (e.type === "round" ? [e.step] : []));

describe("la protection rapprochée", () => {
  it("donne un protégé à chaque camp, et n'en montre qu'un à la fois", () => {
    const { world, escort, vip } = setup();
    expect(escort.vips.map(({ camp }) => camp)).toEqual([0, 1]);
    expect(world.fighters.filter((f) => f.vip)).toEqual([vip()]);
    expect(vip().health).toBe(ESCORT.health);
    expect(vip().weapon.def.id).toBe("revolver");
    expect(escort).toMatchObject({ half: 0, phase: "ready" });
  });

  it("fige tout le monde avant le départ, sans blesser personne", () => {
    const { world, escort, input, go, emit, foe, vip, events } = setup();
    const { x, z } = world.me.body;
    Object.assign(input, { moveY: 1, yaw: 1 });
    hurt(world, vip(), foe(), "torso", "R", 30, emit);
    expect(vip().health).toBe(ESCORT.health);
    go(ESCORT.ready - 0.2);
    expect(Math.hypot(world.me.body.x - x, world.me.body.z - z)).toBeLessThan(
      0.1,
    );
    expect(world.me.body.yaw).toBeCloseTo(1);
    expect(escort.held).toEqual([0, 0]);
    go(0.3);
    expect(escort.phase).toBe("play");
    expect(kinds(events)).toEqual(["go"]);
    go(0.5);
    expect(
      Math.hypot(world.me.body.x - x, world.me.body.z - z),
    ).toBeGreaterThan(0.5);
  });

  it("change les camps quand le protégé tombe, et il ne revient pas", () => {
    const { world, escort, go, start, fell, vip, events } = setup();
    start();
    const first = vip();
    world.props.forEach((prop) => (prop.broken = true));
    go(20);
    fell();
    go(DT);
    expect(escort.phase).toBe("rest");
    expect(escort.held[first.camp!]).toBeCloseTo(20, 0);
    go(ESCORT.rest - 0.2);
    expect(first.alive).toBe(false);
    go(0.4);
    // (la seconde manche repart de zéro, chacun sur pied)
    expect(escort).toMatchObject({ half: 1, phase: "ready", left: 60 });
    expect(escort.camp).toBe(first.camp === 0 ? 1 : 0);
    expect(first.vip).toBe(false);
    expect(first.health).toBe(100);
    expect(vip().vip).toBe(true);
    expect(world.fighters.every(({ alive }) => alive)).toBe(true);
    expect(world.props.some(({ broken }) => broken)).toBe(false);
    expect(kinds(events)).toEqual(["go", "fell", "ready"]);
  });

  it("donne aux deux camps le même terrain à défendre", () => {
    for (const id of MAP_IDS) {
      const { escort, go, start, fell, vip } = setup({}, { room: ARENAS[id] });
      const { x, z } = vip().body;
      start();
      fell();
      go(ESCORT.rest + 0.1);
      expect(escort.half, id).toBe(1);
      expect(Math.hypot(vip().body.x - x, vip().body.z - z), id).toBeLessThan(
        0.01,
      );
    }
  });

  it("s'arrête dès que le temps à battre est dépassé", () => {
    const { world, escort, go, start, fell, vip } = setup();
    start();
    go(10.5);
    fell();
    go(ESCORT.rest + ESCORT.ready);
    const second = vip();
    go(10);
    expect(world.match!.over).toBe(false);
    go(1.5);
    expect(world.match!.over).toBe(true);
    expect(escort.phase).toBe("done");
    expect(wins(world, second)).toBe(true);
    expect(world.fighters.filter((f) => wins(world, f))).toHaveLength(4);
  });

  it("donne la victoire au premier qui a tenu plus longtemps", () => {
    const { world, go, start, fell, vip } = setup();
    start();
    const first = vip();
    go(20);
    fell();
    go(ESCORT.rest + ESCORT.ready + 5);
    fell();
    go(DT * 2);
    expect(settled(world)).toBe(true);
    expect(wins(world, first)).toBe(true);
    expect(wins(world, vip())).toBe(false);
  });

  it("départage deux protégés debout par leur vie, puis match nul", () => {
    const hold = (a: number, b: number) => {
      const { world, escort, go, start, vip } = setup();
      start();
      vip().health = a;
      const first = escort.camp;
      go(60 + ESCORT.rest + ESCORT.ready);
      vip().health = b;
      go(61);
      expect(world.match!.over).toBe(true);
      expect(escort.held.map(Math.round)).toEqual([60, 60]);
      const second = first === 0 ? 1 : 0;
      return Math.sign(
        escortTotal(escort, first) - escortTotal(escort, second),
      );
    };
    expect(hold(120, 80)).toBe(1);
    expect(hold(80, 120)).toBe(-1);
    expect(hold(90, 90)).toBe(0);
  });

  it("protège le protégé des siens, et des morts subites", () => {
    const { world, start, vip, foe, emit } = setup({
      ...{ friendly: true, lethal: true },
    });
    start();
    const guard = world.fighters.find(
      (f) => f.camp === vip().camp && f !== vip(),
    )!;
    vip().safe = guard.safe = foe().safe = 0;
    hurt(world, vip(), guard, "torso", "R", 40, emit);
    expect(vip().health).toBe(ESCORT.health);
    hurt(world, vip(), foe(), "torso", "R", 40, emit);
    expect(vip().alive).toBe(true);
    expect(vip().health).toBeLessThan(ESCORT.health);
  });

  it("ne le laisse ni se soigner ni changer d'arme, mais jamais à sec", () => {
    const { world, start, go, vip } = setup();
    start();
    const who = vip();
    who.health = 50;
    who.weapon.spare = 0;
    for (const { x, y, z } of [world.kits[0]!, world.pickups[0]!]) {
      Object.assign(who.body, { x, y, z });
      go(0.2);
    }
    expect(who.health).toBe(50);
    expect(who.bag).toHaveLength(0);
    expect(who.weapon.def.id).toBe("revolver");
    expect(who.weapon.spare).toBeGreaterThan(5);
  });

  it("laisse revenir les autres : les gardes près de lui, pas les attaquants", () => {
    const { world, start, go, vip, foe, emit } = setup();
    start();
    const guard = world.fighters.find(
      (f) => f.camp === vip().camp && f !== vip(),
    )!;
    const enemy = foe();
    for (const [who, by] of [
      [guard, enemy],
      [enemy, guard],
    ] as const) {
      Object.assign(who, { safe: 0, health: 1 });
      hurt(world, who, by, "torso", "R", 90, emit);
    }
    go(4);
    const gap = ({ body }: Fighter) =>
      Math.hypot(body.x - vip().body.x, body.z - vip().body.z);
    expect(guard.alive && enemy.alive).toBe(true);
    expect(gap(enemy)).toBeGreaterThan(14);
    expect(gap(guard)).toBeLessThan(gap(enemy));
  });

  it("ne fait revenir personne sur la place d'un autre", () => {
    const { world, start, go, vip, foe, emit } = setup();
    start();
    const [a, b] = world.fighters.filter((f) => f.camp === foe().camp);
    const taken = new Set<string>();
    for (let i = 0; i < 8; i++) {
      a!.safe = 0;
      a!.health = 1;
      hurt(world, a!, vip(), "torso", "R", 90, emit);
      go(3.4);
      // (le suivant l'attend, planté là où il vient de revenir)
      const { x, y, z } = a!.body;
      Object.assign(b!.body, { x, y, z });
      a!.safe = 0;
      a!.health = 1;
      hurt(world, a!, vip(), "torso", "R", 90, emit);
      go(3.4);
      const gap = Math.hypot(a!.body.x - b!.body.x, a!.body.z - b!.body.z);
      expect(gap).toBeGreaterThan(1);
      taken.add(`${x},${z}`);
    }
    expect(taken.size).toBeGreaterThan(0);
  });

  it("choisit mon rôle selon la règle", () => {
    const mine = (vip: Rules["vip"]) => {
      const { world, escort } = setup({ vip });
      let count = 0;
      for (let i = 0; i < 40; i++) {
        restart(world);
        count += escort.vips.includes(world.me) ? 1 : 0;
      }
      return count;
    };
    expect(mine("me")).toBe(40);
    expect(mine("bot")).toBe(0);
    expect(mine("draw")).toBeGreaterThan(3);
    expect(mine("draw")).toBeLessThan(20);
    // (seul dans mon camp, il faut bien que ce soit moi)
    const { world, escort } = setup({ vip: "bot" }, { count: 1 });
    expect(escort.vips[0]).toBe(world.me);
  });

  it("repart de la première manche", () => {
    const { world, escort, start, go, fell } = setup();
    start();
    go(5);
    fell();
    go(ESCORT.rest + 1);
    restart(world);
    expect(escort).toMatchObject({ half: 0, phase: "ready", held: [0, 0] });
    expect(world.fighters.filter((f) => f.vip)).toHaveLength(1);
  });
});

describe("les bots de la protection rapprochée", () => {
  it("se jouent deux manches, sur les six cartes", () => {
    for (const id of MAP_IDS) {
      const { world, go, escort, events } = setup(
        { round: 90 },
        { room: ARENAS[id], dumb: false, count: 7 },
      );
      world.me.safe = Infinity;
      go(200);
      expect(world.match!.over, id).toBe(true);
      expect(escort.half, id).toBe(1);
      expect(
        events.filter(({ type }) => type === "hurt").length,
        id,
      ).toBeGreaterThan(20);
    }
  }, 60_000);

  it("gardent leur protégé près d'eux, et lui change d'abri", () => {
    const { world, go, start, escort, vip } = setup(
      { round: 120, vip: "bot" },
      { room: ARENAS.castle, dumb: false },
    );
    // (sans danger, pour voir où ils vont)
    world.fighters.forEach((f) => (f.strength = 0));
    start();
    let near = 0;
    const dens = new Set<string>();
    for (let i = 0; i < 60; i++) {
      go(1);
      const { x, z } = vip().body;
      const guards = world.fighters.filter(
        (f) => f.camp === escort.camp && f !== vip() && f !== world.me,
      );
      near += guards.some(
        ({ alive, body }) => alive && Math.hypot(body.x - x, body.z - z) < 9,
      )
        ? 1
        : 0;
      dens.add(`${Math.round(escort.den!.x)},${Math.round(escort.den!.z)}`);
    }
    expect(near).toBeGreaterThan(30);
    expect(dens.size).toBeGreaterThan(2);
  }, 30_000);
});

describe("le temps qu'il fait", () => {
  it("est le même aux deux manches : la tempête n'aide personne", () => {
    const { world, start, go, fell } = setup(
      { round: 90 },
      { room: ARENAS.planet },
    );
    const forces = () => {
      const seen: number[] = [];
      for (let i = 0; i < 50; i++) {
        go(1);
        seen.push(Math.round(stormOf(world).force * 10));
      }
      return seen;
    };
    start();
    const first = forces();
    fell();
    go(ESCORT.rest + ESCORT.ready + 0.05);
    expect(Math.max(...first)).toBe(10);
    // (le départ tombe à quelques pas près)
    const second = forces();
    const off = second.filter((force, i) => Math.abs(force - first[i]!) > 3);
    expect(off).toHaveLength(0);
  });
});
