import type { GameMode } from "../sim/world";
import { UNDEAD } from "../sim/cast";
import { fitSet } from "../game/loadout";
import { FIRST_RULES, MODE_NAMES, advised } from "../game/match-rules";
import { ANYONE, fitTroop, putTroop } from "../game/troops";
import { DEFAULT_SET } from "../sim/armory";
import { CASTS } from "../sim/fighter";
import { SEATS } from "./config";
import { cleanCode, cleanName, randomCode } from "./code";
import { iceServers } from "./ice";
import type { Made, Setup } from "./plan";
import { makePlan, readLobby, readPlan, readTable, tableOf } from "./plan";

const ZOE: Made = {
  ...{ id: "zoe1", name: "Zoé", voice: "ada" },
  look: {
    body: "femme",
    pieces: {
      ...{ yeux: "yeux-a", sourcils: "sourcils-a" },
      ...{ nez: "nez-a", bouche: "bouche-a" },
      ...{ visage: "visage-a", coiffure: "coiffure-a", haut: "haut-a" },
      ...{ bas: "bas-a", chaussures: "chaussures-a" },
      jambes: "jambes-nues",
    },
    colors: {
      ...{ peau: "#f6d6c2", cheveux: "#8a3a1c", iris: "#4f9a5a" },
      ...{ levres: "#b8443f", paupieres: "#8a6a9a" },
    },
    fabrics: {},
  },
};
const setup = (more: Partial<Setup> = {}): Setup => ({
  ...{ set: DEFAULT_SET, map: null, rules: FIRST_RULES },
  ...{ troop: ANYONE, creations: [], craft: null },
  ...more,
});
const travel = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

describe("code de partie", () => {
  it("se tape en minuscules, avec des espaces ou des tirets", () => {
    expect(cleanCode(" ab-c 2z9")).toBe("ABC2Z");
    expect(cleanCode("O0I1")).toBe("");
  });

  it("ne contient que des signes faciles à dicter", () => {
    for (let i = 0; i < 50; i++) {
      const code = randomCode();
      expect(cleanCode(code)).toBe(code);
      expect(code).toHaveLength(5);
    }
  });
});

describe("noms", () => {
  it("restent courts et sans balise", () => {
    expect(cleanName("  <b>Jo-Ann</b> la terrible", "?")).toBe(
      "bJo-Annb la te",
    );
    expect(cleanName("", "Joueur 2")).toBe("Joueur 2");
    expect(cleanName({}, "Joueur 2")).toBe("Joueur 2");
  });
});

