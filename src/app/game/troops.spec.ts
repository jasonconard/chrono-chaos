import { CAST, CASTS, UNDEAD } from "../sim/cast";
import { MAP_IDS } from "../sim/maps";
import {
  ANYONE,
  MOST_MEMBERS,
  MOST_TROOPS,
  READY,
  Troop,
  drawTroop,
  dropTroop,
  fitTroop,
  loadTroops,
  putTroop,
  troopView,
} from "./troops";

const mine = (id: string, members: readonly string[]): Troop => ({
  ...{ id, name: `Troupe ${id}`, members },
});
const zoe = { id: "zoe1" };

beforeEach(() => localStorage.clear());

describe("les troupes toutes faites", () => {
  it("ont assez de monde, sans doublon, et une par carte", () => {
    for (const { members } of READY) {
      expect(members.length).toBeGreaterThanOrEqual(7);
      expect(new Set(members).size).toBe(members.length);
      expect(members.every((id) => id in CAST)).toBe(true);
    }
    for (const map of MAP_IDS) {
      expect(fitTroop(null, map)?.id).toBe(map);
    }
  });

  it("donnent une place à tout le monde", () => {
    const seen = new Set(READY.flatMap(({ members }) => members));
    expect(CASTS.filter((id) => !seen.has(id))).toEqual([]);
  });
});

describe("Basse-cour et Cie", () => {
  const wild = [
    ...(["barbotin", "cabriole", "thermidor"] as const),
    ...(["piquant", "ramier", "cagouille"] as const),
    ...(["hortense", "coprin"] as const),
  ];

  it("réunit les huit, et l'insecte géant", () => {
    const { members, name } = fitTroop("bassecour", "town")!;
    expect(name).toBe("Basse-cour et Cie");
    expect(members).toEqual([...wild, "xzirr"]);
  });

  it("prête son cactus à la ville et son pigeon à la ruelle", () => {
    expect(fitTroop(null, "town")!.members).toContain("piquant");
    expect(fitTroop(null, "alley")!.members).toContain("ramier");
    for (const { members } of READY) {
      expect(members.length).toBeLessThanOrEqual(MOST_MEMBERS);
    }
  });
});

describe("Pièces et main-d'œuvre", () => {
  it("réunit les cinq robots, et celles qui les réparent", () => {
    const { members, name } = fitTroop("robots", "town")!;
    expect(name).toBe("Pièces et main-d’œuvre");
    expect(members).toEqual([
      ...(["brutus", "firmin", "toner", "soupape", "planton"] as const),
      ...(["ophelia", "juno", "broutille"] as const),
    ]);
  });

  it("prête sa photocopieuse à la tour et son gardien à la planète", () => {
    expect(fitTroop(null, "tower")!.members).toContain("toner");
    expect(fitTroop(null, "planet")!.members).toContain("planton");
  });
});

describe("la Veillée funèbre", () => {
  it("réunit tous les morts-vivants, et quelques vivants qui vont bien", () => {
    const { members } = fitTroop(null, "manor")!;
    for (const id of CASTS.filter((id) => id in UNDEAD)) {
      expect(members).toContain(id);
    }
    expect(members).toContain("monica");
    expect(members.length).toBeLessThanOrEqual(MOST_MEMBERS);
  });
});

describe("la troupe choisie", () => {
  it("reste la même d'une carte à l'autre, sauf la conseillée", () => {
    expect(fitTroop("piste", "castle")?.id).toBe("piste");
    expect(fitTroop(ANYONE, "castle")).toBeNull();
    // (carte au hasard : on ne sait pas encore laquelle conseiller)
    expect(fitTroop(null, null)).toBeNull();
  });

  it("se présente, même quand elle dépend du hasard", () => {
    expect(troopView(null, "town")).toMatchObject({
      ...{ name: "Gâchettes de l’Ouest", about: "Conseillée" },
    });
    expect(troopView("piste", "town").about).toBe("7 personnages");
    expect(troopView(ANYONE, "town")).toMatchObject({
      ...{ name: "Toutes époques", members: [] },
    });
    expect(troopView(null, null).name).toBe("Celle de la carte");
  });

  it("redevient la conseillée quand on l'a supprimée", () => {
    expect(fitTroop("partie", "tower")?.id).toBe("tower");
  });
});

describe("ses propres troupes", () => {
  it("se gardent, se remplacent à leur place et s'effacent", () => {
    putTroop(mine("a", ["rosa"]));
    putTroop(mine("b", ["hana", "zoe1"]));
    putTroop({ ...mine("a", ["goro"]), name: "Les durs" });
    expect(loadTroops().map(({ name }) => name)).toEqual([
      ...["Les durs", "Troupe b"],
    ]);
    expect(fitTroop("b", "town")?.members).toEqual(["hana", "zoe1"]);
    dropTroop("a");
    expect(loadTroops().map(({ id }) => id)).toEqual(["b"]);
  });

  it("ne dépassent ni leur nombre, ni leur taille", () => {
    for (let i = 0; i < MOST_TROOPS; i++) {
      expect(putTroop(mine(`t${i}`, ["rosa"]))).toBe(true);
    }
    expect(putTroop(mine("trop", ["rosa"]))).toBe(false);
    putTroop(mine("t0", CASTS));
    expect(loadTroops()[0]!.members).toHaveLength(MOST_MEMBERS);
  });

  it("écartent ce qui est abîmé", () => {
    localStorage.setItem(
      "fps-troops",
      '[{"id":"a","name":" ","members":["rosa",3,"rosa"]},{"id":"b","name":"B","members":[]},4]',
    );
    expect(loadTroops()).toEqual([
      { id: "a", name: "Ma troupe", members: ["rosa"] },
    ]);
    localStorage.setItem("fps-troops", "{");
    expect(loadTroops()).toEqual([]);
  });
});

describe("le tirage des bots", () => {
  const four = mine("x", ["rosa", "hana", "zoe1", "parti"]);

  it("se fait dans la troupe, toujours pareil pour une même graine", () => {
    const town = fitTroop(null, "town")!;
    const drawn = drawTroop(town, 7, 5, [], []);
    expect(new Set(drawn).size).toBe(7);
    expect(drawn.every((id) => town.members.includes(id as string))).toBe(true);
    expect(drawTroop(town, 7, 5, [], [])).toEqual(drawn);
    expect(drawTroop(town, 7, 6, [], [])).not.toEqual(drawn);
  });

  it("complète au hasard une troupe trop petite, sans doublon", () => {
    const drawn = drawTroop(four, 7, 3, ["rosa"], [zoe]);
    expect(drawn).toHaveLength(7);
    expect(new Set(drawn).size).toBe(7);
    expect(drawn).toContain("hana");
    expect(drawn).toContain(zoe);
    expect(drawn).not.toContain("rosa");
  });

  it("prend tout le monde quand aucune n'est choisie", () => {
    const drawn = drawTroop(null, 7, 3, ["rosa"], [zoe]);
    expect(new Set(drawn).size).toBe(7);
    expect(drawn).not.toContain("rosa");
    expect(drawn).not.toContain(zoe);
  });
});
