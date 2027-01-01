import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { Router, provideRouter } from "@angular/router";
import { record } from "../../game/ligue";
import { DEFAULTS, saveSettings } from "../../game/settings";
import { trialsOf } from "../../game/trials";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { LigueComponent } from "./ligue.component";

describe("l'écran « Ligue et défis »", () => {
  beforeEach(() => {
    localStorage.clear();
    // (jsdom n'a pas matchMedia)
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  const show = async (query: { epreuve?: string; famille?: string } = {}) => {
    const go = vi.spyOn(TestBed.inject(Router), "navigate");
    go.mockResolvedValue(true);
    const fixture = TestBed.createComponent(LigueComponent);
    fixture.componentRef.setInput("epreuve", query.epreuve);
    fixture.componentRef.setInput("famille", query.famille);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const button = (text: string) =>
      [...page.querySelectorAll("button")].find((b) =>
        (b.getAttribute("aria-label") ?? b.textContent).includes(text),
      );
    const pad = fixture.debugElement
      .query(By.directive(PadMenuDirective))
      .injector.get(PadMenuDirective);
    return { page, go, button, pad };
  };
  const medals = (page: HTMLElement, where: string) =>
    [...page.querySelectorAll(`${where} app-medal`)].map((one) =>
      one.getAttribute("aria-label")!.replace("Médaille : ", ""),
    );
  const won = (id: "amateur" | "pro", step: number, count = 6) =>
    trialsOf(id)
      .slice(0, count)
      .forEach((trial) => {
        record(trial, { won: true, score: trial.steps[step]! });
      });

  it("s'ouvre sur la première épreuve, prête à jouer", async () => {
    const { page, go, button } = await show();
    expect(page.querySelectorAll(".tiles button")).toHaveLength(7);
    expect(page.querySelector(".card h2")!.textContent).toContain(
      "Trou-les-Mouches",
    );
    expect(page.querySelector(".card")!.textContent).toContain("Mystère");
    expect(page.querySelector(".card")!.textContent).not.toContain("Barnabé");
    button("Jouer")!.click();
    expect(go).toHaveBeenLastCalledWith(["/jeu"], {
      queryParams: { epreuve: "bienvenue" },
    });
    button("Entraînement")!.click();
    expect(go).toHaveBeenLastCalledWith(["/jeu"], {
      queryParams: { mode: "cibles" },
    });
  });

  it("ouvre l'infiltration dès le début, et cache le chef à gagner", async () => {
    const { page, button } = await show({ famille: "stealth" });
    expect(page.querySelectorAll(".tiles button")).toHaveLength(1);
    const sheet = page.querySelector(".card")!.textContent;
    expect(sheet).toContain("Seul contre 7 gardes, à mains nues");
    expect(sheet).toContain("Mystère");
    expect(sheet).not.toContain("Ronflemard");
    expect(button("Jouer")).toBeDefined();
  });

  it("dit ce qui manque pour ouvrir une ligue ou un défi", async () => {
    const pro = await show({ famille: "pro" });
    expect(pro.button("Jouer")).toBeUndefined();
    expect(pro.page.querySelector(".why")!.textContent).toContain(
      "Encore 4 médailles en ligue Amateur",
    );
    const { page } = await show({ epreuve: "une-balle" });
    expect(page.querySelector(".why")!.textContent).toContain("À la poêle");
  });

  it("montre les médailles, le meilleur score et la récompense gagnée", async () => {
    won("amateur", 1, 1);
    const { page } = await show({ epreuve: "bienvenue" });
    expect(medals(page, ".tiles")[0]).toBe("Argent");
    expect(page.querySelectorAll(".card li.done")).toHaveLength(2);
    expect(page.querySelector(".best")!.textContent).toContain("d’avance");
    expect(page.querySelector(".card")!.textContent).toContain("Barnabé");
  });

  it("ne parle jamais de la quatrième médaille avant qu'elle soit gagnée", async () => {
    won("amateur", 2);
    const before = await show({ epreuve: "bienvenue" });
    expect(before.page.innerHTML).not.toMatch(/platin/i);
    expect(medals(before.page, ".card")).toEqual(["Bronze", "Argent", "Or"]);
    won("amateur", 3, 1);
    const after = await show({ epreuve: "bienvenue" });
    expect(medals(after.page, ".tiles")[0]).toBe("Platine");
    expect(medals(after.page, ".card")).toEqual([
      ...["Bronze", "Argent", "Platine"],
    ]);
  });

  it("s'ouvre sur la dernière ligue ouverte, et change avec L1 et R1", async () => {
    won("amateur", 0, 4);
    const { page, go, pad } = await show();
    expect(page.querySelector(".leagues [aria-current]")!.textContent).toMatch(
      /Pro/,
    );
    pad.turned.emit(1);
    expect(go.mock.lastCall![1]).toMatchObject({
      queryParams: { famille: "elite" },
    });
    pad.turned.emit(-1);
    expect(go.mock.lastCall![1]).toMatchObject({
      queryParams: { famille: "amateur" },
    });
  });

  it("ouvre tout quand on l'a demandé", async () => {
    saveSettings({ ...DEFAULTS, debug: true, unlock: true });
    const { button } = await show({ famille: "elite" });
    expect(button("Jouer")).toBeDefined();
  });
});