describe("plan de partie", () => {
  const ana = { name: "Ana", cast: null, made: null, camp: 0 } as const;
  const bob = { name: "Bob", cast: "hana", made: null, camp: 1 } as const;
  const cleo = { name: "Cléo", cast: "victoria", made: ZOE, camp: 0 } as const;

  it("respecte le personnage choisi, sans double chez les bots", () => {
    for (let seed = 0; seed < 30; seed++) {
      const { humans, bots } = makePlan([ana, bob], seed, setup());
      expect(humans[1]!.cast).toBe("hana");
      expect(humans[0]!.cast).not.toBe("hana");
      expect(bots).not.toContain("hana");
    }
  });

  it("transmet les armes de l'hôte, et refuse un set truqué", () => {
    const set = ["pan", "kalash", "sawed", "bow", "dynamite"] as const;
    const plan = makePlan([ana, bob], 3, setup({ set, map: "castle" }));
    expect(readPlan(JSON.parse(JSON.stringify(plan)))?.set).toEqual(set);
    expect(plan.map).toBe("castle");
    expect(readPlan({ ...plan, map: "lune" })).toBeNull();
    expect(readPlan({ ...plan, set: ["pan"] })).toBeNull();
  });

  it("complète avec des bots jusqu'à huit", () => {
    const plan = makePlan([ana, bob], 7, setup());
    const all = [...plan.humans.map((h) => h.cast), ...plan.bots];
    expect(plan.humans.map((h) => h.name)).toEqual(["Ana", "Bob"]);
    // (des personnages différents, tirés au sort)
    expect(new Set(all).size).toBe(Math.min(SEATS, CASTS.length));
    expect(makePlan([ana, bob], 8, setup()).bots).not.toEqual(plan.bots);
    expect(readPlan(JSON.parse(JSON.stringify(plan)))).toEqual(plan);
  });

  it("emmène le handicap de chacun, sans croire n'importe quoi", () => {
    const plan = makePlan([{ ...ana, handicap: "light" }, bob], 7, setup());
    expect(plan.humans.map(({ handicap }) => handicap)).toEqual([
      "light",
      undefined,
    ]);
    expect(readPlan(travel(plan))).toEqual(plan);
    const humans = plan.humans.map((one) => ({ ...one, handicap: "triche" }));
    const read = readPlan(travel({ ...plan, humans }))!;
    expect(read.humans[0]!.handicap).toBeUndefined();
  });

  it("emmène les personnages créés, avec leur voix et leur apparence", () => {
    const plan = makePlan([ana, cleo], 7, setup());
    const { id, voice, look } = ZOE;
    expect(plan.humans[1]).toMatchObject({
      ...{ name: "Cléo", cast: "victoria", made: { id, voice, look } },
    });
    expect(readPlan(travel(plan))).toEqual(plan);
  });

  it("donne aux bots les créations invitées, sauf celle qu'on joue déjà", () => {
    const leo = { ...ZOE, id: "leo1", name: "Léo" };
    putTroop({ id: "t", name: "Amis", members: [ZOE.id, leo.id] });
    const plan = makePlan(
      [cleo],
      7,
      setup({ creations: [ZOE, leo], troop: "t" }),
    );
    expect(plan.bots).toHaveLength(SEATS - 1);
    expect(plan.bots[0]).toMatchObject({ name: "Léo", made: { id: "leo1" } });
    expect(plan.bots.slice(1).every((one) => typeof one === "string")).toBe(
      true,
    );
    expect(readPlan(travel(plan))).toEqual(plan);
    const many = Array.from({ length: 10 }, (_, i) => ({
      ...ZOE,
      id: `b${i}`,
    }));
    putTroop({ id: "t", name: "Amis", members: many.map(({ id }) => id) });
    const full = makePlan(
      [ana, bob],
      7,
      setup({ creations: many, troop: "t" }),
    );
    expect(full.humans.length + full.bots.length).toBe(SEATS);
  });

  it("garde le corps de la troupe quand l'apparence reçue est truquée", () => {
    const plan = makePlan([cleo], 7, setup());
    const sly = { ...ZOE.look, pieces: { ...ZOE.look.pieces, haut: "../x" } };
    const human = { ...plan.humans[0]!, made: { ...ZOE, look: sly } };
    expect(readPlan({ ...plan, humans: [human] })?.humans[0]).toEqual({
      ...{ name: "Cléo", cast: "victoria", made: null },
    });
  });

  it("suit la troupe et les règles de l'hôte, sans limite de temps comprise", () => {
    const rules = { ...FIRST_RULES, goal: 30, time: Infinity, lethal: true };
    const plan = makePlan(
      [bob],
      7,
      setup({ map: "tower", troop: null, rules }),
    );
    const { members } = fitTroop(null, "tower")!;
    expect(plan.bots.every((id) => members.includes(id as string))).toBe(true);
    expect(readPlan(travel(plan))?.rules).toEqual(plan.rules);
    expect(plan.rules).toMatchObject({ goal: 30, time: Infinity });
    for (const id of Object.keys(MODE_NAMES) as GameMode[]) {
      const own = setup({ rules: { ...rules, mode: id } });
      expect(makePlan([bob], 7, own).rules.mode).toBe(id);
    }
  });

  it("amène la horde en plus des joueurs, là où elle peut venir", () => {
    const rules = { ...advised("horde"), bots: 9 };
    const own = setup({ rules, map: "castle", troop: "t" });
    const plan = makePlan([ana, bob, cleo], 7, own);
    expect(plan).toMatchObject({ map: "manor", rules: { bots: 9 } });
    expect(plan.bots).toHaveLength(9);
    expect(plan.bots.every((one) => (one as string) in UNDEAD)).toBe(true);
    expect(readPlan(travel(plan))).toEqual(plan);
    expect(tableOf(own).map).toBe("manor");
    // (dans les autres modes, huit en tout)
    const solo = { ...plan, rules: FIRST_RULES };
    expect(readPlan(solo)).toBeNull();
  });

  it("emmène le mode, et le camp choisi par chacun", () => {
    const rules = { ...FIRST_RULES, mode: "teams", bots: 3 } as const;
    const plan = makePlan([ana, bob, cleo], 7, setup({ rules }));
    expect(plan.camps).toEqual([0, 1, 0]);
    // (toutes les places sont prises, quel que soit le réglage en solo)
    expect(plan.rules).toMatchObject({ mode: "teams", bots: SEATS - 1 });
    expect(readPlan(travel(plan))).toEqual(plan);
    expect(readPlan({ ...plan, camps: [0] })).toBeNull();
    expect(readPlan({ ...plan, camps: [0, "x", 7] })!.camps).toEqual([0, 0, 0]);
  });

  it("dit sur quelle carte créée on joue, avec les armes de son époque", () => {
    const craft = { stamp: 3, name: "Le Bar du Ravin", by: "Max" };
    const plan = makePlan([ana, bob], 7, setup({ craft, map: "tower" }));
    expect(plan).toMatchObject({ craft: 3, map: "tower" });
    expect(plan.set).toEqual(fitSet(DEFAULT_SET, "tower"));
    expect(readPlan(travel(plan))).toEqual(plan);
    expect(makePlan([ana], 7, setup()).craft).toBeNull();
    // (mieux vaut ne pas jouer que se croiser dans deux arènes)
    expect(readPlan({ ...plan, craft: "3" })).toBeNull();
    expect(readPlan({ ...plan, craft: -1 })).toBeNull();
  });

  it("refuse un plan abîmé", () => {
    const plan = makePlan([ana], 7, setup());
    expect(readPlan(null)).toBeNull();
    expect(readPlan({ ...plan, bots: ["intrus"] })).toBeNull();
    expect(readPlan({ ...plan, humans: [null] })).toBeNull();
    expect(readPlan({ ...plan, bots: Array(9).fill("rosa") })).toBeNull();
  });
});

