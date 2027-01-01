import { ARENAS } from "../sim/arenas";
import { troopsOf } from "../sim/horde";
import { MAP_IDS, packedBots } from "../sim/maps";
import { STEP } from "../sim/fixed-loop";
import { type GameMode, createWorld, stepWorld } from "../sim/world";
import { DEFAULT_SET } from "../sim/armory";
import type { Look } from "../sim/look";
import { voiceIn } from "../sim/fighter";
import type { Creation } from "./creations";
import type { Loadout } from "./loadout";
import { FIRST_RULES, advised } from "./match-rules";
import { PRIZES } from "./ligue";
import { soloOf, trialOf } from "./solo";
import { TRIALS, findTrial } from "./trials";
import { fitTroop, putTroop } from "./troops";

const STILL = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const loadout: Loadout = {
  ...{ cast: "rosa", set: DEFAULT_SET, map: "town" },
  ...{ made: null, troop: null, mine: null, invented: false },
};
const look: Look = {
  body: "homme",
  pieces: { visage: "visage-a", coiffure: "coiffure-a" },
  colors: {
    ...{ peau: "#f6d6c2", cheveux: "#8a3a1c", iris: "#4f9a5a" },
    ...{ levres: "#b8443f", paupieres: "#8a6a9a" },
  },
  fabrics: {},
};
const own = (id: string): Creation => ({
  ...{ id, name: `Perso ${id}`, voice: "ada", look, portrait: "" },
});

describe("les personnages créés en partie", () => {
  const list = [own("a"), own("b"), own("c")];
  const rules = { ...FIRST_RULES, bots: 4 };
  const troop = (...members: string[]) =>
    putTroop({ id: "t", name: "Les miens", members });
  beforeEach(() => localStorage.clear());
  const play = (more: Partial<Loadout>, bots = 4) =>
    createWorld(
      ARENAS.town,
      soloOf({ ...loadout, ...more }, "town", { ...rules, bots }, 4, list),
    );

  it("donnent au joueur leur corps, leur voix et leur apparence", () => {
    const { me } = play({ made: "b" });
    expect(me).toMatchObject({ name: "Vous", cast: "bruno" });
    expect(me.made).toEqual({ id: "b", voice: "ada", look });
    expect(voiceIn(me)).toBe("ada");
  });

  it("morts-vivants, ils entrent dans la horde ; vivants, non", () => {
    const pieces = { ...look.pieces, visage: "visage-recousu" };
    const dead = { ...own("d"), look: { ...look, pieces } };
    const horde = { ...rules, mode: "horde", bots: 8 } as const;
    const names = (made: string | null) =>
      soloOf({ ...loadout, made }, "manor", horde, 4, [...list, dead])
        .bots!.map((one) => (typeof one === "string" ? one : one.name))
        .filter((name) => name.startsWith("Perso"));
    expect(names(null)).toEqual(["Perso d"]);
    // (pas celui qu'on joue)
    expect(names("d")).toEqual([]);
  });

  it("remplacent des bots, sous leur nom, sans changer leur nombre", () => {
    troop("a", "c", "parti");
    const { fighters } = play({ troop: "t" });
    expect(fighters).toHaveLength(5);
    const guests = fighters.filter(({ made }) => made);
    expect(guests.map(({ name }) => name).sort()).toEqual([
      ...["Perso a", "Perso c"],
    ]);
    expect(guests.every(({ brain, human }) => brain && !human)).toBe(true);
    troop("a", "b", "c");
    expect(play({ troop: "t" }, 2).fighters).toHaveLength(3);
  });

  it("ne jouent pas contre eux-mêmes, et un effacé laisse la place à la troupe", () => {
    troop("a", "b");
    const { fighters } = play({ made: "a", troop: "t" });
    expect(fighters.filter(({ made }) => made?.id === "a")).toHaveLength(1);
    const { me } = play({ made: "parti" });
    expect(me).toMatchObject({ cast: "rosa", made: null });
    expect(voiceIn(me)).toBe("rosa");
  });
});

describe("les adversaires", () => {
  const rivals = (more: Partial<Loadout>, map: "town" | "castle") =>
    soloOf({ ...loadout, ...more }, map, FIRST_RULES, 6).bots;

  it("sont ceux de la carte, tant qu'on n'a pas choisi de troupe", () => {
    for (const map of ["town", "castle"] as const) {
      const { members } = fitTroop(null, map)!;
      const bots = rivals({ cast: "hana" }, map) as string[];
      expect(new Set(bots).size).toBe(FIRST_RULES.bots);
      expect(bots.every((id) => members.includes(id))).toBe(true);
    }
  });

  it("ne comptent jamais le joueur, même tiré au hasard", () => {
    for (let seed = 0; seed < 30; seed++) {
      const { humans, bots } = soloOf(
        { ...loadout, cast: null },
        ...(["town", FIRST_RULES, seed] as const),
      );
      expect(bots).not.toContain(humans![0]!.cast);
    }
  });
});

