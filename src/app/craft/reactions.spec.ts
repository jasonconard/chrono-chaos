import { type Blueprint, STOREY, type Thing } from "./blueprint";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import {
  REACTIONS,
  type Reactive,
  type Traits,
  reactiveIn,
  touched,
} from "./reactions";
import { SHAPES } from "./shapes";

/** Une télévision d'un mètre, au milieu, qui regarde le sud ; un téléphone à côté */
const TRAITS: Traits = {
  tele: [
    { kind: "screen", box: [-0.5, 0, 0, 0.5, 0.6, 0.1] },
    { kind: "ring", box: [0.8, 0, -0.1, 1, 0.1, 0.1] },
  ],
  "tower/fontaine-eau": [{ kind: "leak" }],
};
const planOf = (...things: Thing[]): Blueprint => ({
  ...{ version: 1, name: "Essai", spawns: [], arms: [], things },
  halls: [{ x: 0, z: 0, w: 10, d: 8, dress: "parlor" }],
});
const tele = (more: Partial<Thing> = {}): Thing => ({
  ...{ piece: "tele", x: 3, z: 2, y: 1, ...more },
});
const NO_SHIFT = [0, 0] as const;
const find = (
  plan: Blueprint,
  from: readonly [number, number, number] | null,
  to: readonly [number, number, number],
): Reactive | null => {
  const all = reactiveIn(plan, NO_SHIFT, TRAITS);
  const point = ([x, y, z]: readonly [number, number, number]) => ({ x, y, z });
  const hit = touched(all, from && point(from), point(to));
  return hit && all[hit.at]!;
};

