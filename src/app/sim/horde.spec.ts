import { CAST, CASTS, UNDEAD } from "./cast";
import type { Fighter } from "./fighter";
import { HORDE, arrivals, mutantsIn, remaining, troopsOf } from "./horde";
import { type Look } from "./look";
import { KARAOKE } from "./karaoke";
import { MANOR } from "./manor";
import { HORDE_MAPS } from "./maps";
import { Nav } from "./nav";
import { allied, isOut, livesLeft, settled } from "./score";
import { TOWN } from "./town";
import {
  Persona,
  PlayerInput,
  Rules,
  WorldEvent,
  createWorld,
  hurt,
  restart,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

function setup(rules: Partial<Rules> = {}, count = 9, room = MANOR, seed = 3) {
  const world = createWorld(room, {
    bots: troopsOf(count),
    rules: { mode: "horde", ...rules },
    seed,
  });
  const { me } = world;
  const horde = world.fighters.filter((f) => f !== me);
  const siege = world.siege!;
  const log: WorldEvent[] = [];
  const emit = (event: WorldEvent) => log.push(event);
  const go = (seconds: number) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, still, DT, emit);
    }
  };
  const kill = (who: Fighter, zone: "head" | "torso" = "torso") => {
    who.safe = 0;
    who.health = 1;
    hurt(world, who, me, zone, "R", 500, emit);
  };
  /** Joue jusqu'à la fin de la vague, en abattant tout ce qui arrive */
  const clear = () => {
    const calm = () => log.filter(({ type }) => type === "calm").length;
    const before = calm();
    for (let i = 0; i < 9000 && calm() === before; i++) {
      stepWorld(world, still, DT, emit);
      horde.filter((f) => f.alive).forEach((f) => kill(f));
    }
  };
  me.safe = Infinity;
  return { world, me, horde, siege, log, emit, go, kill, clear };
}

