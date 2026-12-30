import { plungeOf, shadeOf } from "../sim/widow";
import type { CastId } from "../sim/cast";
import type { Fighter } from "../sim/fighter";
import { campTotal, isOut } from "../sim/score";
import { packHit, packPose } from "../sim/wire";
import { crackOf, phaseOf, poolOf } from "../sim/grudge";
import { HORDE, noOne, remaining, troopsOf } from "../sim/horde";
import { ARENAS } from "../sim/arenas";
import { GIANT } from "../sim/colossus";
import { ESCORT } from "../sim/escort";
import type { Bag } from "../sim/heist";
import { KARAOKE } from "../sim/karaoke";
import { MANOR } from "../sim/manor";
import { stick } from "../sim/wards";
import { QUEST, mark } from "../sim/quests";
import {
  type ShotHit,
  type World,
  type WorldEvent,
  createWorld,
  hurt,
} from "../sim/world";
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

    it("partage les talismans : l'invité demande, l'hôte tranche", () => {
      const yokai = troopsOf(9, [], "karaoke").map(({ cast }) => cast);
      const { world, go, guest, log } = setup(
        ...([MOBILE, yokai, 1] as const),
        ...([{ mode: "horde", lives: 1 }, KARAOKE] as const),
      );
      go(0.5);
      const there = guest.world;
      const { me } = there;
      const twin = world.fighters[me.id]!;
      expect(world.wards!.at).toBeGreaterThanOrEqual(0);
      expect(there.wards!.at).toBe(world.wards!.at);
      // (il le ramasse : il est à lui des deux côtés)
      Object.assign(me.body, world.wards!.places[world.wards!.at]);
      go(0.5);
      expect([twin.charms, me.charms, there.wards!.at]).toEqual([1, 1, -1]);
      const spot = there.wards!.spots[2]!;
      Object.assign(me.body, { x: spot.x, y: spot.y, z: spot.z + 0.6 });
      go(0.3);
      expect(stick(there, 2, me, () => {})).toBe(true);
      guest.link.send(true, ["seal", 2]);
      go(0.6);
      for (const w of [world, there]) {
        expect(w.wards!.spots[2]!.open).toBe(false);
        expect(w.wards!.spots[2]!.left).toBeGreaterThan(23);
        expect(w.fighters[me.id]!.charms).toBe(0);
      }
      world.wards!.spots[2]!.left = 0.05;
      go(0.4);
      expect(there.wards!.spots[2]!.open).toBe(true);
      // (de trop loin, ou les mains vides : rien)
      guest.link.send(true, ["seal", 0]);
      guest.link.send(true, ["seal", "x"]);
      go(0.3);
      expect(world.wards!.spots.every(({ open }) => open)).toBe(true);
      expect(log.some(({ event }) => event.type === "refuse")).toBe(false);
    });

    it("vide la même coupelle et tend le même cou chez l'invité", () => {
      const yokai = troopsOf(9, [], "karaoke").map(({ cast }) => cast);
      const { host, world, go, others } = setup(
        ...([MOBILE, yokai, 1] as const),
        ...([{ mode: "horde", lives: 1 }, KARAOKE] as const),
      );
      go(1);
      const there = others[0]!.world;
      const tell = (event: WorldEvent) => host["tell"](event);
      const pair = (cast: CastId) => {
        const who = world.fighters.find((f) => f.cast === cast)!;
        Object.assign(who, { alive: true, since: 5 });
        return [who, there.fighters[who.id]!] as const;
      };
      const [kappa, twin] = pair("glouglou");
      tell({ type: "bow", by: kappa });
      go(0.25);
      expect(twin.stunt).toMatchObject({ bow: true, dry: false });
      tell({ type: "drain", who: kappa });
      go(0.25);
      expect(twin.stunt!.dry).toBe(true);
      const [lady, other] = pair("etirette");
      const { x, z } = lady.body;
      const to = { x: x + 3, y: 1.5, z };
      tell({ type: "stunt", by: lady, perk: "stretch" });
      tell({ type: "nip", by: lady, to });
      go(0.25);
      expect(other.stunt!.to!.x).toBeCloseTo(to.x, 2);
      tell({ type: "daze", who: lady });
      go(0.25);
      expect(other.stunt!.daze).toBeGreaterThan(0);
      go(2.2);
      expect(other.stunt!.daze).toBeNull();
    });

    it("étale la même flaque et fend le même masque chez l'invité", () => {
      const yokai = troopsOf(9, [], "karaoke").map(({ cast }) => cast);
      const { host, world, go, others } = setup(
        ...([MOBILE, yokai, 1] as const),
        ...([{ mode: "horde", lives: 1 }, KARAOKE] as const),
      );
      go(1);
      const there = others[0]!.world;
      expect(there.fighters).toHaveLength(world.fighters.length);
      const tell = (event: WorldEvent) => host["tell"](event);
      const who = world.fighters.find((f) => f.cast === "rancune")!;
      const twin = there.fighters[who.id]!;
      Object.assign(who, { alive: true, since: 5 });
      tell({ type: "stunt", by: who, perk: "sink" });
      go(0.25);
      expect(phaseOf(twin)).toBe("dive");
      const { x, y, z } = who.body;
      tell({ type: "pool", by: who, to: { x: x + 4, y, z } });
      go(0.25);
      expect(poolOf(twin)!.x).toBeCloseTo(x + 4, 2);
      tell({ type: "daze", who });
      go(0.25);
      expect(twin.stunt!.daze).toBeGreaterThan(0);
      tell({ type: "crack", who });
      go(1);
      expect(crackOf(twin)).toBe(true);
    });

    it("suspend et renverse la même Veuve Filandre chez l'invité", () => {
      const yokai = troopsOf(9, [], "karaoke").map(({ cast }) => cast);
      const { host, world, go, others } = setup(
        ...([MOBILE, yokai, 1] as const),
        ...([{ mode: "horde", lives: 1 }, KARAOKE] as const),
      );
      go(1);
      const there = others[0]!.world;
      const tell = (event: WorldEvent) => host["tell"](event);
      const who = world.fighters.find((f) => f.cast === "filandre")!;
      const twin = there.fighters[who.id]!;
      Object.assign(who, { alive: true, since: 5 });
      const { x, y, z } = who.body;
      const [from, to] = [
        { x, y: y + 6, z },
        { x: x + 3, y, z },
      ];
      tell({ type: "dangle", by: who, from, to });
      go(0.8);
      expect(plungeOf(twin)).toBe("hang");
      expect(shadeOf(twin)!.x).toBeCloseTo(to.x, 2);
      tell({ type: "daze", who });
      go(0.25);
      expect(twin.stunt!.daze).toBeGreaterThan(0);
      expect(plungeOf(twin)).toBeNull();
      go(3.5);
      expect(twin.stunt!.daze).toBeNull();
      tell({ type: "stunt", by: who, perk: "web" });
      tell({ type: "silk", by: who, to });
      tell({ type: "snare", by: who, who: there.me });
      go(0.25);
      expect(twin.stunt!.trick).toBe("silk");
      expect(there.me.snared).toBeGreaterThan(1.5);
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
      Object.assign(world.siege!, { due: noOne() });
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

  describe("au magot", () => {
    const start = () => {
      const play = setup(
        ...([MOBILE, [], 2, { mode: "heist", bags: 2 }] as const),
        ...([ARENAS.town, [0, 1, 1]] as const),
      );
      play.go(0.5);
      return play;
    };
    const send = (
      play: ReturnType<typeof setup>,
      id: number,
      { x, y, z }: { x: number; y: number; z: number },
    ) =>
      everywhere(play, id).forEach((f) =>
        Object.assign(f.body, { x, y, z, vx: 0, vz: 0 }),
      );

    it("laisse un invité voler, rapporter et gagner, vu par tous", () => {
      const play = start();
      const [ours, theirs] = play.world.bags as [Bag, Bag];
      for (let i = 1; i <= 2; i++) {
        send(play, 1, ours.home);
        play.go(0.5);
        for (const { world } of play.others) {
          expect(world.bags[0]!.holder).toBe(world.fighters[1]);
          const { x, z } = world.fighters[1]!.body;
          expect(world.bags[0]).toMatchObject({ x, z, out: true });
        }
        expect(play.guest.world.me.body.laden).toBe(true);
        send(play, 1, theirs.home);
        play.go(0.6);
        for (const { world } of play.others) {
          expect(campTotal(world, 1)).toBe(i);
          expect(world.fighters[1]!.deeds).toBe(i);
          expect(world.bags[0]!.out).toBe(false);
          expect(world.match!.over).toBe(i === 2);
        }
      }
      for (const type of ["grab", "bank"]) {
        const heard = play.log.filter(({ event }) => event.type === type);
        expect(heard.map(({ at }) => at).sort()).toEqual(
          [0, 0, 1, 1, "host", "host"].sort(),
        );
      }
    });

    it("laisse le sac par terre là où tombe son porteur", () => {
      const play = start();
      send(play, 1, play.world.bags[0]!.home);
      play.go(0.5);
      const { spawn } = play.world.room;
      send(play, 1, spawn);
      play.go(0.4);
      strike(play, 1, 0);
      play.go(0.5);
      for (const { world } of play.others) {
        const [bag] = world.bags;
        expect(bag).toMatchObject({ holder: null, out: true });
        expect(gap(bag!, play.world.bags[0]!)).toBeLessThan(0.1);
      }
    });
  });

  describe("au colosse", () => {
    const start = () => {
      const play = setup(MOBILE, [], 2, { mode: "colossus", points: 60 });
      play.go(0.5);
      [-9, 5.5, 9].forEach((x, i) =>
        everywhere(play, i).forEach((f) => place(f, x, 0)),
      );
      play.go(GIANT.wait + 1.5);
      return play;
    };
    const kings = (play: ReturnType<typeof setup>) =>
      [play.world, ...play.others.map((o) => o.world)].map((w) =>
        w.fighters.map(({ giant }) => giant).indexOf(true),
      );

    it("montre à tous le même géant, à sa taille, avec sa vie", () => {
      const play = start();
      const [king] = kings(play);
      expect(king).toBeGreaterThanOrEqual(0);
      expect(kings(play)).toEqual([king, king, king]);
      for (const { world } of play.others) {
        const who = world.fighters[king!]!;
        expect(world.reign!.who).toBe(who);
        expect(who).toMatchObject({ camp: 1, health: GIANT.health });
        expect(who.body.grown).toBeGreaterThan(1.3);
        expect(who.points).toBeCloseTo(play.world.fighters[king!]!.points, 0);
      }
    });

    it("donne la couronne à l'invité qui l'abat", () => {
      const play = start();
      // (elle passe de l'un à l'autre : au bout, c'est toujours l'invité)
      for (const next of [0, 1]) {
        const king = kings(play)[0]!;
        if (king !== next) {
          strike(play, king, next);
          play.go(0.6);
        }
      }
      expect(kings(play)).toEqual([1, 1, 1]);
      const { me } = play.guest.world;
      expect(me).toMatchObject({ health: GIANT.health, camp: 1, alive: true });
      play.go(1);
      expect(me.body.pace).toBe(GIANT.pace);
      expect(me.points).toBeGreaterThan(1);
      expect(
        play.log.some(({ at, event }) => at === 0 && event.type === "crown"),
      ).toBe(true);
    });

    it("bouscule qui l'approche, et le géant invité le voit", () => {
      const play = start();
      const king = kings(play)[0]!;
      if (king !== 1) {
        strike(play, king, 1);
      }
      play.go(4);
      const { x, z } = play.guest.world.me.body;
      everywhere(play, 2).forEach((f) => {
        place(f, x + 1, z);
      });
      play.world.fighters[2]!.safe = 0;
      play.go(1.5);
      expect(play.world.fighters[2]!.health).toBeLessThan(100);
      const claws = play.log.filter(({ event }) => event.type === "claw");
      expect(new Set(claws.map(({ at }) => at))).toEqual(
        new Set(["host", 0, 1]),
      );
    });

    it("n'a plus de géant quand il tombe tout seul, puis un autre", () => {
      const play = start();
      const king = kings(play)[0]!;
      strike(play, king, king);
      play.go(0.5);
      expect(kings(play)).toEqual([-1, -1, -1]);
      play.go(GIANT.heir + 0.5);
      const [next] = kings(play);
      expect(next).toBeGreaterThanOrEqual(0);
      expect(kings(play)).toEqual([next, next, next]);
    });
  });

  describe("en protection rapprochée", () => {
    const start = (rules = {}, bots: ("hana" | "goro")[] = []) =>
      setup(
        ...([MOBILE, bots, 3] as const),
        ...([{ mode: "escort", round: 60, ...rules }, ARENAS.town] as const),
        [0, 0, 1, 1],
      );
    const all = (play: ReturnType<typeof setup>) => [
      play.world,
      ...play.others.map(({ world }) => world),
    ];
    /** Tous voient les mêmes protégés, aux mêmes places */
    const agree = (play: ReturnType<typeof setup>) => {
      const { escort, fighters } = play.world;
      for (const w of all(play)) {
        const { half, camp, phase, vips } = w.escort!;
        expect({ half, camp, phase }).toEqual({
          ...{ half: escort!.half, camp: escort!.camp, phase: escort!.phase },
        });
        expect(vips.map(({ id }) => id)).toEqual(
          escort!.vips.map(({ id }) => id),
        );
        w.fighters.forEach((f, i) => {
          expect(f.vip).toBe(fighters[i]!.vip);
          expect(f.health).toBe(fighters[i]!.health);
          expect(gap(f.body, fighters[i]!.body)).toBeLessThan(0.3);
        });
      }
    };

    it("tire les mêmes protégés chez tous, figés au départ", () => {
      const play = start();
      play.go(1, {}, { moveY: 1 });
      expect(play.world.escort!.phase).toBe("ready");
      agree(play);
      play.go(ESCORT.ready);
      agree(play);
      expect(play.world.escort!.phase).toBe("play");
      for (const w of all(play)) {
        expect(w.escort!.left).toBeCloseTo(play.world.escort!.left, 0);
      }
    });

    it("échange les rôles, puis finit au même score chez tous", () => {
      const play = start();
      play.go(ESCORT.ready + 3);
      const { escort } = play.world;
      const vip = () => escort!.vips[escort!.camp];
      const foe = () => play.world.fighters.find((f) => f.camp !== vip().camp)!;
      const first = vip();
      play.world.pickups[0]!.wait = 9;
      strike(play, first.id, foe().id);
      play.go(0.5);
      for (const w of all(play)) {
        expect(w.escort!.phase).toBe("rest");
        expect(w.fighters[first.id]!.alive).toBe(false);
      }
      play.go(ESCORT.rest);
      expect(vip()).not.toBe(first);
      agree(play);
      for (const w of all(play)) {
        expect(w.fighters.every(({ alive }) => alive)).toBe(true);
        expect(w.fighters[vip().id]!.weapon.def.id).toBe("revolver");
      }
      play.go(ESCORT.ready + 1);
      strike(play, vip().id, foe().id);
      play.go(0.5);
      for (const w of all(play)) {
        expect(w.match!.over).toBe(true);
        for (const camp of [0, 1] as const) {
          expect(campTotal(w, camp)).toBe(campTotal(play.world, camp));
        }
      }
      const steps = play.log.flatMap(({ at, event }) =>
        at === 0 && event.type === "round" ? [event.step] : [],
      );
      expect(steps).toEqual(["go", "fell", "ready", "go", "fell"]);
    });

    it("repart avec un nouveau tirage, le même pour tous", () => {
      const play = start();
      for (let i = 0; i < 4; i++) {
        play.go(ESCORT.ready + 1);
        play.host.again();
        play.go(0.6);
        agree(play);
      }
      const steps = play.log.filter(
        ({ event }) => event.type === "round" && event.step === "ready",
      );
      expect(steps).toEqual([]);
    });

    it("protège un joueur ou un bot, au choix de l'hôte", () => {
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const vips = (vip: "me" | "bot") =>
          createWorld(ARENAS.town, {
            humans: ["Ana", "Bob", "Cléo"].map((name) => ({
              ...{ name, cast: "rosa" as const },
            })),
            ...{ bots: ["hana", "goro", "ada"], camps: [0, 0, 1], seed },
            rules: { mode: "escort", vip },
          }).escort!.vips.map(({ human }) => human);
        expect(vips("me")).toEqual([true, true]);
        expect(vips("bot")).toEqual([false, false]);
      }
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
