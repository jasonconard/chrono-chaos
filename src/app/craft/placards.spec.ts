import type { Blueprint, Thing } from "./blueprint";
import {
  LONGEST_TEXT,
  PLACARDS,
  cleanText,
  fitText,
  placardsIn,
  withText,
} from "./placards";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { modelOf } from "./model";
import { OBJECTS } from "./objects";
import { readBlueprint } from "./read";
import { SHAPES } from "./shapes";
import { moveThing } from "./things";

const ORIGIN = [0, 0] as const;
/** Toutes les lettres ont la même largeur : la moitié de leur hauteur */
const mono = (line: string) => line.length / 2;
const PLAN: Blueprint = {
  ...{ version: 1, name: "Panneaux", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 20, d: 20 },
};
const sign = (more: Partial<Thing> = {}): Thing => ({
  ...{ piece: "pancarte", x: 5, z: 6, text: "Bar" },
  ...more,
});
const blank = (more: Partial<Thing>): Thing => ({
  ...{ piece: "pancarte", x: 5, z: 6 },
  ...more,
});
const read = (thing: unknown): Thing | undefined =>
  readBlueprint({ ...PLAN, things: [thing] })!.things?.[0];

describe("le texte d'une pancarte", () => {
  it("se range sur une ligne quand il est court", () => {
    const { lines, size } = fitText("Bar", mono, 1, 0.4)!;
    expect(lines).toEqual(["Bar"]);
    expect(size).toBeLessThanOrEqual(0.4);
    expect(size).toBeGreaterThan(0.25);
  });

  it("se coupe entre les mots, sur trois lignes au plus, le plus gros possible", () => {
    const text = "Interdit aux chevaux et aux gens pressés";
    const { lines, size } = fitText(text, mono, 1, 0.45)!;
    expect(lines.join(" ")).toBe(text);
    expect(lines.length).toBe(3);
    lines.forEach((line) => expect(mono(line) * size).toBeLessThanOrEqual(1));
    expect(size * 3).toBeLessThanOrEqual(0.45);
  });

  it("à taille égale, équilibre ses lignes, sans finir sur un petit mot", () => {
    const { lines } = fitText("Chez Max, à boire et à manger", mono, 1, 0.45)!;
    expect(lines).toEqual(["Chez Max,", "à boire", "et à manger"]);
  });

  it("rapetisse un mot trop long au lieu de le couper", () => {
    const text = "Anticonstitutionnellement";
    const { lines, size } = fitText(text, mono, 1, 0.45)!;
    expect(lines).toEqual([text]);
    expect(mono(text) * size).toBeLessThanOrEqual(1);
  });

  it("n'écrit rien sans texte", () => {
    expect(fitText("", mono, 1, 0.45)).toBeNull();
  });
});

describe("ce qu'on a le droit d'écrire", () => {
  it("tient en quarante caractères, sur une ligne", () => {
    expect(cleanText("  Ici \n on\tdort \u0000 ")).toBe("Ici on dort");
    expect([...cleanText("🐎".repeat(60))]).toHaveLength(LONGEST_TEXT);
    // (un cheval ne se coupe pas en deux)
    expect(cleanText("🐎".repeat(60)).endsWith("🐎")).toBe(true);
    expect(cleanText(12)).toBe("");
  });

  it("se relit, et seulement sur une pancarte", () => {
    expect(read(sign({ text: "  Bar \n" }))).toEqual(sign());
    expect(read(sign({ text: "   " }))).not.toHaveProperty("text");
    expect(read({ ...sign(), text: 7 })).not.toHaveProperty("text");
    expect(read({ ...sign(), piece: "tonneau" })).not.toHaveProperty("text");
  });

  it("change sur la carte, ou s'efface", () => {
    const plan = { ...PLAN, things: [sign(), sign({ x: 9 })] };
    const next = withText(plan, 1, "Écurie");
    expect(next.things!.map(({ text }) => text)).toEqual(["Bar", "Écurie"]);
    expect(withText(plan, 0, "Bar")).toBe(plan);
    expect(withText(plan, 0, " ").things![0]).not.toHaveProperty("text");
    const barrel = { ...PLAN, things: [sign({ piece: "tonneau" })] };
    expect(withText(barrel, 0, "Non")).toBe(barrel);
  });
});

