import { beforeEach, describe, expect, it } from "vitest";
import type { Look } from "../sim/look";
import {
  Creation,
  LONGEST_NAME,
  MOST_CREATIONS,
  copyCreation,
  dropCreation,
  findCreation,
  loadCreations,
  portraitOf,
  putCreation,
} from "./creations";

const look: Look = {
  body: "femme",
  pieces: {
    ...{ yeux: "yeux-victoria", sourcils: "sourcils-victoria" },
    ...{ nez: "nez-victoria", bouche: "bouche-victoria" },
    ...{ visage: "visage-victoria", coiffure: "coiffure-carre" },
    ...{ haut: "haut-blouson", bas: "bas-jupe" },
    ...{ jambes: "jambes-nues", chaussures: "chaussures-baskets" },
  },
  colors: {
    ...{ peau: "#f6d6c2", cheveux: "#8a3a1c", iris: "#4f9a5a" },
    ...{ levres: "#b8443f", paupieres: "#8a6a9a" },
  },
  fabrics: {},
};
const one = (id: string): Creation => ({
  ...{ id, name: `Perso ${id}`, voice: "ada", look, portrait: "" },
});

describe("les personnages créés", () => {
  beforeEach(() => localStorage.clear());

  it("commencent par une liste vide", () => {
    expect(loadCreations()).toEqual([]);
  });

  it("se gardent, se modifient à leur place et s'effacent", () => {
    putCreation(one("a"));
    putCreation(one("b"));
    putCreation({ ...one("a"), name: "Zoé" });
    expect(loadCreations().map(({ name }) => name)).toEqual(["Zoé", "Perso b"]);
    dropCreation("a");
    expect(loadCreations().map(({ id }) => id)).toEqual(["b"]);
  });

  it("montrent leur portrait, ou à défaut celui de la troupe", () => {
    const portrait = "data:image/webp;base64,AAAA";
    putCreation({ ...one("a"), portrait });
    putCreation(one("b"));
    expect(portraitOf("rosa", "a")).toBe(portrait);
    expect(portraitOf("rosa", "b")).toBe("assets/menu/cast/rosa.webp");
    expect(portraitOf("rosa", null)).toBe("assets/menu/cast/rosa.webp");
  });

  it("s'arrêtent au nombre prévu, sans rien écraser", () => {
    for (let i = 0; i < MOST_CREATIONS; i++) {
      expect(putCreation(one(`${i}`))).toBe(true);
    }
    expect(putCreation(one("trop"))).toBe(false);
    expect(loadCreations()).toHaveLength(MOST_CREATIONS);
    expect(putCreation({ ...one("3"), name: "Oui" })).toBe(true);
  });

  it("se dupliquent sous un nom libre, portrait compris", () => {
    const portrait = "data:image/webp;base64,AAAA";
    putCreation({ ...one("a"), name: "Zoé", portrait });
    const copy = copyCreation("a")!;
    expect(copy).toEqual({ ...findCreation("a"), id: copy.id, name: "Zoé 2" });
    expect(copy.id).not.toBe("a");
    expect(copyCreation(copy.id)!.name).toBe("Zoé 3");
    expect(loadCreations().map(({ name }) => name)).toEqual([
      ...["Zoé", "Zoé 2", "Zoé 3"],
    ]);
    putCreation({ ...one("long"), name: "Maximilienne-A" });
    const { name } = copyCreation("long")!;
    expect(name).toBe("Maximilienne 2");
    expect(name.length).toBeLessThanOrEqual(LONGEST_NAME);
  });

  it("ne se dupliquent pas dans une liste pleine, ni s'ils n'existent plus", () => {
    expect(copyCreation("parti")).toBeNull();
    for (let i = 0; i < MOST_CREATIONS; i++) {
      putCreation(one(`${i}`));
    }
    expect(copyCreation("1")).toBeNull();
    expect(loadCreations()).toHaveLength(MOST_CREATIONS);
  });

  it("écartent un enregistrement abîmé et gardent les autres", () => {
    putCreation(one("a"));
    const saved = JSON.parse(localStorage.getItem("fps-creations")!);
    saved.push({ id: "b", name: "B", voice: "ada", look: { body: "x" } });
    saved.push({ ...one("c"), voice: "personne", portrait: "http://x/y.png" });
    localStorage.setItem("fps-creations", JSON.stringify(saved));
    const [, c, ...rest] = loadCreations();
    expect(rest).toEqual([]);
    // (voix inconnue : celle du corps ; portrait venu d'ailleurs : aucun)
    expect(c).toMatchObject({ id: "c", voice: "victoria", portrait: "" });
  });
});
