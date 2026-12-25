import type { Blueprint } from "../craft/blueprint";
import { shiftOf } from "../craft/build-room";
import { Lattice } from "../craft/lattice";
import { repairAll } from "../craft/repair";
import { SAMPLES } from "../craft/samples";
import { troopsOf } from "../sim/horde";
import { createWorld, stepWorld } from "../sim/world";
import { craftOf, openCraft } from "./craft";
import { craftRules, crowdOf, lackOf } from "./craft-modes";
import { FIRST_RULES, MODE_NAMES, advised } from "./match-rules";
import type { GameMode } from "../sim/world";

const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const bare = (from: Blueprint): Blueprint => ({
  ...{ ...from, spawns: [], arms: [], kits: undefined },
});
const EMPTY: Blueprint = {
  ...{ version: 1, name: "Rien", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 20, d: 20 },
};

const EVERY = Object.keys(MODE_NAMES) as GameMode[];
const CASTS = [
  ...(["cowboy", "rosa", "rascasse", "noel"] as const),
  ...(["alba", "malo", "otto", "ada"] as const),
];

describe("jouer sur sa carte", () => {
  const plans: Record<string, Blueprint> = {
    "une petite carte sans rien de posé": bare(SAMPLES.petite),
    "un terrain nu": EMPTY,
    "une grande cave sans escalier": {
      ...EMPTY,
      halls: [{ x: 0, z: 0, w: 20, d: 20, level: -1, dress: "cellar" }],
    },
    "une salle fermée, sans terrain": {
      ...EMPTY,
      ground: undefined,
      halls: [{ x: 0, z: 0, w: 8, d: 8, dress: "saloon" }],
    },
  };
  for (const [name, plan] of Object.entries(plans)) {
    it(`${name} : une minute, et personne sous le sol`, () => {
      const { room } = openCraft("essai", plan);
      const world = createWorld(room, {
        bots: ["cowboy", "rosa", "rascasse", "noel", "alba"],
        rules: { ...FIRST_RULES, time: Infinity, goal: 100 },
        seed: 3,
      });
      let low = 0;
      let went = 0;
      const before = world.fighters.map(({ body }) => ({ ...body }));
      for (let i = 0; i < 60 * 60; i++) {
        stepWorld(world, still, 1 / 60, () => undefined);
        for (const { id, body } of world.fighters) {
          low = Math.min(low, body.y);
          const { x, z } = before[id]!;
          went = Math.max(went, Math.hypot(body.x - x, body.z - z));
        }
      }
      expect(low).toBeGreaterThan(-0.05);
      // (et les bots se promènent)
      expect(went).toBeGreaterThan(3);
    }, 60_000);
  }

  it("va avec tous les modes, sans rien de posé", () => {
    for (const mode of EVERY) {
      const { room, plan } = openCraft("essai", EMPTY);
      const world = createWorld(room, {
        bots: ["cowboy", "rosa", "rascasse", "noel", "alba"],
        rules: craftRules(advised(mode), plan),
        seed: 5,
      });
      for (let i = 0; i < 20 * 60; i++) {
        stepWorld(world, still, 1 / 60, () => undefined);
      }
      expect(world.fighters.every(({ body }) => body.y > -0.05)).toBe(true);
    }
  }, 60_000);

  it("complète la carte sans changer celle qu'on lui donne", () => {
    const plan = bare(SAMPLES.petite);
    const copy = structuredClone(plan);
    const craft = openCraft("abc", plan);
    expect(plan).toEqual(copy);
    expect(craft.id).toBe("abc");
    expect(craft.plan.spawns.length).toBeGreaterThanOrEqual(6);
    expect(craftOf(craft.room)).toBe(craft);
  });

  it("suit les règles de l'Arcade, sauf si la carte n'a pas ce que le mode demande", () => {
    const kept = (plan: Blueprint) =>
      EVERY.filter((mode) => craftRules(advised(mode), plan).mode === mode);
    const plain = EVERY.filter(
      (mode) => !["hourglass", "zones", "heist"].includes(mode),
    );
    expect(kept(EMPTY)).toEqual(plain);
    expect(kept(repairAll(EMPTY))).toEqual(EVERY);
    const teams = { ...advised("teams"), bots: 3, lethal: true };
    expect(craftRules(teams, EMPTY)).toEqual(teams);
    const zones = { ...advised("zones"), bots: 4 };
    expect(craftRules(zones, EMPTY)).toEqual({ ...FIRST_RULES, bots: 4 });
    expect(craftRules(null, EMPTY)).toEqual(FIRST_RULES);
  });

  it("dit pourquoi un mode ne va pas", () => {
    const area = (rank: 0 | 1 | 2) => ({ x: 5 + rank, z: 5, rank });
    expect(lackOf(EMPTY, "solo")).toBeNull();
    expect(lackOf(EMPTY, "hourglass")).toBe("Il manque la zone A");
    expect(lackOf(EMPTY, "zones")).toBe("Il manque les trois zones");
    expect(lackOf(EMPTY, "heist")).toBe("Il manque les deux bases");
    const some: Blueprint = {
      ...EMPTY,
      areas: [area(1)],
      bases: [{ x: 5, z: 5, camp: 0 }],
    };
    expect(lackOf(some, "hourglass")).toBe("Il manque la zone A");
    expect(lackOf(some, "zones")).toBe("Il manque deux zones");
    expect(lackOf(some, "heist")).toBe("Il manque une base");
    const more: Blueprint = { ...some, areas: [area(0), area(1)] };
    expect(lackOf(more, "hourglass")).toBeNull();
    expect(lackOf(more, "zones")).toBe("Il manque une zone");
    expect(lackOf({ ...EMPTY, ground: undefined }, "solo")).toBe(
      "La carte est vide",
    );
  });

  it("prend plus de bots sur une grande carte", () => {
    expect(crowdOf(EMPTY)).toBe(7);
    expect(crowdOf(SAMPLES.petite)).toBe(7);
    expect(crowdOf(SAMPLES.moyenne)).toBe(9);
    expect(crowdOf(SAMPLES.grande)).toBe(9);
    // (le sol d'une salle remplace celui du terrain, l'étage s'ajoute)
    const wide = { ...EMPTY, ground: { x: 0, z: 0, w: 30, d: 30 } };
    const hall = { x: 0, z: 0, w: 10, d: 10, dress: "saloon" };
    expect(crowdOf({ ...wide, halls: [hall] })).toBe(7);
    expect(crowdOf({ ...wide, halls: [hall, { ...hall, level: 1 }] })).toBe(9);
    const many = { ...advised("horde"), bots: 9 };
    expect(craftRules(many, EMPTY).bots).toBe(7);
    expect(craftRules(many, SAMPLES.grande).bots).toBe(9);
  });
});

