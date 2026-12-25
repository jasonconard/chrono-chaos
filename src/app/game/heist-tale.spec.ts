import { ARENAS } from "../sim/arenas";
import { MAP_IDS } from "../sim/maps";
import { createWorld } from "../sim/world";
import { heistNews, heistQuest } from "./heist-tale";
import { scoreboard, standings } from "./standings";

const bots = ["cowboy", "rosa", "hana"] as const;
const match = (map: keyof typeof ARENAS = "town") => {
  const world = createWorld(ARENAS[map], {
    ...{ bots, rules: { mode: "heist", bags: 3 } },
  });
  const [ours, theirs] = world.bags;
  const mate = world.fighters.find((f) => f !== world.me && f.camp === 0)!;
  const foe = world.fighters.find((f) => f.camp === 1)!;
  return { world, me: world.me, ours: ours!, theirs: theirs!, mate, foe };
};

describe("le magot à l'écran", () => {
  it("dit toujours quoi faire, avec le butin de la carte", () => {
    const { world, me, ours, theirs, mate, foe } = match();
    expect(heistQuest(world)).toBe("Volez leur sac !");
    Object.assign(theirs, { holder: mate, out: true });
    expect(heistQuest(world)).toBe(`Couvrez ${mate.name} jusque chez nous`);
    Object.assign(ours, { holder: foe, out: true });
    expect(heistQuest(world)).toBe(`${foe.name} emporte notre sac !`);
    theirs.holder = me;
    expect(heistQuest(world)).toBe("Reprenez d'abord notre sac !");
    Object.assign(ours, { holder: null, out: false });
    expect(heistQuest(world)).toBe("À vous de rentrer chez nous !");
    theirs.holder = null;
    expect(heistQuest(world)).toBe("Leur sac est à terre : courez-y !");
    ours.out = true;
    expect(heistQuest(world)).toBe("Notre sac est à terre : courez-y !");
    const said = MAP_IDS.map((id) => heistQuest(match(id).world));
    expect(new Set(said).size).toBe(MAP_IDS.length);
    said.forEach((line) => expect(line.length).toBeLessThan(32));
  });

  it("annonce ce qui arrive, du point de vue de mon camp", () => {
    const { world, me, mate, foe } = match("castle");
    const news = (...args: Parameters<typeof heistNews>) => heistNews(...args);
    expect(news({ type: "grab", who: me, camp: 1 }, world)).toEqual({
      ...{ text: "Vous avez leur coffre : rentrez vite !", good: true },
    });
    expect(news({ type: "grab", who: foe, camp: 0 }, world)).toEqual({
      ...{ text: `${foe.name} vole notre coffre !`, good: false },
    });
    expect(news({ type: "return", who: null, camp: 0 }, world).text).toBe(
      "Notre coffre est de retour",
    );
    expect(news({ type: "bank", who: mate, camp: 0 }, world).good).toBe(true);
    expect(news({ type: "bank", who: foe, camp: 1 }, world)).toEqual({
      ...{ text: `${foe.name} marque pour eux`, good: false },
    });
  });

  it("compte les butins rapportés, camp par camp", () => {
    const { world, me } = match();
    world.tally[0] = 1;
    world.tally[1] = 2;
    me.deeds = 1;
    me.kills = 7;
    expect(scoreboard(world)).toMatchObject({
      ...{ mode: "heist", score: 1, goal: 3, place: 2 },
      ...{ rival: "Eux", rivalScore: 2, quest: "Volez leur sac !" },
    });
    const list = standings(world);
    expect(list[0]!.mine).toBe(false);
    expect(list.find((rank) => rank.me)).toMatchObject({
      ...{ mine: true, deeds: 1, total: 1, kills: 7 },
    });
  });
});
