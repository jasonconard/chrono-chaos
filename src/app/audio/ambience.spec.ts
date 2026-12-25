import { CASTLE, FLAMES } from "../sim/castle";
import { createRng } from "../sim/rng";
import { TOWN } from "../sim/town";
import { AIR } from "./ambience-bank";
import { Chance, Ear, soundscape as scape } from "./ambience";
import { SCENERY } from "./scenery";

const { blocks } = TOWN;
const soundscape = (ear: Ear, solid: typeof blocks) => {
  const { wind, roof, beds } = scape(ear, solid, SCENERY.town);
  return { wind, roof, piano: beds.piano!, crowd: beds.crowd! };
};
const at = (x: number, y: number, z: number, yaw = 0): Ear => ({
  x,
  y,
  z,
  yaw,
});
const STREET = at(0, 1.6, 4);
const BAR = at(-6, 1.8, -8);
const ROOM_ABOVE = at(-4, 5.2, -8);
const FAR = at(28, 1.6, 0);

describe("ambiance de la ville", () => {
  it("joue le piano dans le saloon, étouffé dehors, muet au loin", () => {
    const [bar, door, far] = [BAR, at(-7.6, 1.6, -4.5), FAR].map(
      (ear) => soundscape(ear, blocks).piano,
    ) as [ReturnType<typeof soundscape>["piano"], never, never];
    const { volume: near, bright } = door as typeof bar;
    expect(bar.volume).toBeGreaterThan(near * 1.5);
    expect(near).toBeGreaterThan(0.1);
    expect((far as typeof bar).volume).toBeLessThan(0.04);
    expect(bar.bright).toBeGreaterThan(bright * 3);
  });

  it("fait parler du monde dans le saloon, à peine audible dans la rue", () => {
    const [bar, above, street] = [BAR, ROOM_ABOVE, STREET].map(
      (ear) => soundscape(ear, blocks).crowd.volume,
    ) as [number, number, number];
    expect(bar).toBeGreaterThan(0.7);
    expect(above).toBeLessThan(bar);
    expect(street).toBeLessThan(0.15);
  });

  it("change sans à-coup en passant la porte", () => {
    let last = soundscape(at(-7.6, 1.8, -2), blocks);
    for (let z = -2; z > -12; z -= 0.1) {
      const now = soundscape(at(-7.6, 1.8, z), blocks);
      expect(Math.abs(now.piano.volume - last.piano.volume)).toBeLessThan(0.06);
      last = now;
    }
  });

  it("place le piano du bon côté", () => {
    // (au sud du saloon, tourné vers le nord puis vers le sud)
    const x = 3;
    expect(soundscape(at(x, 1.6, -9, 0), blocks).piano.pan).toBeLessThan(-0.3);
    expect(
      soundscape(at(x, 1.6, -9, Math.PI), blocks).piano.pan,
    ).toBeGreaterThan(0.3);
  });

  it("adoucit le vent sous un toit", () => {
    const out = soundscape(STREET, blocks);
    for (const ear of [BAR, ROOM_ABOVE]) {
      const inside = soundscape(ear, blocks);
      expect(inside.roof).toBe(true);
      expect(inside.wind).toBeLessThan(out.wind * 0.6);
    }
    expect(out.roof).toBe(false);
  });
});

describe("la pluie", () => {
  const rainy = { ...SCENERY.town, rain: true } as const;

  it("ne s'entend que s'il pleut, plus sourde sous un toit", () => {
    expect(scape(STREET, blocks, SCENERY.town).rain).toBeNull();
    const [out, inside] = [STREET, BAR].map(
      (ear) => scape(ear, blocks, rainy).rain!,
    );
    expect(inside!.volume).toBeLessThan(out!.volume);
    expect(inside!.bright).toBeLessThan(out!.bright / 3);
  });

  it("se devine à peine depuis une cave", () => {
    const roof = [
      { look: "stone", min: [-5, -0.4, -5], max: [5, 0, 5] },
    ] as const;
    const deep = scape(at(0, -2, 0), roof, rainy).rain!;
    expect(deep.volume).toBeLessThan(scape(BAR, blocks, rainy).rain!.volume);
  });
});

