import { CASTS, type CastId, YOKAI, breedOf } from "./cast";
import { revive } from "./fighter";
import { HORDE, noOne, strideOf, troopsOf } from "./horde";
import { KARAOKE } from "./karaoke";
import { BOW, PERKS, PERK_OF, bareOf, debutOf, sunk } from "./perks";
import { neckOf } from "./neck";
import type { Block, Room } from "./room";
import { trace } from "./trace";
import { WorldEvent, createWorld, hurt, stepWorld } from "./world";
import type { Zone } from "./zones";

const DT = 1 / 60;
const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const FLOOR: Block = {
  ...{ look: "plank", min: [-30, -1, -30], max: [30, 0, 30] },
};

/** Une plaine nue, un joueur au milieu, et un seul yōkai à `far` mètres */
function duel(
  cast: CastId,
  far: number,
  wave = 9,
  walls: readonly Block[] = [],
) {
  const spot = { x: 0, y: 0, z: 0, yaw: 0 };
  const room = {
    ...{ id: KARAOKE.id, blocks: [FLOOR, ...walls], targets: [] },
    ...{ spawn: spot, spawns: [spot], pickups: [], kits: [] },
  } as unknown as Room;
  const world = createWorld(room, {
    ...{ bots: [{ name: cast, cast }], rules: { mode: "horde" }, seed: 5 },
  });
  const { me } = world;
  const foe = world.fighters.find((f) => f !== me)!;
  const due = { ...noOne(), personne: 1 };
  Object.assign(world.siege!, { wave, resting: false, wait: 999, due });
  revive(foe, { x: 0, y: 0, z: -far, yaw: Math.PI });
  Object.assign(foe, { safe: 0, health: 1000, since: 5 });
  revive(me, spot);
  me.safe = 0;
  foe.stunt!.wait = 0;
  const log: WorldEvent[] = [];
  const emit = (event: WorldEvent) => log.push(event);
  const go = (seconds: number, each = () => {}) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, still, DT, emit);
      each();
    }
  };
  const count = (type: WorldEvent["type"]) =>
    log.filter((event) => event.type === type).length;
  const hit = (zone: Zone = "torso", force = 5) =>
    hurt(world, foe, me, zone, "R", force, emit);
  return { world, me, foe, log, go, count, hit };
}

/** Une vraie Horde à Karaoké-chō : qui arrive, vague après vague */
function waves(upto: number) {
  const world = createWorld(KARAOKE, {
    ...{ bots: troopsOf(9, [], "karaoke"), rules: { mode: "horde" } },
    seed: 11,
  });
  const { me, siege } = world;
  const all: { cast: CastId; at: number; x: number; z: number }[][] = [];
  let now = 0;
  while (siege!.wave < upto || !siege!.resting) {
    now += DT;
    Object.assign(me, { health: 100, safe: 1 });
    stepWorld(world, still, DT, (event) => {
      if (event.type === "wave") {
        all.push([]);
      } else if (event.type === "respawn" && event.who.feral) {
        const { cast, body } = event.who;
        all.at(-1)!.push({ cast, at: now, x: body.x, z: body.z });
      }
    });
    for (const who of world.fighters) {
      if (who.feral && who.alive && who.since > 1.3) {
        hurt(world, who, me, "torso", "R", 9999, () => undefined);
      }
    }
  }
  return all;
}

