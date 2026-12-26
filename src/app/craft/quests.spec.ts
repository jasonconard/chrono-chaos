import type { Blueprint, Place } from "./blueprint";
import { buildRoom } from "./build-room";
import { inspect } from "./check";
import { Lattice } from "./lattice";
import { addPoint, movePoint, removePoint } from "./points";
import { BOUNDS, drillOf, lackIn, withQuest } from "./quests";
import { readBlueprint } from "./read";
import { repairAll } from "./repair";
import { SAMPLES } from "./samples";

const FIELD: Blueprint = {
  ...{ version: 1, name: "Défi", halls: [], arms: [] },
  ground: { x: 0, z: 0, w: 20, d: 20 },
  spawns: [
    { x: 4, z: 10 },
    { x: 16, z: 16 },
  ],
};
const at = (x: number, z: number): Place => ({ x, z });
const drill = (plan: Blueprint) => {
  const lattice = new Lattice(plan);
  return drillOf(plan, lattice, buildRoom(plan, lattice).spawn);
};
const RACE: Blueprint = {
  ...FIELD,
  quest: { kind: "race" },
  marks: [at(12, 10), at(12, 4)],
};

describe("le défi d'une carte", () => {
  it("se relit avec ses anneaux et son temps", () => {
    expect(readBlueprint(RACE)).toMatchObject({
      quest: { kind: "race" },
      marks: [at(12, 10), at(12, 4)],
    });
    const smash: Blueprint = { ...FIELD, quest: { kind: "smash", time: 120 } };
    expect(readBlueprint(smash)?.quest).toEqual({ kind: "smash", time: 120 });
  });

  it("s'en va s'il est inconnu ou abîmé, sans refuser la carte", () => {
    for (const quest of [{ kind: "vol" }, "race", null, 3]) {
      const read = readBlueprint({ ...FIELD, quest, marks: [at(3, 3)] });
      expect(read).not.toBeNull();
      expect(read).not.toHaveProperty("quest");
      expect(read).not.toHaveProperty("marks");
    }
    // (un temps qu'on ne propose pas : celui d'office)
    const odd = readBlueprint({
      ...FIELD,
      quest: { kind: "smash", time: 7 },
    });
    expect(odd?.quest).toEqual({ kind: "smash" });
  });

  it("refuse une carte aux anneaux sans fin", () => {
    const marks = Array.from({ length: 31 }, (_, k) => at(k / 2, 3));
    expect(readBlueprint({ ...RACE, marks })).toBeNull();
  });

  it("change de sorte en gardant la carte, et s'enlève sans trace", () => {
    const range = withQuest(RACE, "range");
    expect(range.quest).toEqual({ kind: "range" });
    // (des anneaux ne font pas des cartons)
    expect(range).not.toHaveProperty("marks");
    expect(withQuest(RACE, "race")).toBe(RACE);
    expect(withQuest(RACE, null)).toEqual(FIELD);
    expect(withQuest(FIELD, null)).toBe(FIELD);
  });
});

describe("les anneaux et les cartons", () => {
  const lattice = new Lattice(FIELD);
  const plan = withQuest(FIELD, "race");

  it("se posent dans l'ordre, se déplacent et s'enlèvent", () => {
    let now = plan;
    for (const [x, z] of [
      [8, 8],
      [12, 8],
      [16, 8],
    ] as const) {
      const done = addPoint(now, lattice, { kind: "mark" }, { x, z, level: 0 });
      expect(done).toHaveProperty("plan");
      now = "plan" in done ? done.plan : now;
    }
    expect(now.marks).toEqual([at(8, 8), at(12, 8), at(16, 8)]);
    const pick = { kind: "mark", at: 1 } as const;
    const moved = movePoint(now, lattice, pick, { x: 12, z: 12, level: 0 });
    expect(moved).toMatchObject({
      plan: { marks: [at(8, 8), at(12, 12), at(16, 8)] },
    });
    expect(removePoint(now, pick).marks).toEqual([at(8, 8), at(16, 8)]);
  });
});

