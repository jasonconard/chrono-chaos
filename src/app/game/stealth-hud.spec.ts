import { ARENAS } from "../sim/arenas";
import { give } from "../sim/arsenal";
import { HUSH } from "../sim/stealth";
import { setMood } from "../sim/guard";
import { createWorld } from "../sim/world";
import { stealthHud, stealthTale } from "./stealth-hud";
import { trialOf } from "./solo";
import { HEIST } from "./trials";
import type { Loadout } from "./loadout";
import { DEFAULT_SET } from "../sim/armory";

const loadout: Loadout = {
  ...{ cast: "rosa", set: DEFAULT_SET, map: "town" },
  ...{ made: null, troop: null, mine: null, invented: false },
};
const play = () => createWorld(ARENAS.karaoke, trialOf(HEIST, loadout, 1));

describe("l'infiltration à l'écran", () => {
  it("dit où l'on en est, et ce qu'on a en poche", () => {
    const hud = stealthHud(play())!;
    expect(hud).toMatchObject({
      ...{ worry: "calm", place: "Ruelle nord" },
      ...{ step: 0, steps: 5, cans: 0, room: 2, gun: null, hand: "fists" },
    });
  });

  it("donne un conseil dans la première ruelle, tant qu'on n'a assommé personne", () => {
    const world = play();
    expect(stealthHud(world)!.news).toContain("par derrière");
    world.stealth!.run.knocks = 1;
    expect(stealthHud(world)!.news).toBeNull();
    Object.assign(world.stealth!, {
      stage: 1,
      run: { ...world.stealth!.run, knocks: 0 },
    });
    expect(stealthHud(world)!.news).toBeNull();
  });

  it("compte les balles du pistolet en main, et les canettes en poche", () => {
    const world = play();
    give(world.me, HUSH);
    expect(stealthHud(world)).toMatchObject({ gun: 3, cans: 0, hand: "gun" });
    // (plus de conseil : on a déjà tué)
    world.stealth!.run.kills = 1;
    expect(stealthHud(world)!.news).toBeNull();
  });

  it("annonce le pire de ce que pensent les gardes", () => {
    const world = play();
    const [first, second] = world.watch!.guards;
    setMood(first!, "curious");
    expect(stealthHud(world)!.news).toContain("entendu");
    setMood(first!, "search");
    expect(stealthHud(world)!.news).toBe("Un garde vous cherche");
    setMood(second!, "search");
    expect(stealthHud(world)!.news).toBe("Deux gardes vous cherchent");
    setMood(second!, "alert");
    second!.radio = 0.6;
    expect(stealthHud(world)!.news).toBe("Il va donner l’alerte !");
    second!.radio = 0;
    expect(stealthHud(world)!.news).toBe("ALERTE ! Tous arrivent");
    second!.fighter.alive = false;
    expect(stealthHud(world)!.worry).toBe("search");
  });

  it("dit qu'une caméra vous voit, puis qu'elle a prévenu un garde", () => {
    const world = play();
    const [lens] = world.stealth!.lenses;
    lens!.sees = true;
    expect(stealthHud(world)).toMatchObject({
      ...{ worry: "camera", news: "La caméra vous voit : reculez" },
    });
    lens!.red = 2;
    expect(stealthHud(world)!.news).toBe("La caméra a prévenu un garde");
    // (l'alerte générale passe devant)
    setMood(world.watch!.guards[0]!, "alert");
    expect(stealthHud(world)!.worry).toBe("alert");
  });

  it("à la fin, un titre et le détail de ce qui a coûté", () => {
    const world = play();
    expect(stealthTale(world)!.title).toBe("Fantôme");
    const { run } = world.stealth!;
    Object.assign(run, {
      alarms: 3,
      searches: 2,
      lenses: 1,
      ...{ knocks: 1, kills: 2 },
      doubts: 6,
    });
    world.match!.played = 255;
    const tale = stealthTale(world)!;
    expect(tale.title).toBe("Discret comme un camion");
    expect(tale.costs.map(({ count, lost }) => [count, lost])).toEqual([
      ...[
        ["3", 1200],
        ["2", 200],
      ],
      ["1", 100],
      ...[
        ["3", 0],
        ["4:15", 20],
      ],
    ]);
  });

  it("nul dans une partie ordinaire", () => {
    const world = createWorld(ARENAS.karaoke, { bots: ["bruno"] });
    expect(stealthHud(world)).toBeNull();
    expect(stealthTale(world)).toBeNull();
  });
});