describe("tous les modes, une minute, à neuf", () => {
  for (const id of ["moyenne", "grande"] as const) {
    const full = repairAll(SAMPLES[id]);
    for (const mode of EVERY) {
      it(`${full.name}, ${MODE_NAMES[mode]}`, () => {
        const { room, plan } = openCraft("essai", full);
        const [left, back] = shiftOf(new Lattice(plan));
        const { w, d } = plan.ground!;
        const world = createWorld(room, {
          bots: mode === "horde" ? troopsOf(8) : CASTS,
          rules: {
            ...{ ...craftRules(advised(mode), plan), time: Infinity },
            ...{ goal: 1000, points: 100_000, bags: 1000, lives: 100 },
          },
          seed: 3,
        });
        expect(world.rules.mode).toBe(mode);
        const seen = new Set<string>();
        const held = new Set<number>();
        const went = world.fighters.map(({ body }) => ({ ...body, far: 0 }));
        let outside = 0;
        for (let i = 0; i < 60 * 60; i++) {
          stepWorld(world, still, 1 / 60, ({ type }) => seen.add(type));
          for (const { id: at, body } of world.fighters) {
            const { x, y, z } = body;
            const [i0, j0] = [x - left, z - back];
            const lost = i0 < 0 || j0 < 0 || i0 > w || j0 > d || y < -3.85;
            outside += lost ? 1 : 0;
            const from = went[at]!;
            from.far = Math.max(from.far, Math.hypot(x - from.x, z - from.z));
          }
          world.areas.forEach(({ owner }, k) => owner !== null && held.add(k));
        }
        expect(outside).toBe(0);
        // Chaque bot a bougé, et se tient à un pas d'un chemin
        // (la première vague n'en compte que six)
        const bots = world.fighters.filter(
          ({ human, alive }) => !human && (alive || mode !== "horde"),
        );
        expect(bots.length).toBeGreaterThanOrEqual(6);
        expect(bots.every((one) => went[one.id]!.far > 3)).toBe(true);
        for (const { body } of bots) {
          expect(world.nav.near(body.x, body.y, body.z)).toBeGreaterThan(-1);
        }
        if (mode === "zones") {
          expect(held.size).toBeGreaterThanOrEqual(2);
        }
        if (mode === "hourglass") {
          expect(world.fighters.some(({ points }) => points > 3)).toBe(true);
        }
        if (mode === "heist") {
          expect(seen).toContain("grab");
        }
        if (mode === "horde") {
          expect(seen).toContain("wave");
        }
      }, 60_000);
    }
  }

  it("fait entrer la horde par ses entrées, sinon par les départs", () => {
    const gates = [
      { x: 40, z: 30 },
      { x: 5, z: 30 },
    ];
    const { petite } = SAMPLES;
    const ground = { x: 0, z: 0, w: 46, d: 36 };
    for (const plan of [{ ...petite, ground, gates }, petite]) {
      const craft = openCraft("essai", plan);
      const [dx, dz] = shiftOf(new Lattice(craft.plan));
      const world = createWorld(craft.room, {
        bots: troopsOf(7),
        rules: craftRules(advised("horde"), plan),
        seed: 3,
      });
      const from = "gates" in plan ? gates : craft.plan.spawns;
      let came = 0;
      const up = world.fighters.map(({ alive }) => alive);
      for (let i = 0; i < 20 * 60; i++) {
        stepWorld(world, still, 1 / 60, () => undefined);
        for (const { id, alive, human, body } of world.fighters) {
          if (alive && !up[id] && !human) {
            came++;
            const near = from.map(({ x, z }) =>
              Math.hypot(x + dx - body.x, z + dz - body.z),
            );
            expect(Math.min(...near)).toBeLessThan(1);
          }
          up[id] = alive;
        }
      }
      expect(came).toBeGreaterThanOrEqual(5);
    }
  }, 60_000);
});
