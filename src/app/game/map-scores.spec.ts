import type { Blueprint } from "../craft/blueprint";
import { MemoryShelf, type SavedMap } from "./map-shelf";
import {
  challenged,
  noted,
  readScore,
  sayTarget,
  scoreOf,
  scoresOf,
  stampOf,
  targetOf,
} from "./map-scores";

const PLAN: Blueprint = {
  ...{ version: 1, name: "Le Ravin", halls: [], arms: [] },
  ...{ ground: { x: 0, z: 0, w: 20, d: 20 }, spawns: [{ x: 3, z: 3 }] },
  quest: { kind: "race" },
  marks: [
    { x: 5, z: 5 },
    { x: 9, z: 5 },
  ],
};
const MAP: SavedMap = {
  ...{ id: "carte1", name: "Le Ravin", plan: PLAN, photo: "" },
  ...{ touched: 1, before: null },
};
const MAX = { by: "Max", value: 42 };

describe("le score du défi d'une carte", () => {
  it("se note, et ne se bat qu'en faisant mieux", () => {
    expect(scoresOf(MAP)).toEqual({});
    expect(targetOf(MAP)).toBeNull();
    const first = noted(MAP, 50.4);
    expect(first).toMatchObject({ record: true });
    expect(scoresOf(first.map)?.mine).toBe(50.4);
    // (une course se gagne en moins de temps)
    expect(noted(first.map, 51)).toEqual({ map: first.map, record: false });
    expect(noted(first.map, 49).record).toBe(true);
  });

  it("compte les points dans l'autre sens", () => {
    const plan: Blueprint = { ...PLAN, quest: { kind: "range" } };
    const { map } = noted({ ...MAP, plan }, 900);
    expect(noted(map, 800).record).toBe(false);
    expect(noted(map, 1000).record).toBe(true);
  });

  it("ne vaut plus rien dès que la carte change, sauf de nom", () => {
    const { map } = noted(challenged(MAP, MAX), 40);
    const renamed = { ...map, plan: { ...PLAN, name: "Autre" } };
    expect(scoresOf(renamed)).toMatchObject({ mine: 40, rival: MAX });
    const marks = [...PLAN.marks!, { x: 9, z: 9 }];
    const changed: SavedMap = { ...map, plan: { ...PLAN, marks } };
    expect(scoresOf(changed)).toEqual({});
    expect(targetOf(changed)).toBeNull();
    // (un nouveau score repart de rien)
    expect(scoresOf(noted(changed, 60).map)).toEqual({ mine: 60 });
  });

  it("n'existe pas sans défi, ni pour une carte illisible", () => {
    const bare = { ...PLAN };
    delete (bare as { quest?: unknown }).quest;
    expect(scoresOf({ ...MAP, plan: bare })).toBeNull();
    expect(scoresOf({ ...MAP, plan: null })).toBeNull();
    expect(noted({ ...MAP, plan: bare }, 3)).toMatchObject({ record: false });
  });

  it("donne à battre celui d'un autre, puis le sien s'il est meilleur", () => {
    const received = challenged(MAP, MAX);
    expect(targetOf(received)).toEqual(MAX);
    expect(sayTarget(received)).toBe("Battez Max : 0:42,0");
    const slower = noted(received, 45).map;
    expect(targetOf(slower)).toEqual(MAX);
    const faster = noted(received, 40).map;
    expect(targetOf(faster)).toEqual({ by: "", value: 40 });
    expect(sayTarget(faster)).toBe("Votre record : 0:40,0");
    // (Max a fait mieux entre-temps, puis moins bien)
    expect(targetOf(challenged(faster, { by: "Max", value: 38 }))?.by).toBe(
      "Max",
    );
    expect(scoresOf(challenged(received, { by: "Lou", value: 60 }))?.rival) //
      .toEqual(MAX);
  });

  it("part avec la carte, signé", () => {
    expect(scoreOf(MAP, "Zoé")).toBeNull();
    expect(scoreOf(challenged(MAP, MAX), "Zoé")).toEqual(MAX);
    expect(scoreOf(noted(challenged(MAP, MAX), 40).map, "Zoé")).toEqual({
      ...{ by: "Zoé", value: 40 },
    });
  });
});

describe("un score reçu", () => {
  it("se vérifie : signé, possible, et du bon genre", () => {
    expect(readScore({ by: "Max", value: 42 }, PLAN)).toEqual(MAX);
    for (const value of [0, -4, Infinity, NaN, "42", null, 1e9]) {
      expect(readScore({ by: "Max", value }, PLAN)).toBeNull();
    }
    const range: Blueprint = { ...PLAN, quest: { kind: "range" } };
    expect(readScore({ by: "Max", value: 1200 }, range)?.value).toBe(1200);
    expect(readScore({ by: "Max", value: 12.5 }, range)).toBeNull();
    expect(readScore({ by: "  ", value: 42 }, PLAN)?.by).toBe("Quelqu’un");
    expect(readScore({ by: "M".repeat(99), value: 42 }, PLAN)!.by.length) //
      .toBeLessThan(20);
  });
});

it("l'empreinte ne dépend que de la carte", () => {
  expect(stampOf(PLAN)).toBe(stampOf(structuredClone(PLAN)));
  expect(stampOf({ ...PLAN, name: "Autre" })).toBe(stampOf(PLAN));
  expect(stampOf({ ...PLAN, spawns: [] })).not.toBe(stampOf(PLAN));
});

it("le score se garde avec la carte, et se relit", async () => {
  const shelf = new MemoryShelf();
  await shelf.put(noted(challenged(MAP, MAX), 40).map);
  const back = (await shelf.find("carte1"))!;
  expect(scoresOf(back)).toEqual({ mine: 40, rival: MAX });
  const copy = (await shelf.copy("carte1"))!;
  expect(scoresOf(copy)).toEqual({ mine: 40, rival: MAX });
});
