// @ts-expect-error (les types de Node ne sont pas installés)
import { readdirSync } from "node:fs";
import { LAMPS } from "./lamps";
import { OBJECTS, objectOf } from "./objects";
import { PIECES } from "./pieces";
import { SHAPES } from "./shapes";

const ids = OBJECTS.map(({ id }) => id);

describe("les objets à poser", () => {
  it("chaque objet du kit a sa fiche, et une seule", () => {
    expect([...ids].sort()).toEqual([...PIECES].sort());
    expect(new Set(ids).size).toBe(ids.length);
    expect(objectOf("comptoir")?.name).toBe("Comptoir");
    expect(objectOf("licorne")).toBeUndefined();
  });

  it("chacun a sa vignette, et aucune n'est en trop", () => {
    const files = readdirSync("src/assets/editor/objets") as string[];
    expect(files.sort()).toEqual(ids.map((id) => `${id}.webp`).sort());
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

  it("toutes les lampes sont sous « Lumières », sauf celle du bureau", () => {
    const lit = OBJECTS.filter(({ family }) => family === "lights");
    const others = Object.keys(LAMPS).filter((id) => id !== "bureau-sherif");
    expect(lit.map(({ id }) => id).sort()).toEqual(others.sort());
  });
});
