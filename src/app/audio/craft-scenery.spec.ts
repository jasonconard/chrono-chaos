import { type Blueprint, ERAS, type Hall } from "../craft/blueprint";
import { buildRoom } from "../craft/build-room";
import { SAMPLES } from "../craft/samples";
import { soundscape } from "./ambience";
import { AIR } from "./ambience-bank";
import { craftScenery, tuneOf } from "./craft-scenery";
import { SCENERY } from "./scenery";

const BAR: Hall = { x: 2, z: 2, w: 8, d: 8, dress: "saloon" };
const PORCH: Hall = {
  ...{ x: 12, z: 2, w: 8, d: 8, dress: "porch", top: "flat" },
  walls: { n: "none", s: "none", w: "none", e: "none" },
};
/** Une carte de 40 m : son milieu est en (20, 20) */
const plan = (rest: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Essai", ground: { x: 0, z: 0, w: 40, d: 40 } },
  ...{ halls: [BAR, PORCH], spawns: [], arms: [] },
  ...rest,
});
const hums = (rest: Partial<Blueprint>) => craftScenery(plan(rest))!.hums;

describe("la musique d'une carte faite de modules", () => {
  it("est celle de la ville, d'une autre carte, ou aucune", () => {
    expect(tuneOf()).toBe("town");
    expect(tuneOf({ hour: "night" })).toBe("town");
    expect(tuneOf({ tune: "manor" })).toBe("manor");
    expect(tuneOf({ tune: "none" })).toBeNull();
  });
});

