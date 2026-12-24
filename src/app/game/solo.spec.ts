import { ARENAS } from "../sim/arenas";
import { MAP_IDS } from "../sim/maps";
import { STEP } from "../sim/fixed-loop";
import { createWorld, stepWorld } from "../sim/world";
import { DEFAULT_SET } from "../sim/armory";
import type { Look } from "../sim/look";
import { voiceIn } from "../sim/fighter";
import type { Creation } from "./creations";
import type { Loadout } from "./loadout";
import { FIRST_RULES } from "./match-rules";
import { soloOf } from "./solo";
import { fitTroop, putTroop } from "./troops";

const STILL = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const loadout: Loadout = {
  ...{ cast: "rosa", set: DEFAULT_SET, map: "town" },
  ...{ made: null, troop: null },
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