describe("les bruits de passage", () => {
  const listen = (ear: Ear, seconds: number, seed = 1) => {
    const chance = new Chance(createRng(seed), SCENERY.town.sounds);
    const heard: { time: number; name: string; volume: number; pan: number }[] =
      [];
    const { roof } = soundscape(ear, blocks);
    for (let time = 0; time < seconds; time += 0.1) {
      const cue = chance.step(0.1, ear, roof);
      if (cue) {
        expect(Math.abs(cue.pan)).toBeLessThanOrEqual(1);
        heard.push({ time, ...cue });
      }
    }
    return heard;
  };

  it("restent rares, espacés, et variés", () => {
    const heard = listen(STREET, 600);
    expect(heard.length).toBeGreaterThan(20);
    expect(heard.length).toBeLessThan(70);
    heard.slice(1).forEach((cue, i) => {
      expect(cue.time - heard[i]!.time).toBeGreaterThan(2.4);
    });
    expect(new Set(heard.map(({ name }) => name)).size).toBe(6);
    heard.forEach(({ name }) => expect(AIR).toHaveProperty(name));
  });

  it("font craquer le bois sous un toit seulement, et les rafales dehors", () => {
    const names = (ear: Ear) => new Set(listen(ear, 900).map((c) => c.name));
    expect(names(BAR)).toContain("wood");
    expect(names(BAR)).not.toContain("gust");
    expect(names(STREET)).toContain("gust");
    expect(names(STREET)).not.toContain("wood");
    expect(names(STREET)).toContain("crow");
    expect(names(BAR)).not.toContain("crow");
  });

  it("font grincer l'enseigne de l'épicerie, tout bas et de près", () => {
    const signs = (ear: Ear) =>
      listen(ear, 900).filter(({ name }) => name === "sign");
    const near = signs(at(-17, 1.6, -3));
    expect(near.length).toBeGreaterThan(4);
    near.forEach(({ volume }) => expect(volume).toBeLessThan(0.4));
    expect(signs(FAR)).toEqual([]);
    expect(signs(BAR)).toEqual([]);
  });

  it("font hennir un cheval à l'est, du côté de la ferme", () => {
    const horses = (yaw: number) =>
      listen({ ...STREET, yaw }, 900).filter(({ name }) => name === "horse");
    // (tourné vers le nord puis vers le sud)
    expect(horses(0).length).toBeGreaterThan(4);
    horses(0).forEach(({ pan }) => expect(pan).toBeGreaterThan(0.3));
    horses(Math.PI).forEach(({ pan }) => expect(pan).toBeLessThan(-0.3));
  });

  it("n'annoncent pas ce qu'on n'entendrait pas", () => {
    for (const ear of [BAR, STREET, FAR]) {
      listen(ear, 600).forEach(({ volume }) => {
        expect(volume).toBeGreaterThan(0.05);
        expect(volume).toBeLessThanOrEqual(1);
      });
    }
  });
});

describe("ambiance du château", () => {
  const hear = (ear: Ear) => scape(ear, CASTLE.blocks, SCENERY.castle);
  const names = (ear: Ear) => {
    const chance = new Chance(createRng(4), SCENERY.castle.sounds);
    const { roof } = hear(ear);
    const heard = new Set<string>();
    for (let time = 0; time < 900; time += 0.1) {
      const cue = chance.step(0.1, ear, roof);
      if (cue) {
        heard.add(cue.name);
      }
    }
    return heard;
  };
  const YARD = at(0, 1.6, 7);
  const JAIL = at(-3, -2, 0);

  it("fait crépiter la torche d'à côté, du bon côté", () => {
    const [x, y, z] = FLAMES.find(([, , , , wall]) => wall === "S")!;
    const near = hear(at(x - 0.8, y, z + 0.5)).beds.fire!;
    expect(near.volume).toBeGreaterThan(0.6);
    expect(near.pan).toBeGreaterThan(0.2);
    expect(hear(YARD).beds.fire!.volume).toBeLessThan(near.volume / 3);
  });

  it("goutte dans les cachots, hulule et hurle dehors", () => {
    expect(names(JAIL)).toContain("drip");
    expect(names(JAIL)).not.toContain("owl");
    const out = names(YARD);
    for (const name of ["owl", "wolf", "cow", "goose", "bell"]) {
      expect(out).toContain(name);
    }
    expect(out).not.toContain("drip");
    expect(out).not.toContain("train");
  });
});

describe("banque d'ambiance", () => {
  it("ne fait pas se chevaucher deux sons", () => {
    const all = Object.values(AIR).sort((a, b) => a[0] - b[0]);
    all.slice(1).forEach(([start], i) => {
      expect(start).toBeGreaterThan(all[i]![0] + all[i]![1] + 0.05);
    });
  });
});