describe("la horde", () => {
  it("n'est là que dans son mode, tous contre le joueur, à mains nues", () => {
    expect(createWorld(MANOR, { bots: ["rosa"] }).siege).toBeNull();
    const { me, horde } = setup();
    expect(horde.every((f) => f.feral && !f.alive)).toBe(true);
    expect(me.feral).toBe(false);
    expect(allied(horde[0]!, horde[1]!)).toBe(true);
    expect(allied(horde[0]!, me)).toBe(false);
    expect(horde.filter((f) => f.undead === "mutant")).toHaveLength(
      mutantsIn(9),
    );
  });

  it("laisse le temps de s'armer, puis sort des tombes", () => {
    const { horde, siege, go, log } = setup();
    go(HORDE.first - 0.5);
    expect(horde.some((f) => f.alive)).toBe(false);
    go(1.5);
    expect(siege.wave).toBe(1);
    const first = horde.find((f) => f.alive)!;
    const graves = MANOR.hordes![0]!.spots;
    const near = Math.min(
      ...graves.map(({ x, z }) =>
        Math.hypot(first.body.x - x, first.body.z - z),
      ),
    );
    expect(near).toBeLessThan(1);
    expect(log.filter(({ type }) => type === "wave")).toHaveLength(1);
  });

  it("envoie des vagues de plus en plus grosses, mutants à partir de la 3", () => {
    const { siege, clear, log } = setup();
    const sizes: number[] = [];
    const mutants: number[] = [];
    for (let n = 1; n <= 5; n++) {
      log.length = 0;
      clear();
      const back = log.flatMap((e) => (e.type === "respawn" ? [e.who] : []));
      sizes.push(back.length);
      mutants.push(back.filter((f) => f.undead === "mutant").length);
    }
    expect(siege.wave).toBe(5);
    expect(sizes).toEqual([6, 8, 10, 12, 14]);
    expect(mutants.slice(0, 2)).toEqual([0, 0]);
    expect(mutants[2]).toBeGreaterThan(0);
    expect(mutants[4]).toBeGreaterThan(mutants[2]!);
  });

  it("souffle 15 s entre deux vagues, et remet soins et armes en place", () => {
    const { world, siege, clear, go, log } = setup();
    world.kits.forEach((kit) => (kit.wait = 500));
    clear();
    expect(siege.resting).toBe(true);
    expect(siege.wait).toBeCloseTo(HORDE.rest, 0);
    expect(HORDE.rest).toBe(15);
    expect(world.kits.every((kit) => kit.wait === 0)).toBe(true);
    expect(log.some(({ type }) => type === "calm")).toBe(true);
    go(14);
    expect(siege.wave).toBe(1);
    go(1.2);
    expect(siege.wave).toBe(2);
  });

  it("compte ceux qui restent, debout ou à venir", () => {
    const { world, siege, horde, go, kill } = setup();
    go(HORDE.first + 3);
    expect(remaining(world)).toBe(6);
    kill(horde.find((f) => f.alive)!);
    expect(remaining(world)).toBe(5);
    expect(siege.resting).toBe(false);
  });

  it("rapporte plus pour une tête, un mutant et une vague finie", () => {
    const { me, siege, horde, go, kill, clear } = setup();
    go(HORDE.first + 3);
    const [a, b] = horde.filter((f) => f.alive);
    kill(a!);
    expect(me.points).toBe(HORDE.points.zombie);
    kill(b!, "head");
    expect(me.points).toBe(2 * HORDE.points.zombie + HORDE.points.head);
    const before = me.points;
    clear();
    expect(siege.resting).toBe(true);
    expect(me.points - before).toBe(
      4 * HORDE.points.zombie + HORDE.points.wave,
    );
  });

  it("griffe de près, sans arme, et jamais entre eux", () => {
    const { me, horde, go, log } = setup();
    go(HORDE.first + 2);
    const one = horde.find((f) => f.alive)!;
    me.safe = 0;
    Object.assign(one.body, { ...me.body, x: me.body.x + 1 });
    go(2);
    const claws = log.flatMap((e) => (e.type === "claw" ? [e] : []));
    expect(claws[0]).toMatchObject({ by: one, who: me });
    expect(me.health).toBeLessThan(100);
    // (un coup toutes les secondes environ, pas à chaque pas)
    expect(claws.length).toBeLessThanOrEqual(3);
    expect(log.some((e) => e.type === "shot" || e.type === "loose")).toBe(
      false,
    );
    expect(horde.every((f) => f.health > 0 || !f.alive)).toBe(true);
  });

  it("les zombies sont lents, les mutants plus rapides et plus solides", () => {
    expect(HORDE.pace.zombie).toBeLessThan(HORDE.pace.mutant);
    // (toujours moins vite qu'un joueur qui court)
    expect(HORDE.pace.mutant).toBeLessThan(1);
    const { horde, clear, go } = setup();
    clear();
    clear();
    go(HORDE.rest + 12);
    const mutant = horde.find((f) => f.alive && f.undead === "mutant")!;
    expect(mutant.health).toBe(HORDE.health.mutant);
  });

  it("ne prend ni soins ni armes, et ne laisse rien à terre", () => {
    const { world, horde, go, kill, log } = setup();
    go(HORDE.first + 2);
    const one = horde.find((f) => f.alive)!;
    const kit = world.kits.find(({ gives }) => gives === "health")!;
    one.health = 40;
    Object.assign(one.body, { x: kit.x, y: kit.y, z: kit.z });
    go(0.1);
    expect(one.health).toBe(40);
    kill(one);
    const loot = log.filter((e) => e.type === "drop" || e.type === "pick");
    expect(loot).toEqual([]);
  });

  it("finit quand le joueur n'a plus de vies, et recommence à zéro", () => {
    const { world, me, siege, horde, go, emit } = setup({ lives: 2 });
    go(HORDE.first + 2);
    for (const left of [1, 0]) {
      me.safe = 0;
      hurt(
        world,
        me,
        horde.find((f) => f.alive)!,
        "torso",
        "R",
        999,
        emit,
      );
      expect(livesLeft(world, me)).toBe(left);
      if (left > 0) {
        go(4);
        expect([me.alive, world.match!.over]).toEqual([true, false]);
      }
    }
    expect(isOut(world, me)).toBe(true);
    expect(settled(world)).toBe(true);
    go(0.1);
    expect(world.match!.over).toBe(true);
    restart(world);
    expect([siege.wave, me.points, siege.resting]).toEqual([0, 0, true]);
    expect(horde.every((f) => !f.alive)).toBe(true);
  });

  it("mène du monde jusqu'au joueur, où qu'il soit", () => {
    for (const spot of [
      { x: 0, y: 0, z: -2.4 },
      { x: -22, y: 3.8, z: -20 },
      { x: 20, y: -3.4, z: -8 },
    ]) {
      const { me, go, log } = setup();
      Object.assign(me.body, spot);
      Object.assign(me, { safe: 0, health: 1e6 });
      const reached = () => log.some((e) => e.type === "claw");
      for (let i = 0; i < 70 && !reached(); i++) {
        go(1);
      }
      expect([spot, reached()]).toEqual([spot, true]);
    }
  });
});