describe("la table du salon", () => {
  it("montre aux invités la partie que l'hôte prépare", () => {
    const rules = { ...FIRST_RULES, goal: 30, time: Infinity };
    const table = tableOf(setup({ map: "alley", troop: null, rules }));
    expect(table).toMatchObject({
      ...{ map: "alley", troop: "Nuit de Bourbon" },
      set: ["revolver", "colt", "tommy", "pump", "molotov"],
    });
    expect(table.faces).toEqual(["vinnie", "dahlia", "marlow", "donato"]);
    expect(readTable(travel(table))).toEqual(table);
  });

  it("nomme la carte créée de l'hôte, et son auteur", () => {
    const craft = { stamp: 3, name: "Le Bar du Ravin", by: "Max" };
    const table = tableOf(setup({ craft, map: "tower", troop: null }));
    expect(table).toMatchObject({ craft, map: "tower" });
    expect(readTable(travel(table))).toEqual(table);
    const odd = { stamp: 3, name: 4, by: "<b>Max</b> le grand bâtisseur" };
    expect(readTable({ ...table, craft: odd }).craft).toEqual({
      ...{ stamp: 3, name: "Sans nom", by: "bMaxb le grand" },
    });
    const long = { ...craft, name: "Le Bar du Ravin et de tout ce qui suit" };
    expect(readTable({ ...table, craft: long }).craft!.name).toHaveLength(24);
    expect(readTable({ ...table, craft: { name: "x" } }).craft).toBeNull();
  });

  it("ne garde que les visages du jeu, et se passe de ce qui est abîmé", () => {
    putTroop({ id: "t", name: "Amis", members: ["zoe1", "rosa"] });
    expect(tableOf(setup({ troop: "t" })).faces).toEqual(["rosa"]);
    expect(readTable({ map: "lune", troop: 4, faces: ["x"] })).toEqual({
      ...{ map: null, craft: null, troop: "Toutes époques", faces: [] },
      ...{ set: DEFAULT_SET, rules: FIRST_RULES },
    });
  });
});

describe("liste du salon", () => {
  const ana = {
    ...{ name: "Ana", cast: "rosa", made: null },
    ...{ busy: true, playing: true, camp: 1 },
  };
  const calm = { busy: false, playing: false };

  it("garde les personnages connus et nettoie les noms", () => {
    const list = [ana, { name: "<b>", cast: "intrus" }, { cast: null }];
    expect(readLobby(list)).toEqual([
      ana,
      { name: "b", cast: null, made: null, ...calm, camp: 0 },
      { name: "Joueur 3", cast: null, made: null, ...calm, camp: 0 },
    ]);
  });

  it("montre le handicap de chacun, et ignore l'inconnu", () => {
    const sent = [
      { ...ana, handicap: "heavy" },
      { ...ana, handicap: "x" },
    ];
    expect(readLobby(travel(sent))).toEqual([
      { ...ana, handicap: "heavy" },
      ana,
    ]);
  });

  it("montre le titre de chacun, seulement un vrai succès", () => {
    const sent = ["lynx", "extra", "x", 3].map((title) => ({ ...ana, title }));
    expect(readLobby(travel(sent))).toEqual([
      { ...ana, title: "lynx" },
      ...[ana, ana, ana],
    ]);
  });

  it("montre un personnage créé, sur le corps qui lui correspond", () => {
    const seat = {
      name: "Cléo",
      cast: "goro",
      made: ZOE,
      ...calm,
      camp: 1,
    };
    expect(readLobby(travel([seat]))).toEqual([{ ...seat, cast: "victoria" }]);
    const odd = { ...seat, made: { ...ZOE, id: "<img>" } };
    expect(readLobby([odd])![0]!.made).toBeNull();
  });

  it("refuse une liste vide ou trop longue", () => {
    expect(readLobby("Ana")).toBeNull();
    expect(readLobby([])).toBeNull();
    expect(readLobby(Array(SEATS + 1).fill(ana))).toBeNull();
  });
});

describe("serveurs de connexion", () => {
  it("viennent du Worker, sinon la connexion directe seulement", async () => {
    const list = [{ urls: ["turn:x"], username: "u", credential: "c" }];
    const good = async () => Response.json({ iceServers: list });
    expect(await iceServers(good)).toEqual(list);
    const warn = vi.spyOn(console, "warn").mockReturnValue();
    const bad = async () => Response.json({ error: "turn" }, { status: 502 });
    expect((await iceServers(bad))[0]!.urls).toContain("stun:");
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