describe("les pancartes d'une carte", () => {
  it("sont à leur place, tournées et agrandies comme l'objet", () => {
    const things = [
      sign({ turn: 90, scale: 2, level: 1, y: 0.5 }),
      sign({ text: undefined }),
      sign({ piece: "tonneau" }),
    ];
    const [one, ...rest] = placardsIn(things, ORIGIN);
    expect(rest).toEqual([]);
    const face = PLACARDS["pancarte"]!;
    expect(one!.text).toBe("Bar");
    expect(one!.w).toBeCloseTo(face.w * 2);
    // (tournée vers l'est, sa face avance vers les x)
    expect(one!.x).toBeCloseTo(5 + face.z * 2);
    expect(one!.z).toBeCloseTo(6);
    expect(one!.y).toBeCloseTo(3.8 + 0.5 + face.y * 2);
    expect(one!.yaw).toBeCloseTo(Math.PI / 2);
  });

  it("ne dépassent pas vingt-quatre textes", () => {
    const things = Array.from({ length: 30 }, (_, x) => sign({ x }));
    expect(placardsIn(things, ORIGIN)).toHaveLength(24);
  });

  it("existent toutes, et une pancarte plantée ne se traverse pas", () => {
    const ids = Object.keys(PLACARDS);
    expect(ids).toHaveLength(4);
    for (const id of ids) {
      const spec = OBJECTS.find((one) => one.id === id)!;
      expect(spec.hold).toBe(PLACARDS[id]!.both ? "floor" : "wall");
      expect(id in SHAPES).toBe(PLACARDS[id]!.both);
      // (le texte est juste devant la planche, pas dedans)
      const [x0, y0, , x1, y1] = spec.box;
      const { w, h, y, z } = PLACARDS[id]!;
      expect(w).toBeLessThan(x1 - x0);
      expect(y - h / 2).toBeGreaterThan(y0);
      expect(y + h / 2).toBeLessThan(y1);
      expect(z).toBeGreaterThan(0);
    }
  });
});

describe("une pancarte qu'on déplace", () => {
  const plan = { ...PLAN, things: [sign()] };
  it("garde son texte", () => {
    const bare = blank({ x: 9 });
    expect(moveThing(plan, 0, bare).things).toEqual([sign({ x: 9 })]);
    const other = { ...bare, piece: "tower/pancarte" };
    expect(moveThing(plan, 0, other).things![0]!.text).toBe("Bar");
  });

  it("le perd en devenant autre chose", () => {
    const bare = blank({ piece: "tonneau" });
    expect(moveThing(plan, 0, bare).things).toEqual([bare]);
  });
});

describe("une pancarte sur la maquette", () => {
  const plan: Blueprint = {
    ...PLAN,
    halls: [{ x: 2, z: 2, w: 8, d: 6, dress: "saloon" }],
    things: [
      sign({ x: 14, z: 14 }),
      sign({ piece: "plaque", x: 5, z: 2.18, y: 1.8 }),
      sign({ level: 1, text: "En haut" }),
    ],
  };
  const model = (roofs: boolean) =>
    modelOf(plan, readKit(kitOnDisk()), { level: 0, roofs }).placards;

  it("ne montre que celles de l'étage regardé", () => {
    expect(model(true)).toHaveLength(3);
    expect(model(false).map(({ text }) => text)).toEqual(["Bar", "Bar"]);
  });

  it("descend avec le mur qui la porte", () => {
    const [free, hung] = model(false);
    expect(free!.sides ?? 0).toBe(0);
    expect(hung!.sides).toBeGreaterThan(0);
  });

  it("est dans le repère de la carte", () => {
    expect(model(true)[0]).toMatchObject({ x: 14 });
  });
});
