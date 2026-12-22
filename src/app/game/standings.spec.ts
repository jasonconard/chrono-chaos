import { ROOM } from "../sim/room";
import { createWorld } from "../sim/world";
import { standings } from "./standings";

describe("standings", () => {
  it("classe par points, puis par morts", () => {
    const { fighters, me } = createWorld(ROOM, { bots: ["cowboy", "rosa"] });
    Object.assign(me, { kills: 2, deaths: 3 });
    Object.assign(fighters[1]!, { kills: 2, deaths: 1 });
    Object.assign(fighters[2]!, { kills: 5, deaths: 9 });
    const list = standings(fighters, me);
    expect(list.map((r) => r.name)).toEqual(["Rosa", "Le Cow-boy", "Vous"]);
    expect(list[2]!.me).toBe(true);
  });
});