describe("la tête perdue", () => {
  const lost = (undead: boolean, crush = false) => {
    const world = createWorld(TOWN, { bots: ["rosa"] });
    const [me, bot] = world.fighters;
    const log: WorldEvent[] = [];
    const emit = (e: WorldEvent) => log.push(e);
    bot!.undead = undead ? "zombie" : null;
    bot!.safe = 0;
    const cause = crush ? "crush" : null;
    hurt(world, bot!, me!, "head", "R", 999, emit, cause);
    const from = { x: bot!.body.x, z: bot!.body.z };
    const run = (seconds: number) => {
      for (let i = 0; i < seconds / DT; i++) {
        stepWorld(world, still, DT, emit);
      }
    };
    const walked = () => Math.hypot(bot!.body.x - from.x, bot!.body.z - from.z);
    return { bot: bot!, log, run, walked };
  };

  it("la tête saute, et le corps fait quelques pas avant de tomber", () => {
    const { bot, log, run, walked } = lost(true);
    expect(bot.alive).toBe(false);
    expect(bot.headless).toBe(true);
    expect(log.filter(({ type }) => type === "behead")).toHaveLength(1);
    run(HORDE.grope);
    const far = walked();
    expect(far).toBeGreaterThan(0.6);
    run(1);
    expect(walked() - far).toBeLessThan(0.3);
    // (il revient entier)
    run(2);
    expect([bot.alive, bot.headless]).toEqual([true, false]);
  });

  it("seulement les morts-vivants, et d'un vrai tir", () => {
    expect(lost(false).bot.headless).toBe(false);
    expect(lost(true, true).bot.headless).toBe(false);
  });
});

describe("les arrivées", () => {
  it.each([
    { room: MANOR, from: [1, 3, 5] },
    { room: KARAOKE, from: [1, 3, 5, 8] },
  ])("$room.id : de plus en plus, toutes accessibles", ({ room, from }) => {
    expect(HORDE_MAPS).toContain(room.id);
    const gates = room.hordes!;
    expect(gates.map((gate) => gate.from)).toEqual(from);
    const nav = new Nav(room.blocks, room.leap);
    const path: number[] = [];
    for (const { spots } of gates) {
      expect(spots.length).toBeGreaterThan(2);
      for (const spot of spots) {
        expect([spot, nav.walkable(spot.x, spot.z, spot.y)]).toEqual([
          spot,
          true,
        ]);
        expect(nav.path(spot, { x: 0, y: 0, z: 0 }, path)).toBe(true);
      }
    }
  });

  it("sur une grande carte, elle arrive près d'un joueur, jamais sous son nez", () => {
    const gaps = (x: number, y: number, z: number) => {
      const { me, go, log } = setup({}, 9, KARAOKE);
      Object.assign(me.body, { x, y, z });
      const found: number[] = [];
      for (let i = 0; i < (HORDE.first + 6) / DT; i++) {
        log.length = 0;
        go(DT);
        for (const event of log) {
          if (event.type === "respawn" && event.who.feral) {
            const { body } = event.who;
            found.push(Math.hypot(body.x - me.body.x, body.z - me.body.z));
          }
        }
      }
      return found;
    };
    for (const [x, z] of [
      [21, -18],
      [-10, -21],
      [0.3, 0.3],
    ] as const) {
      const all = gaps(x, z === 0.3 ? -0.12 : 0, z);
      expect(all.length).toBeGreaterThan(4);
      expect(Math.max(...all)).toBeLessThan(KARAOKE.within! + 0.5);
      expect(Math.min(...all)).toBeGreaterThan(HORDE.shy - 0.5);
    }
    // (tout en haut, personne n'est assez près : elle vient quand même)
    expect(gaps(6, 10.2, -13.6).length).toBeGreaterThan(4);
  });

  it("ailleurs, les départs de la carte en tiennent lieu", () => {
    expect(arrivals(TOWN)[0]!.spots).toEqual(TOWN.spawns);
  });

  it("la troupe est faite de corps qui existent", () => {
    const troop = troopsOf(9);
    expect(troop).toHaveLength(9);
    expect(troop.every(({ cast }) => cast in CAST)).toBe(true);
    expect(troop.filter(({ undead }) => undead === "mutant")).toHaveLength(2);
  });
});

