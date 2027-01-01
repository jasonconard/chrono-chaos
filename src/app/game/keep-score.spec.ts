import { SAMPLES } from "../craft/samples";
import { withQuest } from "../craft/quests";
import { openCraft } from "./craft";
import { keepScore } from "./keep-score";
import { questOf } from "./map-quests";
import { MemoryShelf } from "./map-shelf";

describe("le score d'un défi, gardé avec sa carte", () => {
  it("retient le meilleur, et oublie ce qui n'est pas un score", async () => {
    const plan = withQuest(SAMPLES.moyenne, "siege");
    const shelf = new MemoryShelf();
    await shelf.put({
      ...{ id: "a", name: "A", plan, photo: "", touched: 0, before: null },
    });
    const quest = questOf(openCraft("a", plan), null)!;
    const note = (score: number) =>
      keepScore(shelf, "a", quest, { won: true, score });
    expect(await note(30)).toEqual({ record: true, best: 30, kept: true });
    expect(await note(12)).toEqual({ record: false, best: 30, kept: true });
    expect(await note(0)).toEqual({ record: false, best: 30, kept: true });
  });
});