describe("les bruits d'une carte faite de modules", () => {
  it("la planète : un générateur, un réacteur, un panneau qui grince", () => {
    const things = [
      { piece: "planet/generateur", x: 5, z: 5 },
      { piece: "planet/reacteur", x: 8, z: 8 },
      { piece: "planet/panneau", x: 30, z: 25 },
    ];
    const { hums, sounds } = craftScenery(plan({ things }))!;
    expect(hums.map(({ name }) => name)).toEqual(["fans", "brew"]);
    expect(sounds.at(-1)).toMatchObject({ name: "sign", place: { x: 10 } });
  });

  it("la ruelle : une radio, un alambic, de l'eau qui goutte", () => {
    const things = [
      { piece: "alley/buffet-tsf", x: 5, z: 5 },
      { piece: "alley/alambic", x: 8, z: 8 },
      { piece: "alley/flaque", x: 30, z: 25 },
    ];
    const { hums, sounds } = craftScenery(plan({ things }))!;
    expect(hums.map(({ name }) => name)).toEqual(["piano", "brew"]);
    expect(sounds.at(-1)).toMatchObject({ name: "drip", place: { x: 10 } });
  });

  it("ne garde d'une carte officielle que les bruits de partout", () => {
    for (const air of ERAS) {
      const { sounds, hums } = craftScenery(plan({ mood: { air } }))!;
      const official = SCENERY[air].sounds.filter((s) => !("place" in s));
      expect(sounds).toEqual(official);
      expect(hums).toEqual([]);
    }
    expect(craftScenery(plan())).toEqual(
      craftScenery(plan({ mood: { air: "town" } })),
    );
  });

  it("se tait tout à fait si on le demande", () => {
    const things = [{ piece: "piano", x: 5, z: 5 }];
    const mood = { air: "none", weather: "rain" } as const;
    expect(craftScenery(plan({ things, mood }))).toBeNull();
  });

  it("fait sonner les objets à leur place, dans le repère du monde", () => {
    const [piano, crowd, fire, ...rest] = hums({
      things: [
        { piece: "piano", x: 5, z: 6 },
        { piece: "comptoir", x: 8, z: 4 },
        { piece: "enclume", x: 30, z: 25 },
        { piece: "cactus", x: 31, z: 25 },
      ],
    });
    expect(rest).toEqual([]);
    expect(piano).toMatchObject({ name: "piano", from: [{ x: -15, z: -14 }] });
    expect(crowd).toMatchObject({ name: "crowd", from: [{ x: -12, z: -16 }] });
    expect(fire).toMatchObject({ name: "fire", from: [{ x: 10, z: 5 }] });
  });

  it("fait ronronner les serveurs, et couler la fontaine", () => {
    const [fans, water] = hums({
      things: [
        { piece: "tower/serveurs", x: 5, z: 6 },
        { piece: "tower/fontaine", x: 30, z: 25 },
      ],
    });
    expect(fans).toMatchObject({ name: "fans", from: [{ x: -15, z: -14 }] });
    expect(water).toMatchObject({ name: "brew" });
  });

  it("au château, le chaudron bout, la torche crépite, l'oie garde", () => {
    const names = (piece: string) => {
      const things = [{ piece: `castle/${piece}`, x: 5, z: 6 }];
      const { hums: found, sounds } = craftScenery(plan({ things }))!;
      const placed = sounds.filter(({ place }) => place);
      return [...found, ...placed].map(({ name }) => name);
    };
    expect(names("chaudron")).toEqual(["brew"]);
    expect(names("fontaine")).toEqual(["brew"]);
    expect(names("torche")).toEqual(["fire"]);
    expect(names("oie")).toEqual(["goose"]);
    expect(names("cheval")).toEqual(["horse"]);
    expect(names("vache-blason")).toEqual(["cow"]);
    expect(names("flaque")).toEqual(["drip"]);
    expect(names("trone")).toEqual([]);
  });

  it("à la villa, le feu crépite, les horloges sonnent, la grille grince", () => {
    const names = (piece: string) => {
      const things = [{ piece: `manor/${piece}`, x: 5, z: 6 }];
      const { hums: found, sounds } = craftScenery(plan({ things }))!;
      const placed = sounds.filter(({ place }) => place);
      return [...found, ...placed].map(({ name }) => name);
    };
    expect(names("cheminee")).toEqual(["fire"]);
    expect(names("fourneau")).toEqual(["fire"]);
    expect(names("gramophone")).toEqual(["piano"]);
    expect(names("cuves")).toEqual(["brew"]);
    expect(names("fontaine")).toEqual(["brew"]);
    expect(names("machine")).toEqual(["fans"]);
    expect(names("ordinateur")).toEqual(["fans"]);
    expect(names("grande-horloge")).toEqual(["bell"]);
    expect(names("horloge-parquet")).toEqual(["bell"]);
    expect(names("grille-portail")).toEqual(["sign"]);
    expect(names("puits")).toEqual(["drip"]);
    expect(names("evier")).toEqual(["drip"]);
    // (le piano attend qu'on lui tire dessus)
    expect(names("piano")).toEqual([]);
  });

  it("étouffe un piano derrière les murs de sa salle, pas sous un porche", () => {
    const [inside, outside] = [6, 16].map((x) =>
      hums({ things: [{ piece: "harmonium", x, z: 6 }] }),
    );
    expect(inside![0]!.room).toMatchObject({ min: [-18, 0, -18] });
    expect(inside![0]!.room).toMatchObject({ max: [-10, 3.8, -10] });
    expect(outside![0]!.room).toBeUndefined();
  });

  it("range ensemble les objets d'une même salle, et garde le plus fort", () => {
    const things = [5, 7].map((x) => ({ piece: "piano", x, z: 5 }));
    expect(hums({ things })).toHaveLength(1);
    const twice = plan({
      things: [...things, { piece: "piano", x: 35, z: 35 }],
    });
    const scenery = craftScenery(twice)!;
    expect(scenery.hums).toHaveLength(2);
    const ear = { x: -14, y: 1.6, z: -14, yaw: 0 };
    const near = soundscape(ear, [], scenery).beds.piano!;
    expect(near.volume).toBeGreaterThan(0.8);
    const back = { ...scenery, hums: [...scenery.hums].reverse() };
    expect(soundscape(ear, [], back).beds.piano).toEqual(near);
  });

  it("espace les cris quand il y a beaucoup de bêtes", () => {
    const horses = (count: number) =>
      craftScenery(
        plan({
          things: Array.from({ length: count }, (_, i) => ({
            ...{ piece: "cheval", x: 20 + i, z: 20 },
          })),
        }),
      )!.sounds.filter(({ name }) => name === "horse");
    expect(horses(1)).toHaveLength(1);
    expect(horses(4)).toHaveLength(4);
    expect(horses(4)[0]!.every[0]).toBe(4 * horses(1)[0]!.every[0]);
  });

  it("fait pleuvoir quand il pleut", () => {
    expect(craftScenery(plan())!.rain).toBeUndefined();
    const mood = { weather: "rain" } as const;
    expect(craftScenery(plan({ mood }))!.rain).toBe(true);
  });

  it("place tout dans les cartes d'essai, avec des bruits qui existent", () => {
    for (const sample of Object.values(SAMPLES)) {
      const { hums, sounds } = craftScenery(sample)!;
      const { blocks } = buildRoom(sample);
      const wide = Math.max(...blocks.map(({ max }) => max[0]));
      for (const { from } of hums) {
        from.forEach(({ x }) => expect(Math.abs(x)).toBeLessThan(wide));
      }
      [...hums, ...sounds].forEach(({ name }) =>
        expect(AIR).toHaveProperty(name),
      );
    }
  });
});
