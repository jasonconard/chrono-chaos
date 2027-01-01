import { loadLoadout } from "../game/loadout";
import { goalOf } from "../game/medals";
import { type StealthHud, stealthHud } from "../game/stealth-hud";
import { TRIALS } from "../game/trials";
import { trialOf } from "../game/solo";
import { ARENAS } from "../sim/arenas";
import { ROOM } from "../sim/room";
import { createWorld } from "../sim/world";
import { fallenPage, toastOf, waitPage, wristPage } from "./board";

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

  it("dit la chaleur du canon où l'on est assis", () => {
    const world = createWorld(ROOM, { bots: ["rosa"] });
    expect(wristPage(world, null, { heat: 40 }).lines[0]).toContain("40 %");
    expect(wristPage(world, null, { heat: 100 }).lines[0]).toContain(
      "Surchauffe",
    );
  });

  it("dans une épreuve, montre la médaille à viser, en sept lignes au plus", () => {
    // (une par sorte de partie, dans une salle vide : monter les cartes est trop long)
    const sorts = new Map(
      TRIALS.map((one) => [one.drill ?? one.rules.mode, one]),
    );
    for (const trial of sorts.values()) {
      const world = createWorld(
        trial.rules.mode === "heist" ? ARENAS[trial.map] : ROOM,
        trialOf(trial, loadLoadout(), 1),
      );
      const aim = { medal: "gold" as const, line: goalOf(trial, "gold") };
      const stealth = stealthHud(world);
      const { title, lines } = wristPage(world, null, { aim, stealth });
      expect(lines.length, trial.id).toBeLessThanOrEqual(7);
      expect(lines.join(), trial.id).toContain("Or : ");
      expect(`${title} ${lines.join()}`, trial.id).not.toMatch(
        /Infinity|undefined|NaN/,
      );
    }
  });

  it("sous le regard : l'annonce, puis le geste, puis les gardes", () => {
    const stealth = { news: "ALERTE ! Tous arrivent" } as StealthHud;
    expect(toastOf("Talisman !", { door: "Assommer", stealth })).toBe(
      "Talisman !",
    );
    expect(toastOf(null, { door: "Assommer", stealth })).toContain("assommer");
    // (une porte se devine)
    expect(toastOf(null, { door: "Ouvrir", stealth })).toContain("ALERTE");
    expect(toastOf(null, { door: "Ouvrir" })).toBeNull();
  });
});
