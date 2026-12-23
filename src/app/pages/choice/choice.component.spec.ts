import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { loadLoadout } from "../../game/loadout";
import { CASTS } from "../../sim/cast";
import { WEAPONS } from "../../sim/armory";
import { MAP_IDS } from "../../sim/maps";
import { ChoiceComponent } from "./choice.component";

describe("l'écran de choix", () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => localStorage.clear());

  const show = async (retour?: string) => {
    const fixture = TestBed.createComponent(ChoiceComponent);
    fixture.componentRef.setInput("retour", retour);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (text: string) => {
      [...page.querySelectorAll("button")]
        .find((b) => b.textContent?.includes(text))!
        .click();
      await fixture.whenStable();
    };
    return { page, press };
  };

  it("montre toute la troupe et retient le personnage", async () => {
    const { page, press } = await show();
    expect(page.querySelectorAll(".grid button")).toHaveLength(CASTS.length);
    await press("Hana");
    expect(loadLoadout().cast).toBe("hana");
    expect(
      page.querySelector(".grid [aria-pressed=true]")?.textContent,
    ).toMatch("Hana");
    await press("Au hasard");
    expect(loadLoadout().cast).toBeNull();
    expect(page.querySelector(".paper")?.textContent).toContain("Surprise");
    expect(page.querySelector(".grid [aria-pressed=true]")).toBeNull();
  });

  it("remplit les cinq places l'une après l'autre", async () => {
    const { page, press } = await show();
    await press("Armes");
    expect(page.querySelectorAll(".grid button")).toHaveLength(WEAPONS.length);
    await press("Katana");
    await press("Dynamite");
    expect(loadLoadout().set.slice(0, 2)).toEqual(["katana", "dynamite"]);
    expect(page.querySelectorAll(".slots button")).toHaveLength(5);
  });

  it("propose de rejouer aussitôt quand on vient d'une partie", async () => {
    const router = TestBed.inject(Router);
    const go = vi.spyOn(router, "navigate").mockResolvedValue(true);
    const { press } = await show("jeu");
    await press("Jouer");
    expect(go).toHaveBeenCalledWith(["/jeu"]);
    expect((await show()).page.textContent).not.toContain("Jouer");
  });

  it("tire un set au hasard", async () => {
    const { press } = await show();
    await press("Armes");
    const before = loadLoadout().set;
    await press("Set au hasard");
    expect(loadLoadout().set).not.toEqual(before);
  });

  it("choisit la carte, ou la laisse au hasard", async () => {
    const { page, press } = await show();
    await press("Carte");
    expect(page.querySelectorAll(".maps button")).toHaveLength(MAP_IDS.length);
    await press("Froidecuisse");
    expect(loadLoadout().map).toBe("castle");
    await press("Au hasard");
    expect(loadLoadout().map).toBeNull();
    expect(page.querySelector(".maps [aria-pressed=true]")).toBeNull();
  });
});
