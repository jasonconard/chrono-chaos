import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { Guard } from "../../sim/guard";
import { WatchTrial } from "../../game/watch-trial";
import { GuardsComponent, thoughtOf } from "./guards.component";

describe("la page d'essai des gardes", () => {
  const show = async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(GuardsComponent);
    await fixture.whenStable();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  };

  it("montre les deux gardes, leur état et ce qu'ils pensent", async () => {
    const { page } = await show();
    const cards = [...page.querySelectorAll(".card")];
    expect(cards.length).toBe(2);
    expect(cards[0]!.textContent).toContain("Tranquille");
    expect(cards[0]!.textContent).toContain("Ne pense pas à vous");
  });

  it("isole les pensées d'un garde, puis les remontre toutes", async () => {
    const { page, fixture } = await show();
    const card = page.querySelector<HTMLButtonElement>(".card")!;
    card.click();
    await fixture.whenStable();
    expect(card.getAttribute("aria-pressed")).toBe("true");
    card.click();
    await fixture.whenStable();
    expect(card.getAttribute("aria-pressed")).toBe("false");
  });

  it("s'accroupit au bouton ou à la touche C", async () => {
    const { page, fixture } = await show();
    const label = () => page.querySelector(".row button")!.textContent!.trim();
    expect(label()).toBe("S’accroupir");
    document.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyC" }));
    await fixture.whenStable();
    expect(label()).toBe("Se relever");
  });

  it("dit de combien il se trompe", () => {
    const { guards } = new WatchTrial();
    const guard: Guard = guards[0]!;
    expect(thoughtOf(guard, 7.4)).toBe("Se trompe de 7 m");
    expect(thoughtOf(guard, 0.6)).toBe("Sait où vous êtes");
    guard.wary = true;
    expect(thoughtOf(guard, null)).toBe("Reste méfiant");
  });
});
