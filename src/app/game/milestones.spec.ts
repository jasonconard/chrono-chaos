import { type Board, Milestones } from "./milestones";

const board: Board = {
  ...{ mode: "solo", goal: 10, score: 0, rival: "Barnabé" },
  ...{ rivalScore: 0, left: 180 },
} as const;

const said = (marks: Milestones, over: Partial<Board>): string | null =>
  marks
    .step({ ...board, ...over })
    ?.map(({ text }) => text)
    .join("") ?? null;

describe("la fin qui approche", () => {
  it("annonce le temps qui reste, une seule fois", () => {
    const marks = new Milestones();
    expect(said(marks, { left: 61 })).toBeNull();
    expect(said(marks, { left: 60 })).toBe("Encore une minute !");
    expect(said(marks, { left: 59 })).toBeNull();
    expect(said(marks, { left: 30 })).toBe("Encore 30 secondes !");
    // (l'heure de l'hôte recule un peu)
    expect(said(marks, { left: 31 })).toBeNull();
    expect(said(marks, { left: 30 })).toBeNull();
    marks.clear();
    expect(said(marks, { left: 180 })).toBeNull();
    expect(said(marks, { left: 30 })).toBe("Encore 30 secondes !");
  });

  it("se tait en arrivant dans une partie déjà avancée, et à la fin", () => {
    const marks = new Milestones();
    expect(said(marks, { left: 20, score: 8 })).toBeNull();
    expect(said(marks, { left: 0, score: 10 })).toBeNull();
  });

  it("annonce les dernières victimes, les siennes ou celles d'un autre", () => {
    const marks = new Milestones();
    expect(said(marks, { score: 6 })).toBeNull();
    expect(said(marks, { score: 7 })).toBe("Encore 3 victimes !");
    expect(said(marks, { score: 7, rivalScore: 9 })).toBe(
      "Barnabé : encore une victime !",
    );
    expect(said(marks, { score: 9, rivalScore: 9 })).toBeNull();
  });

  it("colore l'autre camp, en équipe", () => {
    const marks = new Milestones();
    const teams = { ...board, mode: "teams", rival: "Eux" } as const;
    marks.step({ ...teams, rivalScore: 6 });
    expect(marks.step({ ...teams, rivalScore: 7 })![0]).toEqual({
      ...{ text: "Eux", side: "them" },
    });
  });

  it("laisse le compte à rebours, et ne compte les victimes que là où elles font gagner", () => {
    const marks = new Milestones();
    expect(said(marks, { mode: "countdown", left: 31 })).toBeNull();
    expect(said(marks, { mode: "countdown", left: 30 })).toBeNull();
    const zones = { mode: "zones", goal: 100 } as const;
    expect(said(marks, { ...zones, score: 96 })).toBeNull();
    expect(said(marks, { ...zones, score: 97 })).toBeNull();
  });
});
