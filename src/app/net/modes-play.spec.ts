import type { Fighter } from "../sim/fighter";
import { campTotal, isOut } from "../sim/score";
import { packHit, packPose } from "../sim/wire";
import { HORDE, remaining, troopsOf } from "../sim/horde";
import { ARENAS } from "../sim/arenas";
import { MANOR } from "../sim/manor";
import { QUEST, mark } from "../sim/quests";
import { type ShotHit, type World, type WorldEvent, hurt } from "../sim/world";
import { HALL, MOBILE, gap, setup } from "./net-play.testing";

/** Les modes à plusieurs : l'invité voit la même partie que l'hôte */
describe("les modes en ligne", () => {
  const kill = (world: World, who: Fighter, by: Fighter) => {
    Object.assign(who, { safe: 0, health: 1, armor: 0 });
    return (emit: Parameters<typeof hurt>[6]) =>
      hurt(world, who, by, "torso", "R", 90, emit);
  };
  /** Un coup chez l'hôte, raconté comme pendant une partie */
  const strike = (
    { world, host }: ReturnType<typeof setup>,
    who: number,
    by: number,
  ) =>
    kill(
      world,
      world.fighters[who]!,
      world.fighters[by]!,
    )((event) => host["tell"](event));

  it("met chacun dans le camp qu'il a choisi, et partage les bots", () => {
    const bots = ["hana", "goro", "ada", "eddie"] as const;
    const play = setup(MOBILE, bots, 2, { mode: "teams" }, HALL, [0, 1, 0]);
    for (const w of [play.world, ...play.others.map((o) => o.world)]) {
      const camps = w.fighters.map(({ camp }) => camp);
      expect(camps.slice(0, 3)).toEqual([0, 1, 0]);
      expect(camps.filter((camp) => camp === 0)).toHaveLength(4);
    }
    // (deux personnes ne partent jamais du même endroit)
    const spots = play.world.fighters.map(({ body }) => `${body.x} ${body.z}`);
    expect(new Set(spots).size).toBe(7);
  });

  it("met des amis ensemble contre les bots", () => {
    const bots = ["hana", "goro", "ada"] as const;
    const { world } = setup(MOBILE, bots, 2, { mode: "teams" }, HALL, [
      ...([1, 1, 1] as const),
    ]);
    expect(world.fighters.map(({ camp }) => camp)).toEqual([1, 1, 1, 0, 0, 0]);
  });

  it("compte les points d'un camp, et finit au total, chez tous", () => {
    const rules = { mode: "teams", goal: 5 } as const;
    const play = setup(MOBILE, [], 3, rules, HALL, [0, 0, 1, 1]);
    play.go(0.5);
    for (let i = 0; i < 4; i++) {
      strike(play, 2, i % 2);
      play.world.fighters[2]!.alive = true;
      play.go(0.3);
      for (const { world } of play.others) {
        world.fighters[2]!.alive = true;
      }
    }
    for (const { world } of play.others) {
      expect(campTotal(world, 0)).toBe(4);
      expect(world.match!.over).toBe(false);
    }
    strike(play, 3, 1);
    play.go(0.5);
    for (const { world } of play.others) {
      expect(world.match!.over).toBe(true);
    }
  });

  it("élimine un invité sans vies, qui regarde les autres finir", () => {
    const rules = { mode: "survival", lives: 1 } as const;
    const play = setup(MOBILE, [], 2, rules);
    play.go(0.5);
    strike(play, 1, 0);
    play.go(6);
    const { me } = play.guest.world;
    expect(me.alive).toBe(false);
    expect(isOut(play.guest.world, me)).toBe(true);
    expect(play.guest.world.match!.over).toBe(false);
    strike(play, 2, 0);
    play.go(0.5);
    expect(play.others.every(({ world }) => world.match!.over)).toBe(true);
  });

  it("montre à chacun les mêmes chronos, sans fin prévue", () => {
    const rules = { mode: "countdown", clock: 30, bonus: 20 } as const;
    const play = setup(MOBILE, [], 2, rules);
    play.go(0.5);
    strike(play, 1, 0);
    play.go(3);
    for (const { world } of play.others) {
      world.fighters.forEach(({ clock }, i) =>
        expect(clock).toBeCloseTo(play.world.fighters[i]!.clock, 0),
      );
      expect(world.match!.left).toBe(Infinity);
    }
    expect(play.guest.world.fighters[0]!.clock).toBeGreaterThan(40);
  });

  it("raconte à tous celui dont le chrono s'arrête", () => {
    const rules = { mode: "countdown", clock: 30 } as const;
    const play = setup(MOBILE, [], 2, rules);
    play.go(0.5);
    play.world.fighters[1]!.clock = 0.1;
    play.go(1);
    for (const { world } of play.others) {
      const who = world.fighters[1]!;
      expect(who).toMatchObject({ alive: false, deaths: 1, clock: 0 });
      expect(world.match!.over).toBe(false);
    }
    const heard = play.log.filter(({ event }) => event.type === "expire");
    expect(heard.map(({ at }) => at)).toEqual(["host", 0, 1]);
    // Un nouveau départ rend son temps à chacun
    play.host.again();
    play.go(0.6);
    for (const { world } of play.others) {
      expect(world.fighters[1]!.alive).toBe(true);
      expect(world.fighters[1]!.clock).toBeGreaterThan(28);
    }
  });

  describe("en horde", () => {
    const bots = () => troopsOf(9).map(({ cast }) => cast);
    const siege = (rules = {}, guests = 1) => {
      const play = setup(
        ...([MOBILE, bots(), guests] as const),
        ...([{ mode: "horde", lives: 1, ...rules }, MANOR] as const),
      );
      const all = [play.world, ...play.others.map(({ world }) => world)];
      const spare = () =>
        play.world.fighters
          .filter((f) => !f.feral)
          .forEach((f) => Object.assign(f, { safe: 1e6, health: 100 }));
      const ferals = (world: World) => world.fighters.filter((f) => f.feral);
      return { ...play, all, spare, ferals };
    };

    it("montre à tous la même vague, et les mêmes morts-vivants", () => {
      const { all, go, spare, ferals, log } = siege();
      spare();
      go(12);
      const [here, there] = all as [World, World];
      expect(there.siege).toMatchObject({ wave: 1, resting: false });
      expect(remaining(there)).toBe(remaining(here));
      const [mine, seen] = [ferals(here), ferals(there)];
      expect(seen.filter((f) => f.alive).length).toBeGreaterThan(2);
      seen.forEach((f, i) => {
        expect(f.alive).toBe(mine[i]!.alive);
        expect(!f.alive || gap(f.body, mine[i]!.body) < 1).toBe(true);
      });
      const waves = log.filter(({ event }) => event.type === "wave");
      expect(waves.map(({ at }) => at)).toEqual(["host", 0]);
      expect(waves[1]!.event).toEqual(waves[0]!.event);
    });

    it("compte les tirs de l'invité, et lui montre ses points", () => {
      const { all, go, spare, ferals, guest, world } = siege();
      spare();
      go(9);
      const prey = ferals(guest.world).find((f) => f.alive && f.since > 1.5)!;
      ferals(world)[ferals(guest.world).indexOf(prey)]!.health = 1;
      const hit = {
        ...{ t: 1, nx: 0, ny: 0, nz: 1, fighter: prey, zone: "torso" },
        ...{ x: prey.body.x, y: prey.body.y + 1.2, z: prey.body.z },
        ...{ side: "R", block: null, target: null, bull: false },
      } as ShotHit;
      guest.link.send(true, ["shot", packHit(guest.world, hit), 0, 0]);
      go(0.4);
      for (const w of all) {
        expect(w.fighters[1]!.points).toBe(HORDE.points.zombie);
        expect(w.fighters[prey.id]!.alive).toBe(false);
      }
    });

    it("fait griffer, trébucher et bondir les mêmes chez l'invité", () => {
      const { host, world, go, spare, ferals, guest, log } = siege();
      spare();
      go(9);
      const who = ferals(world).find((f) => f.alive && f.stunt)!;
      const twin = guest.world.fighters[who.id]!;
      const tell = (event: WorldEvent) => host["tell"](event);
      Object.assign(who.stunt!, { since: 0, done: false });
      tell({ type: "stunt", by: who, perk: who.stunt!.perk });
      go(0.25);
      expect(twin.stunt!.since).toBeGreaterThan(0);
      go(3);
      expect(twin.stunt!.since).toBeNull();
      tell({ type: "stumble", who });
      go(0.25);
      expect(twin.gag?.fall).toBe(true);
      tell({ type: "claw", by: who, who: world.fighters[1]! });
      const { me } = guest.world;
      tell({ type: "buffet", by: who, who: world.fighters[1]!, dx: 1, dz: 0 });
      go(0.1);
      // (chacun est projeté chez lui)
      expect(me.body.flung || me.body.vx > 1).toBe(true);
      go(0.2);
      expect(
        log.some(({ at, event }) => at === 0 && event.type === "claw"),
      ).toBe(true);
    });

    it("fait voler l'acide chez l'invité, sans le brûler deux fois", () => {
      const { host, world, go, spare, ferals, guest } = siege();
      spare();
      go(9);
      const by = ferals(world).find((f) => f.alive)!;
      const { x, y, z } = by.body;
      const one = world.siege!.spits[0]!;
      Object.assign(one, { live: true, by, age: 0, force: 5 });
      Object.assign(one, { x, y: y + 1.5, z, vx: 0, vy: 9, vz: 0 });
      host["tell"]({ type: "spit", by, spit: one });
      go(0.3);
      const seen = guest.world.siege!.spits.filter(({ live }) => live);
      expect(seen).toHaveLength(1);
      const { me } = guest.world;
      me.safe = 0;
      const { body } = me;
      Object.assign(seen[0]!, { x: body.x, y: body.y + 1, z: body.z });
      Object.assign(seen[0]!, { vx: 0, vy: 0, vz: 0.1 });
      go(0.05);
      expect(seen[0]!.live).toBe(false);
      expect(me.health).toBe(100);
    });

    it("ramène l'invité tombé à la vague suivante", () => {
      const { all, world, go, spare, ferals, ...play } = siege();
      spare();
      go(9);
      const zombie = ferals(world)[0]!;
      const tell = (event: WorldEvent) => play.host["tell"](event);
      Object.assign(world.fighters[1]!, { safe: 0, health: 1 });
      hurt(world, world.fighters[1]!, zombie, "torso", "R", 500, tell);
      go(5);
      for (const w of all) {
        expect(isOut(w, w.fighters[1]!)).toBe(true);
        expect(w.match!.over).toBe(false);
      }
      Object.assign(world.siege!, { zombies: 0, mutants: 0 });
      for (const f of ferals(world).filter(({ alive }) => alive)) {
        Object.assign(f, { health: 1 });
        hurt(world, f, world.me, "torso", "R", 500, tell);
      }
      go(0.6);
      for (const w of all) {
        expect(w.siege!.resting).toBe(true);
        expect(w.fighters[1]!.alive).toBe(true);
        expect(isOut(w, w.fighters[1]!)).toBe(false);
      }
    });

    it("garde un survivant de plus quand un invité s'en va", () => {
      const { world, go, spare, guest, host } = siege({ lives: 3 });
      spare();
      go(7);
      guest.play.leave();
      go(4);
      const left = world.fighters[1]!;
      expect(left).toMatchObject({ feral: false, camp: 0 });
      expect(left.brain).not.toBeNull();
      host.again();
      go(0.5);
      expect(world.fighters[1]).toMatchObject({ feral: false, alive: true });
    });
  });

  const place = (who: Fighter, x: number, z: number) =>
    Object.assign(who.body, { x, y: 0, z, vx: 0, vz: 0 });
  /** Un combattant, tel que chaque appareil le voit */
  const everywhere = (play: ReturnType<typeof setup>, id: number) =>
    [play.world, ...play.others.map((o) => o.world)].map(
      (w) => w.fighters[id]!,
    );

  describe("au sablier", () => {
    it("montre à tous qui le porte, ses points, et où il tombe", () => {
      const rules = { mode: "hourglass", points: 60 } as const;
      const play = setup(MOBILE, [], 2, rules);
      const home = { ...play.world.sand! };
      everywhere(play, 0).forEach((f) => place(f, -9, 0));
      everywhere(play, 2).forEach((f) => place(f, 9, 3));
      everywhere(play, 1).forEach((f) => place(f, 3, 3));
      play.go(0.5);
      // (l'hôte est né dessus)
      Object.assign(play.world.sand!, { ...home, holder: null });
      everywhere(play, 1).forEach((f) => place(f, home.x, home.z));
      play.go(2.5);
      for (const { world } of play.others) {
        expect(world.sand!.holder).toBe(world.fighters[1]);
        expect(world.fighters[1]!.points).toBeCloseTo(
          play.world.fighters[1]!.points,
          0,
        );
      }
      const { me } = play.guest.world;
      expect(me.points).toBeGreaterThan(1.5);
      // (sa charge ralentit aussi l'invité, chez lui)
      expect(me.body.pace).toBe(QUEST.burden);
      const heard = play.log.filter(
        ({ event }) => event.type === "take" && event.who.id === 1,
      );
      expect(heard.map(({ at }) => at)).toEqual(["host", 0, 1]);
      everywhere(play, 1).forEach((f) => place(f, 3, 3));
      play.go(0.4);
      strike(play, 1, 0);
      play.go(0.5);
      for (const { world } of play.others) {
        const { holder, x, z } = world.sand!;
        expect(holder).toBeNull();
        expect(Math.hypot(x - 3, z - 3)).toBeLessThan(1);
      }
    });
  });

  describe("aux zones", () => {
    const start = () => {
      const play = setup(
        ...([MOBILE, [], 2, { mode: "zones", points: 200 }] as const),
        ...([ARENAS.town, [0, 1, 1]] as const),
      );
      play.go(0.5);
      return play;
    };

    it("fait prendre une zone à un invité, vue par tous", () => {
      const play = start();
      const { x, y, z } = play.world.areas[1]!;
      everywhere(play, 1).forEach((f) => Object.assign(f.body, { x, y, z }));
      play.go(1.5);
      for (const { world } of play.others) {
        expect(world.areas[1]).toMatchObject({ owner: null, taker: 1 });
        expect(world.areas[1]!.taken).toBeGreaterThan(0.2);
      }
      play.go(4);
      for (const { world } of play.others) {
        expect(world.areas[1]).toMatchObject({ owner: 1, taker: null });
        expect(campTotal(world, 1)).toBe(campTotal(play.world, 1));
        expect(world.fighters[1]!.deeds).toBe(1);
      }
      expect(campTotal(play.world, 1)).toBeGreaterThan(1);
      const heard = play.log.filter(({ event }) => event.type === "claim");
      expect(heard.map(({ event }) => event)).toEqual(
        Array(3).fill({ type: "claim", at: 1, camp: 1 }),
      );
    });
  });

  describe("au virus", () => {
    const start = (first: number) => {
      const play = setup(MOBILE, [], 2, { mode: "virus", time: 180 });
      play.go(0.5);
      play.world.fighters.forEach((f, i) => mark(f, i === first));
      [-9, 0, 9].forEach((x, i) =>
        everywhere(play, i).forEach((f) => place(f, x, 0)),
      );
      play.go(QUEST.grace);
      return play;
    };

    it("montre à tous le même contaminé, à mains nues et plus rapide", () => {
      const play = start(1);
      for (const { world } of play.others) {
        expect(world.fighters.map(({ sick }) => sick)).toEqual([
          ...[false, true, false],
        ]);
        expect(world.fighters.map(({ camp }) => camp)).toEqual([0, 1, 0]);
        expect(world.fighters[0]!.points).toBeGreaterThan(6);
      }
      const { me } = play.guest.world;
      expect(me.body.pace).toBe(QUEST.haste);
      play.go(0.5, {}, { fire: true });
      const shots = play.log.flatMap(({ event }) =>
        event.type === "shot" ? [event.by.id] : [],
      );
      // (l'autre invité, sain, tire toujours)
      expect(new Set(shots)).toEqual(new Set([2]));
    });

    it("laisse l'invité contaminer celui qu'il touche chez lui", () => {
      const play = start(1);
      const { world, guest } = play;
      // Chez l'hôte, sa proie a déjà un mètre et demi d'avance
      place(guest.world.me, 7.1, 0);
      place(world.fighters[1]!, 7.1, 0);
      const prey = play.others[1]!.world.fighters[2]!;
      [prey, world.fighters[2]!].forEach((f) => place(f, 8.8, 0));
      play.go(0.5);
      expect(world.fighters[2]!.sick).toBe(false);
      guest.link.send(true, ["touch", 2]);
      play.go(1);
      expect(everywhere(play, 2).every(({ sick }) => sick)).toBe(true);
      expect(world.fighters[1]!.deeds).toBe(1);
      const heard = play.log.filter(({ event }) => event.type === "infect");
      expect(heard).toHaveLength(3);
    });

    it("rattrape sa proie à la course, malgré le retard", () => {
      const play = start(1);
      const { guest, world } = play;
      // (passé le muret du milieu)
      everywhere(play, 1).forEach((f) => place(f, 5.5, 0));
      play.go(0.5);
      expect(world.fighters[2]!.sick).toBe(false);
      const chase = () => {
        const { me, fighters } = guest.world;
        const { x, z } = fighters[2]!.body;
        return Math.atan2(-(x - me.body.x), -(z - me.body.z));
      };
      for (let i = 0; i < 60 * 8 && !world.fighters[2]!.sick; i++) {
        play.go(1 / 60, {}, { moveY: 1, yaw: chase() });
      }
      expect(world.fighters[2]!.sick).toBe(true);
    });

    it("refuse une touche impossible, ou d'un joueur sain", () => {
      const play = start(1);
      const [near, far] = [play.others[1]!, play.guest];
      near.link.send(true, ["touch", 0]);
      far.link.send(true, ["touch", 0]);
      far.link.send(true, ["touch", 77]);
      far.link.send(true, ["touch", "x"]);
      play.go(0.4);
      expect(play.world.fighters.map(({ sick }) => sick)).toEqual([
        ...[false, true, false],
      ]);
    });

    it("annonce de lui-même ce que touche un invité", () => {
      const play = start(1);
      const { guest, world } = play;
      const { me } = guest.world;
      const sent: unknown[] = [];
      const send = guest.link.send.bind(guest.link);
      guest.link.send = (sure, message) => {
        sent.push(message[0] === "touch" ? message : null);
        send(sure, message);
      };
      const { x } = guest.world.fighters[0]!.body;
      place(me, x + 0.8, 0);
      play.go(0.4);
      expect(sent.filter(Boolean)[0]).toEqual(["touch", 0]);
      // (pas soixante fois par seconde)
      expect(sent.filter(Boolean).length).toBeLessThan(4);
      expect(world.fighters[0]!.sick).toBe(true);
    });
  });

  it("ignore un état de partie abîmé", () => {
    const play = setup(MOBILE, [], 1, { mode: "countdown", clock: 30 });
    play.go(0.5);
    const poses = play.world.fighters.map(packPose);
    for (const state of [null, [1], ["a", 2], [NaN, 3], [-5, 4, 3]]) {
      play.guest.play["hear"](["s", 99, 1, poses, state]);
    }
    expect(play.guest.world.fighters[0]!.clock).toBeGreaterThan(25);
  });
});
