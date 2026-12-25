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
    return { shelf, go, page, press };
  };

  it("part d'un terrain vide à la taille choisie, déjà enregistré", async () => {
    const { shelf, go, press } = await show();
    await press("60 m");
    await press("Créer");
    const [map] = await shelf.all();
    expect(map).toMatchObject({ name: "Ma carte", before: null });
    expect(map!.plan).toMatchObject({
      ...{ name: "Ma carte", halls: [], ground: { x: 0, z: 0, w: 60, d: 60 } },
    });
    expect(go).toHaveBeenCalledWith(["/editeur"], {
      ...{ queryParams: { id: map!.id }, replaceUrl: true },
    });
  });

  it("copie un modèle sous un nom libre", async () => {
    const { shelf, page, press } = await show();
    await press(GUSTAVE.name);
    // (la taille est celle du modèle)
    expect(page.textContent).not.toContain("60 m");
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
