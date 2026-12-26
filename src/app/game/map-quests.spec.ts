import { SAMPLES } from "../craft/samples";
import type { Blueprint } from "../craft/blueprint";
import { withQuest } from "../craft/quests";
import { command } from "../sim/world";
import { createWorld, stepWorld } from "../sim/world";
import { openCraft } from "./craft";
import { loadLoadout } from "./loadout";
import { questOf, questWorld } from "./map-quests";
import { aimAt, goalOf, judge, outcomeOf } from "./medals";

const FIELD: Blueprint = {
  ...{ version: 1, name: "Défi", halls: [], arms: [] },
  ground: { x: 0, z: 0, w: 24, d: 24 },
  spawns: [{ x: 4, z: 12 }],
};
const RACE: Blueprint = {
  ...FIELD,
  quest: { kind: "race" },
  marks: [
    { x: 10, z: 12 },
    { x: 16, z: 12 },
  ],
};
const MAX = { by: "Max", value: 42 };
const open = (plan: Blueprint) => openCraft("carte1", plan);

describe("le défi d'une carte, prêt à jouer", () => {
  it("n'existe pas tant qu'il lui manque quelque chose", () => {
    expect(questOf(open(FIELD), null)).toBeNull();
    expect(questOf(open({ ...RACE, marks: [] }), null)).toBeNull();
    expect(questOf(open(RACE), null)).toMatchObject({ kind: "race" });
  });

  it("impose les armes de la carte et le niveau, pas le personnage", () => {
    const plan: Blueprint = { ...RACE, mood: { arms: "tower" } };
    const quest = questOf(open(plan), null)!;
    expect(quest.set[0]).toBe("nine");
    expect(quest.level).toBe("normal");
    expect(quest.rules.bots).toBe(0);
  });

  it("juge d'après le score à battre", () => {
    const quest = questOf(open(RACE), MAX)!;
    const at = (score: number, won = true) => judge(quest, { won, score });
    expect(at(41.9)).toBe("gold");
    expect(at(42)).toBe("silver");
    expect(at(52)).toBe("silver");
    expect(at(53)).toBe("bronze");
    expect(at(10, false)).toBeNull();
    // (la médaille secrète ne se gagne pas ici)
    expect(at(1)).toBe("gold");
    expect(goalOf(quest, "gold")).toBe("Battre Max : 0:42,0");
    expect(aimAt(quest, 10)).toBe("gold");
    expect(aimAt(quest, 45)).toBe("silver");
  });

  it("juge des points et une survie dans l'autre sens", () => {
    const plan = withQuest(FIELD, "siege");
    const quest = questOf(open(plan), { by: "Lou", value: 100 })!;
    const at = (score: number) => judge(quest, { won: false, score });
    expect([at(100.1), at(100), at(80), at(79), at(50), at(49)]).toEqual([
      ...["gold", "silver", "silver", "bronze", "bronze", null],
    ]);
  });

  it("n'a pas de médaille sans score à battre", () => {
    const quest = questOf(open(RACE), null)!;
    expect(judge(quest, { won: true, score: 1 })).toBeNull();
    expect(aimAt(quest, 1)).toBeNull();
  });
});

describe("la partie", () => {
  const play = (plan: Blueprint) => {
    const craft = open(plan);
    const quest = questOf(craft, null)!;
    return {
      quest,
      world: createWorld(craft.room, questWorld(quest, loadLoadout(), 7)),
    };
  };

  it("se court d'anneau en anneau", () => {
    const { world, quest } = play(RACE);
    expect(world.drill?.rings).toHaveLength(2);
    expect(world.fighters).toHaveLength(1);
    // (le chrono monte : on ne court contre aucune limite)
    expect(world.match!.left).toBe(Infinity);
    const ahead = { ...command(), yaw: world.me.body.yaw, moveY: 1 };
    for (let k = 0; k < 60 * 12 && !world.match!.over; k++) {
      stepWorld(world, ahead, 1 / 60, () => undefined);
    }
    expect(world.match!.over).toBe(true);
    const { won, score } = outcomeOf(world, quest.measure);
    expect(won).toBe(true);
    expect(score).toBeGreaterThan(1);
    expect(score).toBeLessThan(8);
  });

  it("se survit avec une seule vie, contre la horde", () => {
    const { world, quest } = play(withQuest(FIELD, "siege"));
    expect(world.siege).not.toBeNull();
    expect(world.match!.left).toBe(Infinity);
    expect(world.drill).toBeNull();
    let steps = 0;
    while (!world.match!.over && steps++ < 60 * 240) {
      stepWorld(world, command(), 1 / 60, () => undefined);
    }
    expect(world.match!.over).toBe(true);
    const { score } = outcomeOf(world, quest.measure);
    expect(score).toBeCloseTo(steps / 60, 0);
  });

  it("casse ce que la carte a de cassable, dans le temps choisi", () => {
    const things = [4, 5, 6, 7].map((x) => ({ piece: "bouteille", x, z: 6 }));
    const quest = { kind: "smash", time: 120 } as const;
    const { world } = play({ ...FIELD, things, quest });
    expect(world.drill?.aims).toHaveLength(4);
    expect(world.match!.left).toBe(120);
  });

  it("montre les cartons du stand pendant une minute", () => {
    const marks = [6, 8, 10, 12, 14, 16].map((z) => ({ x: 18, z }));
    const { world } = play({ ...FIELD, marks, quest: { kind: "range" } });
    expect(world.targets).toHaveLength(6);
    expect(world.match!.left).toBe(60);
  });
});

it("les cartes d'essai ordinaires n'ont pas de défi", () => {
  expect(questOf(open(SAMPLES.petite), null)).toBeNull();
});