describe("la balade", () => {
  it("laisse seul dans la carte, sans fin de partie, avec les armes au sol", () => {
    for (const map of MAP_IDS) {
      const world = createWorld(ARENAS[map], soloOf(loadout, map, null, 4));
      expect(world.fighters).toHaveLength(1);
      expect(world.me.cast).toBe("rosa");
      expect(world.match).toBeNull();
      expect(world.targets).toHaveLength(0);
      expect(world.pickups.length).toBeGreaterThan(3);
    }
  });

  it("remet debout après une chute dans le vide", () => {
    const world = createWorld(ARENAS.tower, soloOf(loadout, "tower", null, 4));
    Object.assign(world.me.body, { x: 200, y: -40, z: 0 });
    const seen: string[] = [];
    for (let i = 0; i < 8 / STEP; i++) {
      stepWorld(world, STILL, STEP, ({ type }) => seen.push(type));
    }
    expect(seen).toContain("plunge");
    expect(seen).toContain("respawn");
    expect(world.me.alive).toBe(true);
  });
});

describe("une épreuve", () => {
  beforeEach(() => localStorage.clear());

  it.each(TRIALS.map((trial) => [trial.id, trial] as const))(
    "%s impose tout, sauf le personnage",
    (_, trial) => {
      const world = createWorld(
        ARENAS[trial.map],
        trialOf(trial, { ...loadout, map: "tower" }, 3),
      );
      const { me, fighters, rules } = world;
      expect(me.cast).toBe("rosa");
      // (à Karaoké-chō, les yōkai rares ont leur place en plus)
      const others =
        trial.rules.mode === "horde"
          ? troopsOf(trial.rules.bots, [], trial.map).length
          : trial.rules.bots;
      expect(fighters).toHaveLength(others + 1);
      expect(rules.mode).toBe(trial.rules.mode);
      // (les sept gardes ne sont que trois)
      if (rules.mode !== "horde" && !trial.lineup) {
        expect(new Set(fighters.map((f) => f.cast)).size).toBe(fighters.length);
      }
    },
  );

  it("range chacun dans son camp", () => {
    const tour = findTrial("tournee")!;
    const { fighters } = createWorld(ARENAS.alley, trialOf(tour, loadout, 5));
    for (const { camp, cast } of fighters.slice(1)) {
      expect(camp === 0 ? tour.mates : tour.foes).toContain(cast);
    }
    const late = findTrial("heures-sup")!;
    const office = createWorld(ARENAS.tower, trialOf(late, loadout, 5));
    expect(office.fighters.filter(({ camp }) => camp === 0)).toHaveLength(3);
  });

  it("ne tire pas pour le joueur un personnage à débloquer", () => {
    const { map } = TRIALS[0]!;
    for (let seed = 0; seed < 60; seed++) {
      const any = { ...loadout, cast: null };
      const [mine] = trialOf(TRIALS[0]!, any, seed).humans!;
      expect(PRIZES).not.toContain(mine!.cast);
      const [solo] = soloOf(any, map, FIRST_RULES, seed).humans!;
      expect(PRIZES).not.toContain(solo!.cast);
    }
  });
});

describe("le handicap", () => {
  const mine: Loadout = { ...loadout, handicap: "light" };

  it("suit le joueur dans une partie, jamais les bots", () => {
    const rules = { ...FIRST_RULES, bots: 3 };
    const { fighters } = createWorld(
      ARENAS.town,
      soloOf(mine, "town", rules, 4),
    );
    expect(fighters.map(({ handicap }) => handicap)).toEqual([
      "light",
      ...[null, null, null],
    ]);
  });

  it.each(TRIALS.map((trial) => [trial.id, trial] as const))(
    "ne compte pas dans les épreuves, les médailles se valent : %s",
    (_, trial) => {
      const { me } = createWorld(ARENAS[trial.map], trialOf(trial, mine, 4));
      expect(me.handicap).toBeNull();
    },
  );
});

describe("une carte pleine, au casque", () => {
  it("donne à chacun son point de départ, même en deux camps", () => {
    // (un mode pour chaque façon de placer son monde)
    const modes: GameMode[] = ["solo", "teams", "heist", "escort"];
    for (const map of MAP_IDS) {
      const most = packedBots(map);
      for (const mode of modes) {
        const rules = { ...advised(mode), bots: most };
        const { fighters } = createWorld(
          ARENAS[map],
          soloOf(loadout, map, rules, 4, [], most),
        );
        expect(fighters).toHaveLength(most + 1);
        const places = fighters.map(
          ({ body: { x, y, z } }) => `${x} ${y} ${z}`,
        );
        expect(new Set(places).size, `${map} ${mode}`).toBe(most + 1);
      }
    }
  });
});