describe("les objets qui réagissent aux balles", () => {
  it("ne garde que ceux qui réagissent, dans l'ordre du plan", () => {
    const plan = planOf(
      ...[tele(), { piece: "tonneau", x: 1, z: 1 }],
      ...[{ piece: "tower/fontaine-eau", x: 8, z: 5 }],
    );
    const all = reactiveIn(plan, NO_SHIFT, TRAITS);
    expect(all.map(({ kind }) => kind)).toEqual(["screen", "ring", "leak"]);
    expect(reactiveIn(planOf(), NO_SHIFT, TRAITS)).toEqual([]);
    const bare = { ...planOf(), things: undefined };
    expect(reactiveIn(bare, NO_SHIFT, TRAITS)).toEqual([]);
  });

  it("un tir qui finit au mur a traversé l'écran devant lui", () => {
    const plan = planOf(tele());
    // (l'écran se traverse : l'impact est sur le mur, 10 cm derrière)
    expect(find(plan, [3, 1.3, 6], [3, 1.3, 2])?.kind).toBe("screen");
    // de biais : le mur est touché à côté de l'écran, la balle l'a pourtant traversé
    expect(find(plan, [0, 1.3, 4.2], [3.6, 1.3, 1.95])?.kind).toBe("screen");
    expect(find(plan, [3, 2.5, 6], [3, 2.5, 2])).toBeNull();
    expect(find(plan, [5, 1.3, 6], [5, 1.3, 2])).toBeNull();
    // le tir s'est arrêté avant lui
    expect(find(plan, [3, 1.3, 6], [3, 1.3, 4])).toBeNull();
  });

  it("sans savoir d'où il vient, seul compte l'endroit touché", () => {
    const plan = planOf(tele());
    expect(find(plan, null, [3.2, 1.2, 2])?.kind).toBe("screen");
    expect(find(plan, null, [3.9, 1, 2])?.kind).toBe("ring");
    expect(find(plan, null, [3, 1.2, 3])).toBeNull();
  });

  it("suit l'objet où qu'il soit : tourné, agrandi, à l'étage", () => {
    // (à 90°, ce qui regardait le sud regarde l'est)
    const turned = planOf(tele({ turn: 90 }));
    expect(find(turned, [7, 1.3, 2.3], [3, 1.3, 2.3])?.kind).toBe("screen");
    expect(find(turned, [7, 1.3, 2.8], [3, 1.3, 2.8])).toBeNull();
    // d'un huitième de tour, exactement, sans boîte plus large que lui
    const tilted = planOf(tele({ turn: 45 }));
    expect(find(tilted, null, [3.32, 1.3, 1.72])?.kind).toBe("screen");
    expect(find(tilted, null, [3.35, 1.3, 2.35])).toBeNull();
    const big = planOf(tele({ scale: 2 }));
    expect(find(big, null, [3.9, 2.1, 2.1])?.kind).toBe("screen");
    const upstairs = planOf(tele({ level: 1 }));
    expect(find(upstairs, null, [3, 1.3, 2])).toBeNull();
    expect(find(upstairs, null, [3, STOREY + 1.3, 2])?.y).toBe(STOREY + 1);
  });

  it("prend le premier que la balle rencontre", () => {
    const plan = planOf(tele(), tele({ z: 4 }));
    const all = reactiveIn(plan, NO_SHIFT, TRAITS);
    const hit = touched(
      ...([all, { x: 3, y: 1.3, z: 7 }, { x: 3, y: 1.3, z: 2 }] as const),
    )!;
    expect(all[hit.at]!.z).toBe(4);
    // et dit où elle y entre
    expect(hit.z).toBeCloseTo(4.1, 1);
    expect(hit.x).toBeCloseTo(3);
  });

  it("sans endroit précis, c'est tout ce qui arrête les balles dans l'objet", () => {
    const plan = planOf({ piece: "tower/fontaine-eau", x: 8, z: 5 });
    // (la bonbonne, sa caisse, et rien au-dessus)
    expect(find(plan, null, [8, 1.1, 5.22])?.kind).toBe("leak");
    expect(find(plan, null, [8, 0.4, 5.26])?.kind).toBe("leak");
    expect(find(plan, null, [8, 1.4, 5])).toBeNull();
  });

  it("se place comme l'arène : décalé d'autant", () => {
    const [{ x, y, z }] = reactiveIn(planOf(tele()), [-5, -4], TRAITS) as [
      Reactive,
    ];
    expect([x, y, z]).toEqual([-2, 1, -2]);
  });

  it("un ordinateur éclate de face comme de dos, son téléphone sonne", () => {
    const at = (piece: string, x: number): Thing => ({
      ...{ piece: `tower/${piece}`, x, z: 4, y: 0.75 },
    });
    const plan = planOf(
      ...[at("ordinateur", 3), at("ordinateur-panne", 5), at("telephone", 7)],
    );
    const all = reactiveIn(plan, NO_SHIFT);
    const kindAt = (x: number, from: number, to: number) => {
      const hit = touched(
        ...([all, { x, y: 1, z: from }, { x, y: 1, z: to }] as const),
      );
      return hit && all[hit.at]!.kind;
    };
    expect(kindAt(3, 7, 1)).toBe("screen");
    expect(kindAt(5, 1, 7)).toBe("screen");
    expect(kindAt(4, 7, 1)).toBeNull();
    const low = { x: 7, y: 0.8, z: 7 };
    expect(touched(all, low, { ...low, z: 1 })?.at).toBe(2);
    expect(all[2]!.kind).toBe("ring");
  });

  it("au château, une balle suffit à réveiller le décor", () => {
    const kinds = (piece: string, y = 0, high = 1.2) => {
      const plan = planOf({ piece: `castle/${piece}`, x: 5, z: 4, y });
      const all = reactiveIn(plan, NO_SHIFT);
      const hit = touched(
        ...([all, { x: 5, y: high, z: 7 }, { x: 5, y: high, z: 1 }] as const),
      );
      return hit && all[hit.at]!.kind;
    };
    expect(kinds("armure-calecon")).toBe("clang");
    expect(kinds("trophee-poule", 1.9, 1.9)).toBe("cluck");
    expect(kinds("oie", 0, 0.35)).toBe("cluck");
    expect(kinds("fantome")).toBe("ghost");
    expect(kinds("chaudron", 0, 0.5)).toBe("brew");
    expect(kinds("chaudron", 0, 2)).toBeNull();
  });

  it("à la villa, une balle suffit à réveiller le décor", () => {
    const kinds = (piece: string, y = 0, high = 1.2) => {
      const plan = planOf({ piece: `manor/${piece}`, x: 5, z: 4, y });
      const all = reactiveIn(plan, NO_SHIFT);
      const hit = touched(
        ...([all, { x: 5, y: high, z: 7 }, { x: 5, y: high, z: 1 }] as const),
      );
      return hit && all[hit.at]!.kind;
    };
    expect(kinds("television", 0, 0.7)).toBe("screen");
    // (à côté de l'image, rien : le meuble n'éclate pas)
    expect(kinds("television", 0, 0.3)).toBeNull();
    // Son petit écran éclate ; le reste crache des cartes perforées
    expect(kinds("ordinateur", 0, 1.8)).toBe("screen");
    expect(kinds("ordinateur", 0, 1)).toBe("sheets");
    expect(kinds("horloge-parquet")).toBe("chime");
    expect(kinds("grande-horloge")).toBe("chime");
    expect(kinds("pendule", 2, 2)).toBe("chime");
    expect(kinds("coucou", 2, 1.9)).toBe("chime");
    expect(kinds("piano", 0, 0.9)).toBe("chord");
    expect(kinds("harpe", 0, 1.3)).toBe("chord");
    expect(kinds("canard", 0, 0.6)).toBe("quack");
    expect(kinds("armure")).toBe("clang");
    expect(kinds("cuves")).toBe("brew");
    expect(kinds("plante-carnivore", 0, 0.4)).toBe("leaves");
    expect(kinds("plante-geante", 0, 0.4)).toBe("leaves");
  });

  it("dans la ruelle, une balle suffit à réveiller le décor", () => {
    const kinds = (piece: string, high = 1, x = 5) => {
      const plan = planOf({ piece: `alley/${piece}`, x: 5, z: 4 });
      const all = reactiveIn(plan, NO_SHIFT);
      const hit = touched(
        ...([all, { x, y: high, z: 7 }, { x, y: high, z: 1 }] as const),
      );
      return hit && all[hit.at]!.kind;
    };
    expect(kinds("bouche-incendie", 0.5)).toBe("leak");
    expect(kinds("chateau-eau", 2)).toBe("leak");
    expect(kinds("cabine")).toBe("ring");
    expect(kinds("machine-sous", 1.1, 5.3)).toBe("coins");
    expect(kinds("classeurs")).toBe("sheets");
    expect(kinds("kiosque", 0.8)).toBe("sheets");
    expect(kinds("kiosque", 1.6)).toBe("sheets");
    // (mais pas son toit)
    expect(kinds("kiosque", 2.4)).toBeNull();
    expect(kinds("boites-lettres", 1.3)).toBe("sheets");
    expect(kinds("cuve-lessive", 0.4)).toBe("suds");
    expect(kinds("baignoire", 0.4)).toBe("suds");
    expect(kinds("piano", 0.9)).toBe("chord");
    expect(kinds("contrebasse", 0.5)).toBe("chord");
    expect(kinds("batterie", 0.5)).toBe("drum");
    expect(kinds("poubelles", 0.5, 4.7)).toBe("trash");
    expect(kinds("caisse-poisson", 0.2)).toBe("trash");
    expect(kinds("chat", 0.3)).toBe("meow");
    expect(kinds("pigeon", 0.1)).toBe("coo");
    expect(kinds("horloge-parquet")).toBe("chime");
    expect(kinds("horloge", 2)).toBe("chime");
  });

  it("sur la Planète K, une balle suffit à réveiller le décor", () => {
    const kinds = (piece: string, high = 1, y = 0, x = 5) => {
      const plan = planOf({ piece: `planet/${piece}`, x: 5, z: 4, y });
      const all = reactiveIn(plan, NO_SHIFT);
      const hit = touched(
        ...([all, { x, y: high, z: 7 }, { x, y: high, z: 1 }] as const),
      );
      return hit && all[hit.at]!.kind;
    };
    expect(kinds("distributeur")).toBe("sand");
    expect(kinds("chateaux", 0.8)).toBe("sand");
    expect(kinds("carte-sable", 0.86)).toBe("sand");
    expect(kinds("citerne")).toBe("leak");
    expect(kinds("ecran-alien", 1.5, 1)).toBe("goo");
    expect(kinds("reacteur")).toBe("goo");
    expect(kinds("console-alien", 1.05)).toBe("goo");
    expect(kinds("oeuf", 0.1)).toBe("gloop");
    expect(kinds("cocon", 0.6)).toBe("gloop");
    expect(kinds("parasol", 3.5)).toBe("spores");
    expect(kinds("petit-parasol", 0.2)).toBe("spores");
    expect(kinds("radio", 0.6)).toBe("static");
    expect(kinds("generateur", 0.6)).toBe("clang");
    expect(kinds("fut", 0.6)).toBe("clang");
  });

  it("à Karaoké-chō, une balle suffit à réveiller le décor", () => {
    const kinds = (piece: string, high = 1, y = 0) => {
      const plan = planOf({ piece: `karaoke/${piece}`, x: 5, z: 4, y });
      const all = reactiveIn(plan, NO_SHIFT);
      const hit = touched(
        ...([all, { x: 5, y: high, z: 7 }, { x: 5, y: high, z: 1 }] as const),
      );
      return hit && all[hit.at]!.kind;
    };
    expect(kinds("pinces")).toBe("plush");
    expect(kinds("bornes")).toBe("arcade");
    expect(kinds("danse", 0.2)).toBe("arcade");
    expect(kinds("ecran-danse")).toBe("arcade");
    expect(kinds("tambour", 0.8)).toBe("drum");
    expect(kinds("distributeurs")).toBe("cans");
    expect(kinds("caisse")).toBe("coins");
    // (les voitures ont leurs propres bruits : game/cars-show.ts)
    expect(kinds("taxi", 0.7)).toBeNull();
    expect(kinds("chat", 0.3)).toBe("meow");
    // (l'image éclate, pas le meuble)
    expect(kinds("tele")).toBe("screen");
    expect(kinds("tele", 0.3)).toBeNull();
    expect(kinds("ecran-soldes", 2.5, 2)).toBe("screen");
    expect(kinds("citerne")).toBe("leak");
    expect(kinds("bassin", 0.4)).toBe("suds");
    expect(kinds("kiosque")).toBe("sheets");
  });

  it("chaque endroit est bien là où l'objet du kit a sa forme", () => {
    const kit = readKit(kitOnDisk());
    for (const [piece, traits] of Object.entries(REACTIONS)) {
      const places = kit.get(piece)!.flatMap((part) => [...part.places]);
      for (const { box } of traits) {
        if (!box) {
          expect(SHAPES[piece]?.boxes, piece).toBeDefined();
          continue;
        }
        // (à chacun de ses bords, le modèle a un sommet, dans l'endroit lui-même)
        for (let side = 0; side < 6; side++) {
          let near = Infinity;
          for (let i = 0; i < places.length; i += 3) {
            const inside = [0, 1, 2].every(
              (k) =>
                places[i + k]! > box[k]! - 0.005 &&
                places[i + k]! < box[k + 3]! + 0.005,
            );
            const off = Math.abs(places[i + (side % 3)]! - box[side]!);
            near = inside ? Math.min(near, off) : near;
          }
          // (le dos d'un écran est contre le mur, et sa dalle n'a pas d'épaisseur)
          if (!(piece === "tower/ecran-karaoke" && side === 2)) {
            expect(near, `${piece} ${side}`).toBeLessThan(0.005);
          }
        }
      }
    }
  });
});
