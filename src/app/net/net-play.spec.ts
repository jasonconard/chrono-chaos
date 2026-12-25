import { ARMS } from "../sim/armory";
import { give } from "../sim/arsenal";
import { FIGHT } from "../sim/fighter";
import { createRng } from "../sim/rng";
import { ROOM, Room } from "../sim/room";
import { PlayerInput, WorldEvent, createWorld, hurt } from "../sim/world";
import { BOW, REVOLVER, PAIR, createWeapon } from "../sim/weapon";
import { applyEvent, packEvent } from "../sim/wire";
import { BlowWatch } from "../game/finale";
import { GuestPlay } from "./guest-play";
import { HostPlay } from "./host-play";
import { Airwaves, MemoryLink } from "./memory-link";
import type { Plan } from "./play";

const DT = 1 / 60;
const HALL: Room = {
  ...ROOM,
  kits: [
    { x: 4, y: 0, z: 0, gives: "health" },
    { x: -4, y: 0, z: 1, gives: "armor" },
  ],
  doors: [
    {
      ...{ x: 0, y: 0, z: -8.4, along: "x", wide: 1, high: 2 },
      ...{ hinge: 1, into: -1 },
    },
  ],
};
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const WIFI = { delay: 0.01, jitter: 0.01, loss: 0.01 };
const MOBILE = { delay: 0.06, jitter: 0.04, loss: 0.08 };

const setup = (
  weather = WIFI,
  bots: Plan["bots"] = [],
  guests = 1,
  rules: Partial<Plan["rules"]> = {},
  room = HALL,
) => {
  const air = new Airwaves(weather, createRng(5));
  const names = ["Ana", "Bob", "Cléo", "Dan"].slice(0, guests + 1);
  const humans = names.map((name) => ({ name, cast: "rosa" as const }));
  const options = { seed: 3, humans, bots, rules };
  const world = createWorld(room, { ...options, me: 0 });
  const pairs = Array.from({ length: guests }, () => MemoryLink.pair(air));
  const host = new HostPlay(
    world,
    pairs.map(([link], i) => ({ seat: i + 1, link })),
  );
  const others = pairs.map(([, link], i) => {
    const mine = createWorld(room, { ...options, me: i + 1, mirror: true });
    return { world: mine, play: new GuestPlay(mine, link), link };
  });
  const log: { at: "host" | number; event: WorldEvent }[] = [];
  const go = (
    seconds: number,
    asHost: Partial<PlayerInput> = {},
    asGuest: Partial<PlayerInput> = {},
  ) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      air.advance(DT);
      host.step({ ...still, ...asHost }, DT, (event) =>
        log.push({ at: "host", event }),
      );
      others.forEach(({ play }, k) =>
        play.step({ ...still, ...asGuest }, DT, (event) =>
          log.push({ at: k, event }),
        ),
      );
    }
  };
  const [first] = others;
  return { air, world, host, others, guest: first!, go, log };
};
const gap = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);

