import { TestBed } from "@angular/core/testing";
import type { DeathScene } from "../game/death-show";
import { DeathViewComponent } from "./death-view.component";

const show = async (scene: DeathScene, blood = "#b3121a", caption = "") => {
  const fixture = TestBed.createComponent(DeathViewComponent);
  fixture.componentRef.setInput("death", { scene, blood, caption });
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
};

describe("l'image de sa mort", () => {
  it("ferme deux paupières, sans une goutte de sang", async () => {
    const page = await show("eyes");
    expect(page.querySelectorAll(".lid").length).toBe(2);
    expect(page.querySelector(".blood")).toBeNull();
    expect(page.getAttribute("aria-hidden")).toBe("true");
  });

  it("coule de la couleur du personnage, sur toute la largeur", async () => {
    const page = await show("blood", "#7be03a");
    const blood = page.querySelector<HTMLElement>(".blood")!;
    expect(blood.style.getPropertyValue("--blood")).toBe("#7be03a");
    const drips = [...blood.querySelectorAll("i")].map(({ style }) => ({
      from: parseFloat(style.left),
      to: parseFloat(style.left) + parseFloat(style.width),
    }));
    expect(Math.min(...drips.map(({ from }) => from))).toBeLessThan(0.5);
    expect(Math.max(...drips.map(({ to }) => to))).toBeGreaterThan(98);
  });

  it("écrit au bas de la photo où il est tombé, et sous les coups de qui", async () => {
    const caption = "Trou-les-Mouches, eu par Barnabé";
    const page = await show("photo", "", caption);
    expect(page.querySelector(".caption")!.textContent).toBe(caption);
  });

  it("habille chaque scène, et finit en fondu hors du corps", async () => {
    expect((await show("tv")).querySelector(".beam")).not.toBeNull();
    expect((await show("iris")).querySelector(".iris")).not.toBeNull();
    expect((await show("soul")).querySelector(".halo")).not.toBeNull();
    for (const scene of ["third", "head", "soul", "foe"] as const) {
      expect((await show(scene)).querySelector(".out")).not.toBeNull();
    }
    expect((await show("eyes")).querySelector(".out")).toBeNull();
  });
});
