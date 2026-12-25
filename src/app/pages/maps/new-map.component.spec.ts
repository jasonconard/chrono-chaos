import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { GUSTAVE } from "../../craft/sample-small";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { NewMapComponent } from "./new-map.component";

describe("une nouvelle carte", () => {
  const show = async () => {
    const shelf = new MemoryShelf();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SHELF, useValue: shelf }],
    });
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    const fixture = TestBed.createComponent(NewMapComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (name: string) => {
      [...page.querySelectorAll("button")]
        .find((one) => one.textContent!.includes(name))!
        .click();
      await new Promise((done) => setTimeout(done));
      await fixture.whenStable();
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
    return { shelf, go, page, press, slide };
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
});
