import { ARENAS } from "../sim/arenas";
import { GIANT } from "../sim/colossus";
import { createWorld } from "../sim/world";
import { colossusNews, colossusQuest, vigour } from "./colossus-tale";
import { scoreboard, standings } from "./standings";

const match = () => {
  const world = createWorld(ARENAS.town, {
    ...{ bots: ["cowboy", "rosa"], rules: { mode: "colossus", points: 60 } },
  });
  return { world, me: world.me, rosa: world.fighters[2]! };
};
const crown = (world: ReturnType<typeof match>["world"], who = world.me) => {
  Object.assign(who, { giant: true, health: GIANT.health });
  world.reign!.who = who;
};

describe("le Colosse à l'écran", () => {
  it("dit qui abattre, et ce qu'il lui reste", () => {
    const { world, rosa } = match();
    expect(colossusQuest(world)).toBe("Le Colosse arrive dans 6 s");
    crown(world, rosa);
    expect(colossusQuest(world)).toBe("Abattez Rosa, le Colosse ! 100 %");
    rosa.health = GIANT.health * 0.42;
    expect(colossusQuest(world)).toBe("Abattez Rosa, le Colosse ! 45 %");
  });

  it("dit quoi faire quand c'est moi, avec ma vie en pour cent", () => {
    const { world, me } = match();
    expect(vigour(me)).toBe(100);
    crown(world);
    expect(colossusQuest(world)).toBe("Vous êtes le Colosse : tenez bon !");
    me.health = GIANT.health / 2;
    expect(vigour(me)).toBe(50);
  });

  it("annonce son arrivée, et qui l'a abattu", () => {
    const { world, me, rosa } = match();
    const news = (who = me, from: typeof me | null = null) =>
      colossusNews({ type: "crown", who, from }, world);
    expect(news()).toBe("Vous êtes le Colosse !");
    expect(news(rosa)).toBe("Rosa devient le Colosse !");
    expect(news(rosa, me)).toBe("Rosa vous a abattu et prend votre place !");
    expect(news(me, rosa)).toBe("Vous avez abattu Rosa : à vous de régner !");
    expect(news(rosa, world.fighters[1])).toBe(
      "Rosa abat Le Cow-boy et devient le Colosse !",
    );
  });

  it("compte les points de règne, chacun pour soi", () => {
    const { world, me, rosa } = match();
    me.points = 12.8;
    rosa.points = 31;
    expect(scoreboard(world)).toMatchObject({
      ...{ mode: "colossus", score: 12, goal: 60, place: 2 },
      ...{ rival: "Rosa", rivalScore: 31 },
    });
    expect(standings(world)[0]).toMatchObject({ points: 31, mine: null });
  });
});
