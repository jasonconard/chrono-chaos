// @ts-expect-error (les types de Node ne sont pas installés)
import { readdirSync } from "node:fs";
import { breaks } from "./breakables";
import { LAMPS } from "./lamps";
import { OBJECTS, objectOf } from "./objects";
import { ERAS } from "./blueprint";
import { EXTRAS } from "./extras";
import { PIECES } from "./pieces";
import { SHAPES } from "./shapes";

const ids = OBJECTS.map(({ id }) => id);

describe("les objets à poser", () => {
  it("chaque objet du kit a sa fiche, et une seule", () => {
    const extras = EXTRAS.map(({ id }) => id);
    expect([...ids].sort()).toEqual([...PIECES, ...extras].sort());
    expect(new Set(ids).size).toBe(ids.length);
    expect(objectOf("comptoir")?.name).toBe("Comptoir");
    expect(objectOf("licorne")).toBeUndefined();
  });

  it("chacun a sa vignette, et aucune n'est en trop", () => {
    const root = "src/assets/editor/objets";
    const files = (readdirSync(root, { recursive: true }) as string[]).filter(
      (file) => file.endsWith(".webp"),
    );
    expect(files.sort()).toEqual(ids.map((id) => `${id}.webp`).sort());
  });

  it("rien ne se confond avec le sol : un tapis ou une flaque dépasse un peu", () => {
    const flat = OBJECTS.filter(({ box }) => box[1] >= 0 && box[4] < 0.005);
    expect(flat.map(({ id }) => id)).toEqual([]);
  });

  it("dit son univers, comme son nom", () => {
    // (les figurants sont de tous les univers)
    const all = OBJECTS.filter(({ family }) => family !== "extras");
    for (const { id, era } of all) {
      const [first, rest] = id.split("/");
      expect([id, era]).toEqual([id, rest ? first : undefined]);
      expect(!era || ERAS.includes(era)).toBe(true);
    }
    const tower = OBJECTS.filter(({ era }) => era === "tower");
    expect(tower.length).toBeGreaterThanOrEqual(70);
    expect(objectOf("tower/photocopieuse")?.name).toBe("Photocopieuse");
    expect(tower.filter(({ triangles }) => triangles > 1500)).toEqual([]);
  });

  it("des noms courts, tous différents", () => {
    const names = OBJECTS.map(({ name }) => name);
    expect(names.filter((name) => name.length > 14)).toEqual([]);
    expect(new Set(names).size).toBe(names.length);
  });

  it("ce qui tient au mur sait par quel côté, et à quelle hauteur", () => {
    const hung = OBJECTS.filter(({ hold }) => hold === "wall");
    expect(hung.length).toBeGreaterThan(8);
    for (const { id, back, up } of hung) {
      expect([id, !!back, typeof up]).toEqual([id, true, "number"]);
    }
    // (ce qui s'y adosse aussi a un dos)
    for (const { id, back } of OBJECTS.filter(({ leans }) => leans)) {
      expect([id, !!back]).toEqual([id, true]);
    }
  });

  it("la boîte d'un solide contient ce qui arrête les corps et les balles", () => {
    for (const { id, box } of OBJECTS) {
      const { hull, boxes = [] } = SHAPES[id] ?? {};
      for (const part of [...(hull ? [hull] : []), ...boxes]) {
        const out = [0, 1, 2].filter(
          (k) => part[k]! < box[k]! || part[k + 3]! > box[k + 3]!,
        );
        expect([id, out]).toEqual([id, []]);
      }
    }
  });

  it("toutes les lampes sont sous « Lumières », sauf celles qui se cassent", () => {
    const lit = OBJECTS.filter(({ family }) => family === "lights");
    const others = Object.keys(LAMPS).filter((piece) => !breaks({ piece }));
    expect(lit.map(({ id }) => id).sort()).toEqual(others.sort());
  });
});
