import { PEOPLE } from "../craft/extras";
import { CASTS, UNDEAD } from "../sim/cast";
import { PRIZES } from "./ligue";

describe("les gens à poser dans une carte", () => {
  it("toute la troupe, sauf ce qui se gagne et les morts-vivants", () => {
    const open = CASTS.filter((id) => !PRIZES.includes(id) && !UNDEAD[id]);
    expect(PEOPLE).toEqual(open);
  });
});