describe("de la carte à l'épreuve", () => {
  it("part du premier départ, tourné vers le premier anneau", () => {
    const race = drill(RACE)!;
    expect(race).toMatchObject({
      kind: "race",
      start: { x: -6, y: 0, z: 0 },
      rings: [
        { x: 2, y: 0, z: 0 },
        { x: 2, y: 0, z: -6 },
      ],
    });
    // (l'est : −x, −z devant quand yaw vaut 0)
    expect(race.start.yaw).toBeCloseTo(-Math.PI / 2);
  });

  it("met les cartons sur leur sol, à l'étage compris", () => {
    const plan: Blueprint = {
      ...withQuest(FIELD, "range"),
      halls: [{ x: 8, z: 4, w: 8, d: 8, dress: "saloon", top: "terrace" }],
      marks: [at(18, 10), { x: 12, z: 8, level: 1 }],
    };
    const range = drill(plan)!;
    expect(range).toMatchObject({
      kind: "range",
      spots: [{ y: 0 }, { y: 3.8 }],
    });
  });

  it("casse tout ce qui se casse sur la carte, où que ce soit", () => {
    expect(drill(withQuest(FIELD, "smash"))).toMatchObject({
      ...{ kind: "smash", extras: [] },
      ...{ min: [-Infinity, -Infinity, -Infinity] },
    });
  });

  it("n'a pas d'épreuve en survie, ni sans défi : c'est la horde", () => {
    expect(drill(withQuest(FIELD, "siege"))).toBeNull();
    expect(drill(FIELD)).toBeNull();
  });
});

describe("ce qui manque à un défi", () => {
  it("compte les anneaux et les cartons", () => {
    expect(lackIn(RACE)).toBeNull();
    expect(lackIn({ ...RACE, marks: [at(3, 3)] })).toBe("marks");
    expect(lackIn(withQuest(FIELD, "range"))).toBe("marks");
    expect(BOUNDS.range.least).toBe(6);
  });

  it("compte ce qui se casse", () => {
    expect(lackIn(withQuest(FIELD, "smash"))).toBe("props");
    const jug = { piece: "cruche", x: 4, z: 4 };
    const things = [jug, { ...jug, x: 5 }, { ...jug, x: 6 }];
    expect(lackIn({ ...withQuest(FIELD, "smash"), things })).toBeNull();
  });

  it("n'a besoin de rien pour la survie, ni quand il n'y a pas de défi", () => {
    expect(lackIn(withQuest(FIELD, "siege"))).toBeNull();
    expect(lackIn(FIELD)).toBeNull();
  });

  it("se dit au contrôle, avec les cartons qu'on ne voit pas", () => {
    const few = inspect(withQuest(FIELD, "range")).faults;
    expect(few).toContainEqual(
      expect.objectContaining({ kind: "marks", have: 0, want: 6 }),
    );
    const plan: Blueprint = {
      ...withQuest(FIELD, "range"),
      halls: [{ x: 8, z: 4, w: 8, d: 12, dress: "saloon" }],
      // (le dernier est derrière la salle)
      marks: [4, 5, 6, 7, 13, 14].map((z) => at(6.5, z)).concat(at(18, 10)),
    };
    const { faults } = inspect(plan);
    expect(faults.filter(({ kind }) => kind === "unseen")).toEqual([
      expect.objectContaining({ pick: { kind: "mark", at: 6 } }),
    ]);
  });

  it("signale un anneau hors d'atteinte, pas un carton perché", () => {
    const halls: Blueprint["halls"] = [
      { x: 8, z: 4, w: 6, d: 6, dress: "saloon", walls: { s: "wall" } },
    ];
    const marks = [at(11, 7), at(3, 3)];
    const lost = (plan: Blueprint) =>
      inspect(plan).faults.filter(({ kind }) => kind === "lost");
    expect(lost({ ...RACE, halls, marks })).toHaveLength(1);
    expect(lost({ ...RACE, halls, marks, quest: { kind: "range" } })).toEqual(
      [],
    );
  });
});

it("« Tout réparer » retire les cartons invisibles, et laisse le reste au joueur", () => {
  const plan: Blueprint = {
    ...withQuest(FIELD, "range"),
    halls: [{ x: 8, z: 4, w: 8, d: 12, dress: "saloon" }],
    marks: [at(18, 10), at(6.5, 5)],
  };
  const { faults } = inspect(repairAll(plan));
  expect(faults.map(({ kind }) => kind)).toContain("marks");
  expect(faults.map(({ kind }) => kind)).not.toContain("unseen");
});

it("les cartes d'avant n'ont pas de défi", () => {
  Object.values(SAMPLES).forEach((plan: Blueprint) => {
    if (!plan.quest) {
      expect(plan.marks).toBeUndefined();
    }
  });
});
