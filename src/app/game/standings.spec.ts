import { ROOM } from "../sim/room";
import { createWorld } from "../sim/world";
import { placeOf, standings } from "./standings";

describe("standings", () => {
  it("classe par points, puis par morts", () => {
    const { fighters, me } = createWorld(ROOM, { bots: ["cowboy", "rosa"] });
    Object.assign(me, { kills: 2, deaths: 3 });
    Object.assign(fighters[1]!, { kills: 2, deaths: 1 });
    Object.assign(fighters[2]!, { kills: 5, deaths: 9 });
    const list = standings(fighters, me);
    expect(list.map((r) => r.name)).toEqual(["Rosa", "Le Cow-boy", "Vous"]);
    expect(list[2]!.me).toBe(true);
    expect(list[0]!.cast).toBe("rosa");
  });

  it("donne ma place et l'adversaire à battre, comme au classement final", () => {
    const { fighters, me } = createWorld(ROOM, { bots: ["cowboy", "rosa"] });
    expect(placeOf(fighters, me).place).toBe(1);
    Object.assign(me, { kills: 2, deaths: 3 });
    Object.assign(fighters[1]!, { kills: 2, deaths: 1 });
    Object.assign(fighters[2]!, { kills: 5, deaths: 9 });
    const { place, rival } = placeOf(fighters, me);
    expect([place, rival?.name]).toEqual([3, "Rosa"]);
    me.kills = 6;
    // (devant, on surveille le deuxième)
    expect(placeOf(fighters, me)).toMatchObject({
      ...{ place: 1, rival: { name: "Rosa" } },
    });
  });
});
