import { DEFAULT_SET } from "../sim/armory";
import { CASTS } from "../sim/fighter";
import { SEATS } from "./config";
import { cleanCode, cleanName, randomCode } from "./code";
import { iceServers } from "./ice";
import type { Made } from "./plan";
import { makePlan, readLobby, readPlan } from "./plan";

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
  const ana = { name: "Ana", cast: null, made: null };
  const bob = { name: "Bob", cast: "hana", made: null } as const;
  const cleo = { name: "Cléo", cast: "victoria", made: ZOE } as const;

  it("respecte le personnage choisi, sans double chez les bots", () => {
    for (let seed = 0; seed < 30; seed++) {
      const { humans, bots } = makePlan([ana, bob], seed, DEFAULT_SET, null);
      expect(humans[1]!.cast).toBe("hana");
      expect(humans[0]!.cast).not.toBe("hana");
      expect(bots).not.toContain("hana");
    }
  });

  it("transmet les armes de l'hôte, et refuse un set truqué", () => {
    const set = ["pan", "kalash", "sawed", "bow", "dynamite"] as const;
    const plan = makePlan([ana, bob], 3, set, "castle");
    expect(readPlan(JSON.parse(JSON.stringify(plan)))?.set).toEqual(set);
    expect(plan.map).toBe("castle");
    expect(readPlan({ ...plan, map: "lune" })).toBeNull();
    expect(readPlan({ ...plan, set: ["pan"] })).toBeNull();
  });

  it("complète avec des bots jusqu'à huit", () => {
    const plan = makePlan([ana, bob], 7, DEFAULT_SET, null);
    const all = [...plan.humans.map((h) => h.cast), ...plan.bots];
    expect(plan.humans.map((h) => h.name)).toEqual(["Ana", "Bob"]);
    // (des personnages différents, tirés au sort)
    expect(new Set(all).size).toBe(Math.min(SEATS, CASTS.length));
    expect(makePlan([ana, bob], 8, DEFAULT_SET, null).bots).not.toEqual(
      plan.bots,
    );
    expect(readPlan(JSON.parse(JSON.stringify(plan)))).toEqual(plan);
  });

  it("emmène les personnages créés, avec leur voix et leur apparence", () => {
    const plan = makePlan([ana, cleo], 7, DEFAULT_SET, null);
    const { id, voice, look } = ZOE;
    expect(plan.humans[1]).toMatchObject({
      ...{ name: "Cléo", cast: "victoria", made: { id, voice, look } },
    });
    expect(readPlan(travel(plan))).toEqual(plan);
  });

  it("donne aux bots les créations invitées, sauf celle qu'on joue déjà", () => {
    const leo = { ...ZOE, id: "leo1", name: "Léo" };
    const plan = makePlan([cleo], 7, DEFAULT_SET, null, [ZOE, leo]);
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
    const full = makePlan([ana, bob], 7, DEFAULT_SET, null, many);
    expect(full.humans.length + full.bots.length).toBe(SEATS);
  });

  it("garde le corps de la troupe quand l'apparence reçue est truquée", () => {
    const plan = makePlan([cleo], 7, DEFAULT_SET, null);
    const sly = { ...ZOE.look, pieces: { ...ZOE.look.pieces, haut: "../x" } };
    const human = { ...plan.humans[0]!, made: { ...ZOE, look: sly } };
    expect(readPlan({ ...plan, humans: [human] })?.humans[0]).toEqual({
      ...{ name: "Cléo", cast: "victoria", made: null },
    });
  });

  it("refuse un plan abîmé", () => {
    const plan = makePlan([ana], 7, DEFAULT_SET, null);
    expect(readPlan(null)).toBeNull();
    expect(readPlan({ ...plan, bots: ["intrus"] })).toBeNull();
    expect(readPlan({ ...plan, humans: [null] })).toBeNull();
    expect(readPlan({ ...plan, bots: Array(9).fill("rosa") })).toBeNull();
  });
});

describe("liste du salon", () => {
  const ana = { name: "Ana", cast: "rosa", made: null, busy: true };

  it("garde les personnages connus et nettoie les noms", () => {
    const list = [ana, { name: "<b>", cast: "intrus" }, { cast: null }];
    expect(readLobby(list)).toEqual([
      ana,
      { name: "b", cast: null, made: null, busy: false },
      { name: "Joueur 3", cast: null, made: null, busy: false },
    ]);
  });

  it("montre un personnage créé, sur le corps qui lui correspond", () => {
    const seat = { name: "Cléo", cast: "goro", made: ZOE, busy: false };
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