describe("la troupe des yōkai", () => {
  it("se choisit comme les autres, et garde sa race", () => {
    expect(CASTS.filter((id) => id in YOKAI)).toHaveLength(6);
    expect(breedOf({ cast: "personne", made: null, undead: null })).toBe(
      "personne",
    );
    expect(breedOf({ cast: "suaire", made: null, undead: "zombie" })).toBe(
      "zombie",
    );
  });

  it("remplace les morts-vivants à Karaoké-chō, et là seulement", () => {
    const casts = troopsOf(9, [], "karaoke").map(({ cast }) => cast);
    expect(casts.filter((one) => one === "pepin")).toHaveLength(3);
    expect(casts.filter((one) => one === "personne")).toHaveLength(4);
    expect(casts.filter((one) => one === "glouglou")).toHaveLength(1);
    expect(casts.filter((one) => one === "etirette")).toHaveLength(1);
    expect(casts.filter((one) => one === "rancune")).toHaveLength(2);
    expect(casts.filter((one) => one === "filandre")).toHaveLength(1);
    expect(troopsOf(9, [], "manor").some(({ cast }) => cast in YOKAI)).toBe(
      false,
    );
    // (même à sept, de quoi faire un groupe entier)
    const seven = troopsOf(7, [], "karaoke").map(({ cast }) => cast);
    expect(seven.filter((one) => one === "pepin")).toHaveLength(3);
    expect(seven).toHaveLength(12);
    expect(troopsOf(9)).toEqual(troopsOf(9, [], "manor"));
  });

  it("les parapluies viennent dès la vague 2, par groupes de trois", () => {
    const all = waves(4);
    expect(all.map((one) => one.length)).toEqual([6, 8, 10, 12]);
    const trios = all.map((one) => one.filter(({ cast }) => cast === "pepin"));
    expect(trios.map((one) => one.length)).toEqual([0, 3, 3, 6]);
    const [a, , c] = trios[1]!;
    expect(c!.at - a!.at).toBeLessThan(1);
    expect(Math.hypot(c!.x - a!.x, c!.z - a!.z)).toBeLessThan(25);
  });

  it("ne perdent pas la tête", () => {
    const { world, foe, me, log } = duel("personne", 9);
    foe.health = 1;
    hurt(world, foe, me, "head", "R", 50, (event) => log.push(event));
    expect(foe.alive).toBe(false);
    expect(foe.headless).toBe(false);
  });
});

describe("Monsieur Personne", () => {
  it("rentre du travail, puis s'essuie le visage à 6 m et accourt", () => {
    const { world, foe, go, log, count } = duel("personne", 9);
    expect(PERK_OF.personne).toBe("wipe");
    const calm = strideOf(world, foe);
    go(0.5);
    expect(count("stunt")).toBe(0);
    expect(bareOf(foe)).toBe(false);
    go(2, () => undefined);
    const gap = PERKS.wipe.far;
    expect(log.find(({ type }) => type === "stunt")).toMatchObject({
      perk: "wipe",
    });
    expect(Math.abs(foe.body.z)).toBeLessThan(gap + 0.1);
    go(PERKS.wipe.length);
    expect(bareOf(foe)).toBe(true);
    expect(strideOf(world, foe)).toBeGreaterThan(calm * 1.7);
  });

  it("ne bouge pas pendant qu'il s'essuie : c'est le moment de tirer", () => {
    const { foe, go } = duel("personne", 5);
    go(0.2);
    const from = foe.body.z;
    go(PERKS.wipe.windup - 0.3);
    expect(Math.abs(foe.body.z - from)).toBeLessThan(0.1);
    // (ni ne sautille, comme un bot qui se croit coincé)
    let top = 0;
    go(0.7, () => (top = Math.max(top, foe.body.y)));
    expect(top).toBeLessThan(0.02);
  });

  it("touché avant la fin, il doit recommencer ; après, c'est trop tard", () => {
    const { foe, go, hit, count } = duel("personne", 5);
    go(0.4);
    hit();
    go(0.1);
    expect(foe.stunt!.since).toBeNull();
    expect(bareOf(foe)).toBe(false);
    go(3);
    expect(count("stunt")).toBe(2);
    expect(bareOf(foe)).toBe(true);
    go(6);
    expect(count("stunt")).toBe(2);
  });

  it("le fait dès la première vague, même en facile", () => {
    expect(debutOf("wipe", "easy")).toBe(1);
    expect(debutOf("leap", "normal")).toBe(2);
  });
});