describe("partie en ligne", () => {
  it("attend que tout le monde ait chargé, puis commence", () => {
    const { host, guest, go } = setup();
    expect([host.state, guest.play.state]).toEqual(["waiting", "waiting"]);
    go(0.5);
    expect([host.state, guest.play.state]).toEqual(["on", "on"]);
  });

  it("montre à chacun les mouvements de l'autre, même en 4G", () => {
    const { world, guest, go } = setup(MOBILE);
    go(0.5);
    go(0.8, { moveY: 1 }, { moveX: 1 });
    go(0.6);
    expect(gap(world.fighters[0]!.body, ROOM.spawns[0]!)).toBeGreaterThan(2);
    expect(gap(world.fighters[1]!.body, ROOM.spawns[1]!)).toBeGreaterThan(1);
    for (const id of [0, 1]) {
      const [a, b] = [world.fighters[id]!.body, guest.world.fighters[id]!.body];
      expect(gap(a, b)).toBeLessThan(0.05);
    }
  });

  it("colle la mine d'un invité au même endroit chez tous", () => {
    const { world, guest, go } = setup(MOBILE);
    go(0.5);
    for (const w of [world, guest.world]) {
      give(w.fighters[1]!, ARMS.mine);
    }
    go(0.3, {}, { fire: true });
    go(0.8);
    const [here, there] = [world, guest.world].map((w) =>
      w.mines.filter((m) => m.live),
    );
    expect(here).toHaveLength(1);
    expect(there).toHaveLength(1);
    expect(here![0]!.by).toBe(world.fighters[1]);
    expect(gap(here![0]!, there![0]!)).toBeLessThan(0.02);
  });

  it("ouvre et ferme les portes chez tous, même en même temps", () => {
    const { world, guest, go } = setup(MOBILE);
    const [here, there] = [world.doors[0]!, guest.world.doors[0]!];
    go(0.5);
    for (const w of [world, guest.world]) {
      Object.assign(w.fighters[1]!.body, { x: 0, y: 0, z: -7.5, yaw: 0 });
    }
    go(0.6);
    go(DT, {}, { use: true });
    expect(there.open).toBe(false);
    go(0.6);
    expect(here.open).toBe(false);
    // L'hôte arrive : les deux appuient au même instant
    Object.assign(world.me.body, { x: 0.3, y: 0, z: -7.5, yaw: 0 });
    go(DT, { use: true }, { use: true });
    go(1);
    expect(there.open).toBe(here.open);
  });

  it("donne la paire de revolvers à celui qui la ramasse, chez tous", () => {
    const { world, guest, go, log } = setup(MOBILE);
    go(0.5);
    const { x, y, z } = guest.world.pickups[0]!;
    Object.assign(guest.world.me.body, { x, y, z });
    go(1);
    for (const w of [world, guest.world]) {
      expect(w.fighters.map((f) => f.weapon.def.id)).toEqual([
        ...["revolver", "pair"],
      ]);
      expect(w.pickups[0]!.wait).toBeGreaterThan(0);
    }
    const count = log.filter(({ event }) => event.type === "pick").length;
    expect(count).toBe(2);
    // L'hôte accepte sa cadence, plus rapide
    const shots = () =>
      log.filter((l) => l.at === "host" && l.event.type === "shot").length;
    go(1, {}, { fire: true });
    go(0.3);
    expect(shots()).toBeGreaterThanOrEqual(5);
  });

  it("ne noie un invité que chez l'hôte, qui le raconte à tous", () => {
    // (deux mètres d'eau sur toute la salle, sauf devant les départs)
    const pond = { x0: -12, z0: -4, x1: 12, z1: 3, y: 2 };
    const room = { ...HALL, waters: [pond] };
    const { world, guest, go, log } = setup(MOBILE, [], 1, {}, room);
    go(0.5);
    const { me } = guest.world;
    const [host, victim] = world.fighters as [typeof me, typeof me];
    Object.assign(victim, { foe: host, hurtAge: 1 });
    Object.assign(me.body, { x: 0, y: 0, z: 0 });
    go(2 * DT);
    // (déjà au fond, il attend la décision de l'hôte)
    expect(me.alive).toBe(true);
    go(0.6);
    expect(victim).toMatchObject({ alive: false, kills: 0, deaths: 1 });
    expect(me).toMatchObject({ alive: false, kills: 0, deaths: 1 });
    expect([host.kills, guest.world.fighters[0]!.kills]).toEqual([1, 1]);
    const told = log.filter(({ event }) => event.type === "plunge");
    expect(told.map(({ at }) => at)).toEqual(["host", 0]);
    expect(told.every(({ event }) => "wet" in event && event.wet)).toBe(true);
  });

  it("bouge les autres sans à-coup malgré les pertes", () => {
    const { guest, go } = setup(MOBILE);
    go(0.6, { moveX: 1 });
    const { body } = guest.world.fighters[0]!;
    let most = 0;
    let last = body.x;
    for (let i = 0; i < 40; i++) {
      go(DT, { moveX: 1 });
      most = Math.max(most, Math.abs(body.x - last));
      last = body.x;
    }
    // (6,5 m/s : 0,11 m par pas)
    expect(most).toBeLessThan(0.26);
  });

  it("se joue aussi sans limite de temps", () => {
    const { world, guest, go } = setup(WIFI, [], 1, { time: Infinity });
    go(2, { moveY: 1 });
    const { match } = guest.world;
    expect(match!.left).toBe(Infinity);
    expect(match!.played).toBeCloseTo(world.match!.played, 0);
    expect(gap(guest.world.fighters[0]!.body, world.me.body)).toBeLessThan(1);
    expect(gap(world.me.body, HALL.spawns[0]!)).toBeGreaterThan(1);
  });

  it("laisse l'invité bouger sans attendre l'hôte", () => {
    const { guest, go } = setup({ delay: 0.3, jitter: 0, loss: 0 });
    go(1.2);
    const { x, z } = guest.world.me.body;
    go(0.1, {}, { moveX: 1 });
    expect(gap(guest.world.me.body, { x, z })).toBeGreaterThan(0.2);
  });

  const duel = (weather = WIFI) => {
    const all = setup(weather);
    const { world, guest, go } = all;
    go(0.5 + FIGHT.safe);
    // Face à face : l'hôte au nord, l'invité au sud
    Object.assign(world.me.body, { x: 0, y: 0, z: 0, yaw: Math.PI });
    Object.assign(guest.world.me.body, { x: 0, y: 0, z: 3, yaw: 0 });
    go(0.6, { yaw: Math.PI });
    return all;
  };

  it("laisse l'invité prendre l'arme de celui qu'il a tué", () => {
    const { world, guest, go } = duel(MOBILE);
    const [a, b] = world.fighters as [typeof world.me, typeof world.me];
    const { me } = guest.world;
    // (l'invité a vidé un barillet en l'air : l'hôte le sait)
    const north = { yaw: Math.PI };
    go(2.3, north, { fire: true, pitch: 1 });
    go(2, north, { pitch: 1 });
    expect(me.weapon.spare).toBeLessThan(REVOLVER.spare);
    expect(b.weapon.spare).toBe(me.weapon.spare);
    give(a, BOW);
    a.health = 1;
    go(DT, north, { fire: true });
    go(0.3, north);
    expect(a.alive).toBe(false);
    const at = guest.world.pickups.findIndex((p) => p.loot && p.wait === 0);
    expect(guest.world.pickups[at]).toMatchObject({ gives: BOW });
    const { x, y, z } = guest.world.pickups[at]!;
    Object.assign(me.body, { x, y, z });
    go(0.6, north);
    expect(me.bag.map(({ def }) => def)).toEqual([BOW]);
    expect(b.bag.map(({ def }) => def)).toEqual([BOW]);
    expect(guest.world.pickups[at]!.wait).toBeGreaterThan(0);
  });

  it("compte le tir de l'invité tel qu'il l'a vu", () => {
    const { world, guest, go, log } = duel(MOBILE);
    go(DT, { yaw: Math.PI }, { fire: true, pitch: -0.1 });
    go(0.4, { yaw: Math.PI });
    expect(world.me.health).toBeLessThan(FIGHT.health);
    expect(guest.world.fighters[0]!.health).toBeCloseTo(world.me.health, 0);
    const heard = log.filter(({ event }) => event.type === "shot");
    // (une fois chacun : son propre tir ne lui revient pas)
    expect(heard.map(({ at }) => at)).toEqual([0, "host"]);
  });

  const archers = (weather = MOBILE) => {
    const all = duel(weather);
    for (const w of [all.world, all.guest.world]) {
      w.fighters.forEach((f) => (f.weapon = createWeapon(BOW)));
    }
    const count = (at: "host" | number, type: string) =>
      all.log.filter((l) => l.at === at && l.event.type === type).length;
    return { ...all, count };
  };

  it("montre l'arc qui se tend et la flèche qui part, chez tous", () => {
    const { world, guest, go, count } = archers();
    go(0.8, { yaw: Math.PI }, { fire: true, pitch: 0.6 });
    expect(world.fighters[1]!.weapon.drawn).toBeGreaterThan(0.4);
    go(0.3, { yaw: Math.PI }, { pitch: 0.6 });
    expect(world.fighters[1]!.weapon.drawn).toBe(0);
    expect([count("host", "loose"), count(0, "loose")]).toEqual([1, 1]);
    go(0.8, { yaw: Math.PI, fire: true, pitch: 0.6 });
    expect(guest.world.fighters[0]!.weapon.drawn).toBeGreaterThan(0.4);
    go(0.3, { yaw: Math.PI, pitch: 0.6 });
    expect([count("host", "loose"), count(0, "loose")]).toEqual([2, 2]);
  });

  it("compte la flèche de l'invité, mortelle en pleine tête", () => {
    const { world, guest, go, count } = archers();
    go(1.1, { yaw: Math.PI }, { fire: true, pitch: 0.04 });
    go(0.6, { yaw: Math.PI }, { pitch: 0.04 });
    expect(world.me).toMatchObject({ alive: false, fatal: "head" });
    expect(guest.world.me.kills).toBe(1);
    expect([count("host", "strike"), count(0, "strike")]).toEqual([1, 1]);
  });

  it("compte la flèche de l'hôte", () => {
    const { guest, go, count } = archers();
    go(1.1, { yaw: Math.PI, fire: true, pitch: 0.04 });
    go(0.6, { yaw: Math.PI, pitch: 0.04 });
    expect(guest.world.me.alive).toBe(false);
    expect([count("host", "strike"), count(0, "strike")]).toEqual([1, 1]);
  });

  it("compte la force des coups de l'invité, même suivis d'un coup bref", () => {
    const { world, guest, go, count } = archers(WIFI);
    for (const w of [world, guest.world]) {
      w.fighters.forEach((f) => (f.weapon = createWeapon(ARMS.shinai)));
    }
    const { me } = guest.world;
    const strike = (held: number) => {
      me.body.z = 1.6;
      const before = world.me.health;
      go(held, { yaw: Math.PI }, { fire: true });
      go(0.12, { yaw: Math.PI });
      return before - world.me.health;
    };
    const strong = strike(1);
    go(0.25, { yaw: Math.PI });
    const light = strike(DT);
    expect(light).toBeGreaterThan(0);
    expect(strong).toBeGreaterThan(light * 1.5);
    expect(count("host", "shot")).toBe(2);
  });

  it("fait exploser une seule fois la dynamite, qui blesse aussi son lanceur", () => {
    for (const fromGuest of [true, false]) {
      const { world, guest, go, count, log } = archers();
      for (const w of [world, guest.world]) {
        w.fighters.forEach((f) => (f.weapon = createWeapon(ARMS.dynamite)));
      }
      const thrown = { fire: true, pitch: -0.9 };
      const [host, other] = fromGuest ? [{}, thrown] : [thrown, {}];
      go(0.3, { yaw: Math.PI, ...host }, other);
      const aim = { pitch: -0.9 };
      go(1, { yaw: Math.PI, ...aim }, aim);
      const [a, b] = [world.fighters[0]!, world.fighters[1]!];
      const [foe, thrower] = fromGuest ? [a, b] : [b, a];
      expect(foe.health).toBeLessThan(FIGHT.health);
      expect(thrower.health).toBeLessThan(FIGHT.health);
      const there = guest.world.fighters.map((f) => Math.round(f.health));
      expect(there).toEqual([a, b].map((f) => Math.round(f.health)));
      const blows = log.filter(
        ({ at, event }) => at === "host" && event.type === "hurt",
      );
      expect(blows).toHaveLength(2);
      expect([count("host", "strike"), count(0, "strike")]).toEqual([1, 1]);
    }
  });

  it("compte une seule fois la bille qui touche après un rebond", () => {
    for (const fromGuest of [true, false]) {
      const { world, guest, go, count, log } = archers();
      for (const w of [world, guest.world]) {
        w.fighters.forEach((f) => (f.weapon = createWeapon(ARMS.ricochet)));
      }
      // (par terre à mi-chemin, puis dans les jambes)
      const spit = { fire: true, pitch: -0.62 };
      const aim = { pitch: -0.62 };
      const [host, other] = fromGuest ? [aim, spit] : [spit, aim];
      go(DT, { yaw: Math.PI, ...host }, other);
      go(1, { yaw: Math.PI, ...aim }, aim);
      const [a, b] = [world.fighters[0]!, world.fighters[1]!];
      const [foe, shooter] = fromGuest ? [a, b] : [b, a];
      expect(foe.health).toBeLessThan(FIGHT.health);
      expect(shooter.health).toBe(FIGHT.health);
      const there = guest.world.fighters.map((f) => Math.round(f.health));
      expect(there).toEqual([a, b].map((f) => Math.round(f.health)));
      expect([count("host", "strike"), count(0, "strike")]).toEqual([1, 1]);
      expect([count("host", "bounce"), count(0, "bounce")]).toEqual([1, 1]);
      expect(log.filter(({ event }) => event.type === "hurt")).toHaveLength(2);
    }
  });

  it("montre l'arme que chacun a en main, et compte ses tirs avec", () => {
    const { world, guest, go, log } = duel(MOBILE);
    for (const w of [world, guest.world]) {
      w.fighters.forEach((f) => give(f, BOW));
    }
    go(0.3, { yaw: Math.PI });
    const held = (w: typeof world) => w.fighters.map((f) => f.weapon.def.id);
    go(DT, { yaw: Math.PI, swap: true });
    go(0.3, { yaw: Math.PI });
    expect(held(guest.world)).toEqual(["revolver", "bow"]);
    // Une flèche, puis aussitôt le revolver : les deux comptent
    go(1, { yaw: Math.PI }, { fire: true, pitch: 0.6 });
    go(DT, { yaw: Math.PI }, { pitch: 0.6 });
    go(DT, { yaw: Math.PI }, { swap: true });
    go(0.4, { yaw: Math.PI });
    go(DT, { yaw: Math.PI }, { fire: true, pitch: -0.1 });
    go(0.4, { yaw: Math.PI });
    expect(held(world)).toEqual(["revolver", "revolver"]);
    expect(world.me.health).toBeLessThan(FIGHT.health);
    const heard = (type: string) =>
      log.filter((l) => l.at === "host" && l.event.type === type).length;
    expect([heard("loose"), heard("shot")]).toEqual([1, 1]);
  });

  it("refuse une flèche jamais lancée, d'ailleurs ou trop rapide", () => {
    const { world, guest, go, log } = archers(WIFI);
    const { link } = guest;
    const head = [0, 0, 1, -1, 3, 0, 1.7, 0, 0, 0, 1];
    link.send(true, ["strike", 77, head]);
    const from = (x: number, id: number) => [
      ...["loose", [2, id, 1, x, 1.6, 3, 0, 0, -50]],
    ];
    link.send(true, from(9, 5));
    link.send(true, ["strike", 5, head]);
    link.send(true, ["loose", [2, 6, 1, "x"]]);
    link.send(true, ["strike", {}, null]);
    go(0.3, { yaw: Math.PI });
    expect(world.me.health).toBe(FIGHT.health);
    for (let i = 10; i < 30; i++) {
      link.send(true, from(0, i));
    }
    go(0.2, { yaw: Math.PI });
    const flown = log.filter(
      (l) => l.at === "host" && l.event.type === "loose",
    );
    expect(flown).toHaveLength(1);
    // Avec une autre arme en main, pas de flèche
    world.fighters[1]!.weapon = createWeapon(PAIR);
    go(2, { yaw: Math.PI });
    link.send(true, from(0, 40));
    go(0.2, { yaw: Math.PI });
    expect(
      log.filter((l) => l.at === "host" && l.event.type === "loose"),
    ).toHaveLength(1);
  });

  it("compte celui de l'hôte, la mort et la réapparition", () => {
    const { world, guest, go } = duel(MOBILE);
    for (let i = 0; i < 4; i++) {
      go(DT, { fire: true, yaw: Math.PI, pitch: -0.1 });
      go(0.5, { yaw: Math.PI });
    }
    expect(world.me.kills).toBe(1);
    const { me } = guest.world;
    expect(me).toMatchObject({ alive: false, deaths: 1 });
    expect(guest.world.fighters[0]!.kills).toBe(1);
    go(FIGHT.respawn + 0.5, { yaw: Math.PI });
    expect(me.alive).toBe(true);
    expect(gap(me.body, world.fighters[1]!.body)).toBeLessThan(0.05);
    expect(gap(me.body, { x: 0, z: 3 })).toBeGreaterThan(3);
  });

  it("refuse un tir impossible ou abîmé", () => {
    const { world, guest, go } = duel();
    const { link } = guest;
    link.send(true, ["shot", [0, 0, 1, -1, 3, 9, 1.7, 9, 0, 0, 1], 0]);
    go(0.4, { yaw: Math.PI });
    link.send(true, ["shot", "n'importe quoi", 0]);
    link.send(true, ["shot", [0, 99, null], 0]);
    link.send(false, ["p", 999, 0, [1, 2]]);
    link.send(true, [{}]);
    go(0.4, { yaw: Math.PI });
    expect(world.me.health).toBe(FIGHT.health);
  });

  it("limite la cadence annoncée", () => {
    const { guest, go, log } = duel();
    for (let i = 0; i < 30; i++) {
      guest.link.send(true, ["shot", [0, 1, 1, -1, 3, 0, 1.2, 0, 0, 0, 1], 0]);
    }
    go(0.3, { yaw: Math.PI });
    const hits = log.filter(
      ({ at, event }) => at === "host" && event.type === "hurt",
    );
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.length).toBeLessThan(3);
  });

  it("donne à tous les mêmes bots et le même score", () => {
    const { world, guest, go, others } = setup(MOBILE, ["cowboy"], 2);
    expect(others).toHaveLength(2);
    const score = (w: typeof world) => w.fighters.map((f) => f.kills);
    for (let i = 0; i < 8; i++) {
      go(5);
      // (un point marqué à l'instant est encore en route)
      const before = score(world);
      go(0.5);
      const after = score(world);
      for (const other of others) {
        score(other.world).forEach((kills, who) => {
          expect(kills).toBeGreaterThanOrEqual(before[who]!);
          expect(kills).toBeLessThanOrEqual(after[who]!);
        });
      }
    }
    expect(score(world).reduce((x, y) => x + y)).toBeGreaterThan(0);
    const [a, b] = [world.fighters[3]!.body, guest.world.fighters[3]!.body];
    expect(gap(a, b)).toBeLessThan(1.5);
    expect(guest.world.match!.left).toBeCloseTo(world.match!.left, 0);
  });

  it("raconte à tous le dernier coup, que l'hôte ou l'invité le donne", () => {
    for (const shooter of ["host", "guest"] as const) {
      const { world, guest, go, log } = duel(MOBILE);
      const [a, b] = world.fighters as [typeof world.me, typeof world.me];
      const [by, who] = shooter === "host" ? [a, b] : [b, a];
      for (const w of [world, guest.world]) {
        w.fighters[by.id]!.kills = w.match!.goal - 1;
      }
      who.health = 1;
      const fire = { fire: true, pitch: -0.1 };
      const north = { yaw: Math.PI };
      const watches = { host: new BlowWatch(), 0: new BlowWatch() };
      const told: unknown[] = [];
      let read = log.length;
      for (let i = 0; i < 60; i++) {
        const shot = i === 0 ? fire : {};
        go(
          DT,
          shooter === "host" ? { ...north, ...shot } : north,
          shooter === "guest" ? shot : {},
        );
        // (au même pas que la fin annoncée, comme le jeu)
        const news = log.slice(read);
        read = log.length;
        for (const at of ["host", 0] as const) {
          const mine = news.filter((line) => line.at === at);
          mine.forEach(({ event }) => watches[at].hear(event));
          if (mine.some(({ event }) => event.type === "over")) {
            const w = at === "host" ? world : guest.world;
            const blow = watches[at].winner(w);
            told.push([at, blow?.by.id, blow?.who.id, blow?.events.length]);
          }
        }
      }
      expect(told).toEqual([
        ["host", by.id, who.id, 2],
        [0, by.id, who.id, 2],
      ]);
    }
  });

  it("donne à tous les succès comptés par l'hôte", () => {
    const { host, guest, go } = setup(MOBILE);
    const heard = vi.fn();
    guest.play.onHonour = heard;
    go(0.5);
    const awards = [{ who: 1, feat: "sniper", a: 18, b: 0 }] as const;
    host.honour(awards);
    go(0.5);
    expect(heard).toHaveBeenCalledExactlyOnceWith(awards);
  });

  it("finit et recommence ensemble", () => {
    const { world, host, guest, go } = duel();
    const again = vi.fn();
    guest.play.onAgain = again;
    world.me.kills = world.match!.goal - 1;
    hurt(
      world,
      world.fighters[1]!,
      world.me,
      "head",
      "L",
      999,
      () => undefined,
    );
    go(0.5);
    expect(guest.world.match!.over).toBe(true);
    host.again();
    go(0.5, { yaw: 0 }, { moveX: 1 });
    expect(again).toHaveBeenCalledOnce();
    expect(guest.world.match!.over).toBe(false);
    expect(world.fighters.every((f) => f.alive && f.kills === 0)).toBe(true);
    const [a, b] = [world.fighters[1]!.body, guest.world.me.body];
    expect(gap(a, b)).toBeLessThan(1);
  });
});

