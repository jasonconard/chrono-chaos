import { ROOM } from "../sim/room";
import { createWorld } from "../sim/world";
import { fallenPage, waitPage, wristPage } from "./board";

describe("ce qu'on lit dans le casque", () => {
  it("à l'entraînement, compte les cibles", () => {
    expect(wristPage(createWorld(ROOM), null).title).toBe("Cibles : 0");
  });

  it("en partie, montre la vie, les balles et le score", () => {
    const world = createWorld(ROOM, { bots: ["rosa", "goro"] });
    world.me.health = 40;
    world.me.kills = 2;
    const { title, lines } = wristPage(world, null);
    expect(title).toBe("Vie 40");
    expect(lines[0]).toMatch(/^Revolver : \d+, \d+ en réserve$/);
    expect(lines[1]).toMatch(/^Score : 2 sur \d+ \(1er\)$/);
  });

  it("à terre, dit par qui et quand on revient", () => {
    const world = createWorld(ROOM, { bots: ["rosa"] });
    const { me, fighters } = world;
    Object.assign(me, { alive: false, since: 1, killer: fighters[1] });
    expect(fallenPage(world, true)).toEqual({
      title: `Eu par ${fighters[1]!.name}`,
      lines: ["Retour dans 3 s"],
    });
  });

  it("éliminé pour de bon, n'annonce aucun retour", () => {
    const rules = { mode: "survival", lives: 1 } as const;
    const world = createWorld(ROOM, { bots: ["rosa", "goro"], rules });
    Object.assign(world.me, { alive: false, deaths: 1, since: 1 });
    expect(fallenPage(world, true).lines).toContain("A : voir le résultat");
    expect(fallenPage(world, false).lines).toHaveLength(1);
  });

  it("en ligne, dit ce qu'on attend", () => {
    expect(waitPage("waiting")!.title).toBe("On attend les autres");
    expect(waitPage("on")).toBeNull();
    expect(waitPage(null)).toBeNull();
  });
});