describe("Pépin", () => {
  it("se replie sur place, puis bondit sur sa proie et la mord une fois", () => {
    const { me, foe, go, log, count } = duel("pepin", 5);
    const full = me.health;
    go(0.1);
    expect(log[0]).toMatchObject({ type: "stunt", perk: "leap" });
    const from = foe.body.z;
    go(PERKS.leap.windup - 0.2);
    expect(Math.abs(foe.body.z - from)).toBeLessThan(0.3);
    expect(sunk(foe)).toBeGreaterThan(0.2);
    let top = 0;
    go(PERKS.leap.flight + 0.2, () => (top = Math.max(top, foe.body.y)));
    expect(top).toBeGreaterThan(0.6);
    expect(count("claw")).toBe(1);
    expect(me.health).toBeLessThan(full);
    expect(foe.body.y).toBeCloseTo(0);
    // (devant lui, pas sur lui)
    const gap = Math.hypot(foe.body.x - me.body.x, foe.body.z - me.body.z);
    expect(gap).toBeGreaterThan(0.9);
  });

  it("bondit tout droit : un pas de côté l'évite", () => {
    const { me, go, count } = duel("pepin", 5);
    const full = me.health;
    go(PERKS.leap.windup + 0.1);
    me.body.x = 2.2;
    go(PERKS.leap.flight + 0.1);
    expect(count("claw")).toBe(0);
    expect(me.health).toBe(full);
  });

  it("fauché en plein saut, il ne mord pas", () => {
    const { go, hit, count } = duel("pepin", 5);
    go(PERKS.leap.windup + 0.15);
    hit();
    go(PERKS.leap.flight);
    expect(count("claw")).toBe(0);
  });

  it("est bien plus fragile que la foule", () => {
    expect(HORDE.health.pepin).toBeLessThan(HORDE.health.personne * 0.6);
  });
});

describe("Maître Glouglou", () => {
  it("vient dès la vague 3, seul au début", () => {
    const all = waves(5).map((one) =>
      one.filter(({ cast }) => cast === "glouglou"),
    );
    expect(all.map((one) => one.length)).toEqual([0, 0, 1, 1, 2]);
  });

  it("s'arrête, puis crache de l'eau en cloche là où l'on se tient", () => {
    const { me, foe, go, log, count } = duel("glouglou", 8);
    const full = me.health;
    go(0.2);
    expect(log[0]).toMatchObject({ type: "stunt", perk: "spout" });
    const from = foe.body.z;
    go(PERKS.spout.windup - 0.3);
    expect(count("spit")).toBe(0);
    expect(Math.abs(foe.body.z - from)).toBeLessThan(0.2);
    go(1.8);
    expect(count("spit")).toBe(1);
    expect(log.find(({ type }) => type === "splat")).toBeDefined();
    expect(me.health).toBeLessThan(full);
  });

  it("encaisse sous sa carapace, jusqu'à ce qu'on vide sa coupelle", () => {
    const { world, me, foe, hit, count } = duel("glouglou", 8);
    const cost = (zone: Zone = "torso") => {
      const { health } = foe;
      hit(zone, 20);
      return health - foe.health;
    };
    const usual = cost();
    expect(foe.gag).toBeNull();
    const calm = strideOf(world, foe);
    cost("head");
    expect(count("drain")).toBe(1);
    expect(foe.stunt!.dry).toBe(true);
    expect(foe.gag).not.toBeNull();
    expect(cost()).toBeCloseTo(usual * PERKS.spout.frail);
    expect(strideOf(world, foe)).toBeLessThan(calm);
    cost("head");
    expect(count("drain")).toBe(1);
    // (de dos, c'est la carapace qu'on touche)
    foe.stunt!.dry = false;
    me.body.z = -20;
    expect(cost()).toBeCloseTo(usual * PERKS.spout.shell);
  });

  it("à sec, il ne crache plus", () => {
    const { foe, go, count } = duel("glouglou", 8);
    foe.stunt!.dry = true;
    go(1.5);
    expect(count("stunt")).toBe(0);
  });

  it("rend son salut à qui s'accroupit face à lui, et renverse son eau", () => {
    const { me, foe, go, count } = duel("glouglou", 5);
    me.body.stance.mode = "crouch";
    me.body.stance.latched = true;
    go(BOW.hold + 0.1);
    expect(count("bow")).toBe(1);
    expect(count("stunt")).toBe(0);
    expect(foe.stunt!.dry).toBe(false);
    go(BOW.spill);
    expect(foe.stunt!.dry).toBe(true);
    expect(count("drain")).toBe(1);
    expect(me.health).toBe(100);
  });

  it("ne salue pas quelqu'un debout, ni quelqu'un qui lui tourne le dos", () => {
    const upright = duel("glouglou", 5);
    upright.go(1);
    expect(upright.count("bow")).toBe(0);
    const { me, foe, go, count } = duel("glouglou", 5);
    Object.assign(me.body.stance, { mode: "crouch", latched: true });
    Object.assign(foe.body, { z: 5, yaw: 0 });
    go(1);
    expect(count("bow")).toBe(0);
    expect(count("stunt")).toBe(1);
  });
});