describe("départs", () => {
  it("un bot remplace l'invité parti", () => {
    const { world, host, guest, go } = setup();
    const said: string[] = [];
    host.say = (text) => said.push(text);
    go(0.5);
    guest.play.leave();
    go(3);
    expect(said[0]).toContain("Bob");
    expect(world.fighters[1]!.brain).not.toBeNull();
    expect(gap(world.fighters[1]!.body, ROOM.spawns[1]!)).toBeGreaterThan(0.5);
    expect(host.state).toBe("on");
  });

  it("prévient quand l'hôte part", () => {
    const { host, guest, go } = setup();
    go(0.5);
    host.leave();
    go(0.2);
    expect(guest.play.state).toBe("lost");
  });

  it("attend l'hôte passé en arrière-plan, puis abandonne", () => {
    const { host, guest, air, go } = setup();
    go(0.5);
    host.away(true);
    const wait = (seconds: number) => {
      for (let i = 0; i < seconds / DT; i++) {
        air.advance(DT);
        guest.play.step(still, DT, () => undefined);
      }
    };
    wait(20);
    expect(guest.play.state).toBe("away");
    go(0.3);
    expect(guest.play.state).toBe("on");
    host.away(true);
    wait(62);
    expect(guest.play.state).toBe("lost");
  });

  it("donne à chacun la même armure et les mêmes kits", () => {
    const { world, guest, go } = setup();
    go(0.5);
    const mine = guest.world.me;
    const seen = world.fighters[1]!;
    seen.health = mine.health = 40;
    // (l'invité est posé sur le kit : il le dit à l'hôte par sa position)
    Object.assign(mine.body, { ...guest.world.kits[0]!, vx: 0, vz: 0 });
    go(0.5);
    expect(seen.health).toBeGreaterThan(40);
    expect(mine.health).toBe(seen.health);
    expect(guest.world.kits[0]!.wait).toBeGreaterThan(0);
    Object.assign(mine.body, { ...guest.world.kits[1]!, vx: 0, vz: 0 });
    go(0.5);
    expect(mine.armor).toBe(seen.armor);
    expect(mine.armor).toBeGreaterThan(20);
    world.fighters[0]!.strength = 1;
    hurt(world, seen, world.me, "torso", "L", 20, (event) => {
      applyEvent(guest.world, packEvent(world, event)!);
    });
    expect(seen.armor).toBeGreaterThan(0);
    expect(mine).toMatchObject({ armor: seen.armor, health: seen.health });
  });
});
