import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { COPIES } from "../../craft/copies";
import { GUSTAVE } from "../../craft/sample-small";
import { SAMPLES } from "../../craft/samples";
import { MemoryShelf, SHELF, type SavedMap } from "../../game/map-shelf";
import { MAPS, MAP_IDS } from "../../sim/maps";
import { NewMapComponent } from "./new-map.component";

const saved = (id: string, name: string, more: Partial<SavedMap> = {}) => ({
  ...{ id, name, plan: { ...GUSTAVE, name }, photo: "", before: null },
  ...{ touched: id.charCodeAt(0), ...more },
});

describe("une nouvelle carte", () => {
  const show = async (...maps: SavedMap[]) => {
    const shelf = new MemoryShelf();
    for (const map of maps) {
      await shelf.put(map);
    }
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SHELF, useValue: shelf }],
    });
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    const fixture = TestBed.createComponent(NewMapComponent);
    await fixture.whenStable();
    const settle = async () => {
      await new Promise((done) => setTimeout(done));
      await fixture.whenStable();
    };
    await settle();
    const page = fixture.nativeElement as HTMLElement;
    const button = (name: string) =>
      [...page.querySelectorAll<HTMLButtonElement>("button, a")].find((one) =>
        one.textContent!.includes(name),
      )!;
    const press = async (name: string) => {
      button(name).click();
      await settle();
    };
    /** Règle une jauge, comme le doigt */
    const slide = async (name: string, to: number) => {
      const gauge = [...page.querySelectorAll("input")].find(
        (one) => one.getAttribute("aria-label") === name,
      )!;
      gauge.valueAsNumber = to;
      gauge.dispatchEvent(new Event("input", { bubbles: true }));
      await fixture.whenStable();
      return gauge;
    };
    return { shelf, go, page, button, press, slide };
  };

  it("part d'un terrain vide à la taille choisie, déjà enregistré", async () => {
    const { shelf, go, press, slide } = await show();
    await slide("Largeur", 63);
    await slide("Longueur", 27);
    await press("Créer");
    const [map] = await shelf.all();
    expect(map).toMatchObject({ name: "Ma carte", before: null });
    expect(map!.plan).toMatchObject({
      ...{ name: "Ma carte", halls: [], ground: { x: 0, z: 0, w: 63, d: 27 } },
    });
    expect(go).toHaveBeenCalledWith(["/editeur"], {
      ...{ queryParams: { id: map!.id }, replaceUrl: true },
    });
  });

  it("va de 20 à 80 m de chaque côté, au mètre près", async () => {
    const { page, slide } = await show();
    const wide = await slide("Largeur", 80);
    expect([wide.min, wide.max, wide.step]).toEqual(["20", "80", "1"]);
    expect(wide.valueAsNumber).toBe(80);
    expect(wide.style.getPropertyValue("--at")).toBe("100%");
    expect(wide.getAttribute("aria-valuetext")).toBe("80 m");
    await slide("Longueur", 20);
    const said = [...page.querySelectorAll("output")].map((one) =>
      one.textContent!.trim(),
    );
    expect(said).toEqual(["80 m", "20 m"]);
    // (le terrain se dessine à ses proportions)
    const field = page.querySelector<HTMLElement>(".field")!;
    expect([field.style.width, field.style.height]).toEqual(["100%", "25%"]);
  });

  it("copie un modèle sous un nom libre", async () => {
    const { shelf, page, press } = await show();
    await press("Un modèle");
    await press(GUSTAVE.name);
    // (la taille est celle du modèle)
    expect(page.querySelector("input")).toBeNull();
    await press("Créer");
    await press("Créer");
    const maps = await shelf.all();
    expect(maps.map(({ name }) => name).sort()).toEqual([
      ...[GUSTAVE.name, `${GUSTAVE.name} 2`],
    ]);
    expect(maps[0]!.plan!.name).toBe(maps[0]!.name);
    expect(maps[0]!.plan!.halls).toEqual(GUSTAVE.halls);
  });

  it("propose douze modèles, les sept univers et leurs mélanges", async () => {
    const { shelf, page, press } = await show();
    await press("Un modèle");
    const picture = () => page.querySelector("img")!.getAttribute("src");
    for (const id of [
      "petite",
      "moyenne",
      "grande",
      "tour",
      "mixte",
      "chateau",
      "epoques",
      "villa",
      "ruelle",
      "planete",
      "karaoke",
      "univers",
    ] as const) {
      await press(SAMPLES[id].name);
      expect(picture()).toBe(`assets/editor/${id}-carte.webp`);
    }
    expect(page.textContent).toContain("Les sept univers réunis");
    await press(SAMPLES.epoques.name);
    expect(page.textContent).toContain("Trois siècles empilés");
    await press("Créer");
    const [{ plan }] = (await shelf.all()) as [SavedMap];
    const dresses = plan!.halls.map(({ dress }) => dress);
    expect(dresses).toEqual(
      expect.arrayContaining(["saloon", "tower/lobby", "castle/hall"]),
    );
  });

  it("propose quatre départs, et mène au hasard", async () => {
    const { page, button } = await show();
    const tiles = [...page.querySelectorAll(".map b")];
    expect(tiles.map((one) => one.textContent)).toEqual([
      ...["Terrain vide", "Un modèle", "Au hasard", "Copier une carte"],
    ]);
    expect(button("Au hasard").getAttribute("href")).toBe("/cartes/hasard");
  });

  it("donne au terrain vide le sol choisi", async () => {
    const { shelf, press } = await show();
    await press("Créer");
    await press("Neige");
    await press("Créer");
    const plans = (await shelf.all()).map(({ plan }) => plan!);
    // (celui d'une carte neuve ne s'écrit pas)
    expect(plans.map(({ mood }) => mood?.horizon).sort()).toEqual([
      ...["castle", undefined],
    ]);
  });

  it("copie une des siennes, la dernière touchée d'abord", async () => {
    const origin = { key: "k", by: "Max", changed: false };
    const { shelf, go, page, press } = await show(
      saved("a", "Le Bar"),
      saved("b", "Le Ravin", { origin, photo: "data:image/webp;base64,AA" }),
      saved("c", "Abîmée", { plan: null }),
    );
    await press("Copier une carte");
    const names = () =>
      [...page.querySelectorAll(".mine button")].map((one) =>
        one.textContent!.trim(),
      );
    expect(names().slice(-2)).toEqual(["Le Ravin", "Le Bar"]);
    await press("Le Ravin");
    expect(page.querySelector("[aria-pressed=true] img")).not.toBeNull();
    await press("Créer");
    const copy = (await shelf.all()).find(({ name }) => name === "Le Ravin 2")!;
    // (elle reste de son auteur)
    expect(copy.origin).toEqual(origin);
    expect(go).toHaveBeenLastCalledWith(["/editeur"], {
      ...{ queryParams: { id: copy.id }, replaceUrl: true },
    });
    await press("Le Bar");
    await press("Créer");
    expect((await shelf.all()).map(({ name }) => name)).toContain("Le Bar 2");
  });

  it("copie une carte du jeu, même sans avoir rien créé", async () => {
    // (déjà chargée : le premier téléchargement d'une copie peut prendre son temps)
    const town = await COPIES.town();
    const { shelf, go, page, press } = await show(saved("a", "Le Bar"));
    await press("Copier une carte");
    const names = [...page.querySelectorAll(".mine button")].map((one) =>
      one.textContent!.trim(),
    );
    // (celles du jeu d'abord, dans leur ordre)
    const official = MAP_IDS.map((id) => MAPS[id].name);
    expect(names).toEqual([...official, "Le Bar"]);
    expect(page.querySelector("[aria-pressed=true] img")).toHaveProperty(
      "src",
      expect.stringContaining("assets/menu/maps/town.webp"),
    );
    await press("Créer");
    const copy = (await shelf.all()).find(
      ({ name }) => name === "Trou-les-Mouches bis",
    )!;
    expect(copy.plan!.name).toBe(copy.name);
    expect(copy.plan!.halls).toEqual(town.halls);
    expect(copy.origin).toBeUndefined();
    expect(go).toHaveBeenLastCalledWith(["/editeur"], {
      ...{ queryParams: { id: copy.id }, replaceUrl: true },
    });
    await press("Créer");
    expect((await shelf.all()).map(({ name }) => name)).toContain(
      "Trou-les-Mouches bis 2",
    );
  });

  it("dit qu'une carte du jeu n'a pas pu se charger", async () => {
    vi.spyOn(COPIES, "castle").mockRejectedValue(new Error("hors ligne"));
    const { shelf, go, page, press } = await show();
    await press("Copier une carte");
    await press(MAPS.castle.name);
    await press("Créer");
    expect(page.querySelector("[role=alertdialog]")!.textContent).toContain(
      "Pas chargée",
    );
    expect(await shelf.all()).toEqual([]);
    expect(go).not.toHaveBeenCalled();
  });

  it("dit que l'appareil refuse la copie, et reste là", async () => {
    const { shelf, go, page, press } = await show(saved("a", "Le Bar"));
    vi.spyOn(shelf, "copy").mockResolvedValue(null);
    await press("Copier une carte");
    await press("Le Bar");
    await press("Créer");
    expect(page.querySelector("[role=alertdialog]")!.textContent).toContain(
      "Pas enregistré",
    );
    expect(go).not.toHaveBeenCalled();
    await press("Compris");
    expect(page.querySelector("[role=alertdialog]")).toBeNull();
  });
});