describe("Madame Étirette", () => {
  const { windup, lunge, length } = PERKS.stretch;

  it("vient dès la vague 5, et reste rare", () => {
    const all = waves(5).map((one) =>
      one.filter(({ cast }) => cast === "etirette"),
    );
    expect(all.map((one) => one.length)).toEqual([0, 0, 0, 0, 1]);
  });

  it("dresse son cou, puis mord une fois, de loin", () => {
    const { me, foe, log, go, count } = duel("etirette", 4.5);
    const full = me.health;
    go(0.05);
    expect(log[0]).toMatchObject({ type: "stunt", perk: "stretch" });
    go(windup - 0.15);
    expect(neckOf(foe)!.at(-1)!.y).toBeGreaterThan(2);
    expect(me.health).toBe(full);
    go(lunge + 0.2);
    expect(count("claw")).toBe(1);
    expect(me.health).toBeLessThan(full);
    // (elle, elle n'a pas bougé)
    expect(Math.abs(foe.body.z)).toBeGreaterThan(4);
    go(length);
    expect(count("claw")).toBe(1);
  });

  it("un pas de côté l'évite", () => {
    const { me, go, count } = duel("etirette", 4.5);
    go(windup + 0.1);
    me.body.x = 1.3;
    go(length - windup);
    expect(count("claw")).toBe(0);
  });

  it("mord par-dessus un abri bas, pas à travers un mur", () => {
    const wall = (high: number): Block => ({
      ...{ look: "plank", min: [-6, 0, -2.2], max: [6, high, -1.8] },
    });
    const low = duel("etirette", 4.5, 9, [wall(1.2)]);
    low.me.body.stance.mode = "crouch";
    low.me.body.stance.latched = true;
    low.go(windup + lunge + 0.2);
    expect(low.count("claw")).toBe(1);
    const tall = duel("etirette", 4.5, 9, [wall(5)]);
    tall.go(windup + lunge + 0.2);
    expect(tall.count("stunt")).toBe(0);
  });

  it("son cou se touche là où on le voit, et elle en reste sonnée", () => {
    const { world, me, foe, go, count } = duel("etirette", 4.5);
    go(windup + lunge);
    const neck = neckOf(foe)!;
    const { x, y, z } = neck[4]!;
    const ray = { x: x + 3, y, z, dx: -1, dy: 0, dz: 0 };
    const seen = trace(world, me, ray, 20)!;
    expect(seen).toMatchObject({ fighter: foe, zone: "head" });
    expect(seen.x).toBeCloseTo(x, 0);
    hurt(world, foe, me, "head", "R", 5, () => undefined);
    expect(foe.stunt!.daze).toBe(0);
    expect(foe.stunt!.since).toBeNull();
    expect(strideOf(world, foe)).toBe(0);
    const before = count("claw");
    go(PERKS.stretch.daze - 0.2);
    expect(count("claw")).toBe(before);
    expect(foe.stunt!.daze).not.toBeNull();
    go(0.4);
    expect(foe.stunt!.daze).toBeNull();
    expect(neckOf(foe)).toBeNull();
  });

  it("touchée au corps pendant qu'il se tend, elle continue", () => {
    const { foe, go, hit } = duel("etirette", 4.5);
    go(windup / 2);
    hit("torso");
    go(0.05);
    expect(foe.stunt!.since).not.toBeNull();
  });
});

describe("les deux plus fortes", () => {
  it("se relaient dès la vague 8, puis viennent ensemble dès la 12", () => {
    const all = waves(13);
    const [rancune, filandre] = (["rancune", "filandre"] as const).map((one) =>
      all.map((wave) => wave.filter(({ cast }) => cast === one).length > 0),
    ) as [boolean[], boolean[]];
    const from8 = (list: boolean[]) => list.slice(7);
    expect(rancune.slice(0, 7)).not.toContain(true);
    expect(filandre.slice(0, 7)).not.toContain(true);
    expect(from8(rancune)).toEqual([true, false, true, false, true, true]);
    expect(from8(filandre)).toEqual([false, true, false, true, true, true]);
  });
});