describe("les morts-vivants de la troupe", () => {
  const dead = CASTS.filter((id) => UNDEAD[id]);

  it("sont sept : cinq zombies et deux mutants, des années 60 et 80", () => {
    const of = (kind: string) => dead.filter((id) => UNDEAD[id] === kind);
    expect(of("zombie")).toHaveLength(5);
    expect(of("mutant")).toHaveLength(2);
    expect(new Set(dead.map((id) => CAST[id].era))).toEqual(
      new Set(["Années 60", "Années 80"]),
    );
  });

  it("forment la horde, chacun avec le corps de son espèce", () => {
    const troops = troopsOf(16);
    for (const { cast, undead, name } of troops) {
      expect(UNDEAD[cast]).toBe(undead);
      // (« Abattu par Père Compost » : chacun son nom)
      expect(name).toBe(CAST[cast].name);
    }
    expect(new Set(troops.map(({ cast }) => cast))).toEqual(new Set(dead));
  });

  it("accueillent les morts-vivants créés, qui passent d'abord, une seule fois", () => {
    const bare: Omit<Look, "pieces"> = {
      ...{ body: "femme", fabrics: {} },
      colors: {
        ...{ peau: "#f6d6c2", cheveux: "#8a3a1c", iris: "#4f9a5a" },
        ...{ levres: "#b8443f", paupieres: "#8a6a9a" },
      },
    };
    const own = (name: string, pieces: Look["pieces"]): Persona => ({
      ...{ name, cast: "victoria" },
      made: { id: name, voice: "ada", look: { ...bare, pieces } },
    });
    const zombie = own("Gertrude", { visage: "visage-recousu" });
    const mutant = own("Hector", { haut: "haut-bras-mutant" });
    const troops = troopsOf(8, [own("Jeanne", {}), zombie, mutant]);
    const names = troops.map(({ name }) => name);
    expect(troops).toHaveLength(8);
    expect(names.filter((name) => name === "Gertrude")).toHaveLength(1);
    expect(troops[0]).toEqual({ ...zombie, undead: "zombie" });
    expect(troops[6]).toEqual({ ...mutant, undead: "mutant" });
    expect(names).not.toContain("Jeanne");
    expect(names).toContain(CAST.suaire.name);
    // (ils ne prennent jamais plus de la moitié des places)
    const crowd = Array.from({ length: 9 }, (_, i) =>
      own(`Zombie ${i}`, { visage: "visage-recousu" }),
    );
    const made = troopsOf(8, crowd).filter((one) => one.made);
    expect(made).toHaveLength(3);
  });

  it("compte Franky Frisson parmi les zombies, même quand ils sont peu", () => {
    const names = troopsOf(7).map(({ name }) => name);
    expect(names).toContain(CAST.frisson.name);
  });

  it("perdent la tête dans les autres modes aussi", () => {
    const world = createWorld(TOWN, { bots: ["canape", "rosa"] });
    const [zombie, living] = world.fighters.filter((f) => f !== world.me);
    for (const who of [zombie!, living!]) {
      who.safe = 0;
      hurt(world, who, world.me, "head", "R", 500, () => undefined);
    }
    expect(zombie).toMatchObject({ undead: "zombie", headless: true });
    expect(living).toMatchObject({ undead: null, headless: false });
  });

  it("prend pour mort-vivant un personnage créé qui en porte les pièces", () => {
    const pieces = {
      ...{ visage: "visage-victoria", yeux: "yeux-vides", nez: "nez-ada" },
      ...{ sourcils: "sourcils-ada", bouche: "bouche-ada", bas: "bas-jupe" },
      ...{ coiffure: "coiffure-carre", haut: "haut-blouson" },
      ...{ jambes: "jambes-nues", chaussures: "chaussures-baskets" },
    };
    const colors = {
      ...{ peau: "#8fa07c", cheveux: "#8a3a1c", iris: "#4f9a5a" },
      ...{ levres: "#b8443f", paupieres: "#8a6a9a" },
    };
    const made = (eyes: string) => ({
      ...{ id: "zoe", voice: "suaire" as const },
      look: {
        ...{ body: "femme" as const, colors, fabrics: {} },
        pieces: { ...pieces, yeux: eyes },
      },
    });
    const persona = { name: "Zoé", cast: "victoria" as const };
    const { fighters } = createWorld(TOWN, {
      humans: [{ ...persona, made: made("yeux-vides") }],
      bots: [
        { ...persona, made: made("yeux-vides") },
        { ...persona, made: made("yeux-ada") },
      ],
    });
    expect(fighters.map(({ undead }) => undead)).toEqual([
      ...["zombie", "zombie", null],
    ]);
  });
});

