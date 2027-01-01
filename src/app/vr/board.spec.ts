import type { Rank } from "../game/standings";
import { ROOM } from "../sim/room";
import { createWorld } from "../sim/world";
import { endPage, fallenPage, wristPage } from "./board";

const rank = (name: string, kills: number, me = false) =>
  ({ name, kills, deaths: 1, me }) as Rank;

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
    expect(fallenPage(world)).toEqual({
      title: `Eu par ${fighters[1]!.name}`,
      lines: ["Retour dans 3 s"],
    });
  });

  it("à la fin, garde les cinq premiers, et soi", () => {
    const ranks = [9, 8, 7, 6, 5, 4].map((n) => rank(`R${n}`, n));
    const { title, lines } = endPage([...ranks, rank("Vous", 1, true)]);
    expect(title).toBe("Partie finie : 7e");
    expect(lines).toHaveLength(7);
    expect(lines[5]).toBe("7. Vous : 1 victime, 1 mort");
    expect(endPage([rank("Vous", 3, true)]).title).toBe("Victoire !");
  });
});
