import { ARENAS } from "../sim/arenas";
import { createWorld } from "../sim/world";
import { escortNews, escortQuest } from "./escort-tale";
import { vigour } from "./colossus-tale";
import { scoreboard } from "./standings";

const match = () => {
  const world = createWorld(ARENAS.town, {
    bots: ["cowboy", "rosa", "lenny"],
    rules: { mode: "escort", round: 120 },
  });
  const escort = world.escort!;
  const { me, fighters } = world;
  const [, , lenny, rosa] = [me, ...fighters.slice(1)];
  // (Rosa et Lenny : de quel camp, on s'en assure)
  const ours = fighters.find((f) => f !== me && f.camp === me.camp)!;
  const theirs = fighters.find((f) => f.camp !== me.camp)!;
  const set = (camp: 0 | 1, half: 0 | 1 = 0) => {
    Object.assign(escort, { camp, half, phase: "play" });
    escort.vips[0] = ours;
    escort.vips[1] = theirs;
    fighters.forEach((f) => (f.vip = f === escort.vips[camp]));
    escort.vips[camp].health = 110;
  };
  return { world, escort, me, ours, theirs, set, lenny, rosa };
};

describe("la protection rapprochée à l'écran", () => {
  it("dit ce qu'il faut faire, et la vie du protégé", () => {
    const { world, me, ours, theirs, escort, set } = match();
    set(0);
    expect(escortQuest(world)).toBe(`Protégez ${ours.name} · 50 %`);
    set(1);
    expect(escortQuest(world)).toBe(`Éliminez ${theirs.name} · 50 %`);
    escort.vips[0] = me;
    escort.camp = 0;
    expect(escortQuest(world)).toBe("Vous êtes le protégé : tenez bon !");
    expect(vigour(theirs)).toBe(50);
  });

  it("montre le temps à battre à la seconde manche", () => {
    const { world, ours, theirs, escort, set } = match();
    set(0, 1);
    escort.held[1] = 73.4;
    expect(escortQuest(world)).toBe(
      `À battre 1:13 · Protégez ${ours.name} · 50 %`,
    );
    set(1, 1);
    escort.held[0] = 120;
    escort.spared[0] = 88;
    expect(escortQuest(world)).toBe(
      `À battre 2:00 · Éliminez ${theirs.name} · 50 %`,
    );
  });

  it("compte la manche avant le départ", () => {
    const { world, escort, set, ours } = match();
    set(0);
    Object.assign(escort, { phase: "ready", wait: 2.4 });
    expect(escortQuest(world)).toBe(
      `Manche 1 dans 3 s : protégez ${ours.name}`,
    );
    Object.assign(escort, { phase: "rest", wait: 2.4 });
    expect(escortQuest(world)).toBe("On échange les rôles");
  });

  it("affiche les deux temps et celui de la manche", () => {
    const { world, escort, set } = match();
    set(0, 1);
    escort.held[0] = 61.9;
    escort.held[1] = 73.4;
    escort.left = 40;
    expect(scoreboard(world)).toMatchObject({
      ...{ mode: "escort", score: 61, rivalScore: 73, rival: "Eux" },
      ...{ left: 40, place: 2 },
    });
  });

  it("annonce chaque moment, du bon côté", () => {
    const { world, ours, theirs, set, escort } = match();
    const news = (step: "ready" | "go" | "fell" | "held", who = ours) =>
      escortNews({ type: "round", step, who }, world);
    set(0);
    escort.held[0] = 61;
    escort.held[1] = 45;
    expect(news("go")).toEqual({ text: `Protégez ${ours.name} !`, good: true });
    expect(news("go", theirs).text).toBe(`Éliminez ${theirs.name} !`);
    expect(news("fell")).toEqual({
      ...{ text: `${ours.name} n'a tenu que 1:01`, good: false },
    });
    expect(news("fell", theirs).good).toBe(true);
    expect(news("held")).toEqual({ text: `${ours.name} a tenu !`, good: true });
    expect(news("ready", theirs).text).toBe(
      "Seconde manche : à vous d'attaquer",
    );
  });
});