describe("la horde à plusieurs", () => {
  const people = (count: number, rules: Partial<Rules> = {}) => {
    const humans = ["Ana", "Bob", "Cléo", "Dan"]
      .slice(0, count)
      .map((name) => ({ name, cast: "rosa" as const }));
    const world = createWorld(MANOR, {
      ...{ humans, bots: troopsOf(9), seed: 3 },
      rules: { mode: "horde", friendly: true, lives: 1, ...rules },
    });
    const log: WorldEvent[] = [];
    const emit = (event: WorldEvent) => log.push(event);
    const step = () => stepWorld(world, still, DT, emit);
    const live = world.fighters.filter((f) => !f.feral);
    live.forEach((f) => (f.safe = Infinity));
    const kill = (who: Fighter, by = live[0]!) => {
      Object.assign(who, { safe: 0, health: 1, armor: 0 });
      hurt(world, who, by, "torso", "R", 500, emit);
    };
    const until = (type: WorldEvent["type"]) => {
      const seen = log.length;
      for (let i = 0; i < 15000; i++) {
        step();
        if (log.slice(seen).some((event) => event.type === type)) {
          return;
        }
        world.fighters
          .filter((f) => f.feral && f.alive)
          .forEach((f) => kill(f));
      }
      throw new Error(`rien : ${type}`);
    };
    return { world, live, log, emit, step, kill, until };
  };

  it("met les joueurs du même côté : ils ne se blessent jamais", () => {
    const { world, live, emit } = people(2);
    expect(allied(live[0]!, live[1]!)).toBe(true);
    live[1]!.safe = 0;
    hurt(world, live[1]!, live[0]!, "head", "R", 500, emit);
    expect(live[1]!.health).toBe(100);
  });

  it("envoie plus de monde, et plus vite, quand on est plus nombreux", () => {
    const sizes = [1, 2, 4].map((count) => {
      const { world, until } = people(count);
      until("wave");
      return world.siege!.due.zombie;
    });
    expect(sizes).toEqual([HORDE.size, HORDE.size * 1.5, HORDE.size * 2.5]);
  });

  it("rend une vie à celui qui l'a perdue, à la fin de la vague", () => {
    const { world, live, kill, until, step } = people(2);
    until("wave");
    const zombie = world.fighters.find((f) => f.feral)!;
    kill(live[1]!, zombie);
    expect(isOut(world, live[1]!)).toBe(true);
    for (let i = 0; i < 400; i++) {
      step();
    }
    expect(live[1]!.alive).toBe(false);
    expect(world.match!.over).toBe(false);
    until("calm");
    step();
    step();
    expect(live[1]!.alive).toBe(true);
    // (une seule : pas toutes celles du départ)
    expect(livesLeft(world, live[1]!)).toBe(1);
    expect(live[1]!.deaths).toBe(1);
  });

  it("finit quand tout le monde est à terre, et repart de zéro", () => {
    const { world, live, kill, until, step } = people(2);
    until("wave");
    const zombie = world.fighters.find((f) => f.feral)!;
    kill(live[0]!, zombie);
    step();
    expect(world.match!.over).toBe(false);
    kill(live[1]!, zombie);
    step();
    expect(world.match!.over).toBe(true);
    // (un joueur parti, remplacé par un bot, reste du côté des vivants)
    live[1]!.human = false;
    restart(world);
    expect(live[1]).toMatchObject({ feral: false, alive: true, camp: 0 });
    expect(livesLeft(world, live[1]!)).toBe(1);
  });
});
