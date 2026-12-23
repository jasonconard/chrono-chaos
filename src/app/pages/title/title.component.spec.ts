import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { TitleComponent } from "./title.component";

describe("l'écran titre", () => {
  beforeEach(() => {
    // (jsdom n'a pas matchMedia)
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => vi.unstubAllGlobals());

  const show = async () => {
    const fixture = TestBed.createComponent(TitleComponent);
    await fixture.whenStable();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  };

  const button = (page: HTMLElement, text: string) =>
    [...page.querySelectorAll("button")].find((b) =>
      b.textContent?.includes(text),
    );

  it("montre la carte et le personnage choisis", async () => {
    localStorage.setItem("fps-loadout", '{"cast":"rosa"}');
    const { page } = await show();
    expect(page.textContent).toContain("Trou-les-Mouches");
    expect(page.querySelector(".hero")!.textContent).toContain("Rosa");
    expect(
      page.querySelector<HTMLImageElement>(".stage > img:last-child")!.src,
    ).toContain("rosa");
    // (jamais deux fois le même devant le portail)
    expect(page.querySelectorAll('.stage > img[src*="rosa"]')).toHaveLength(1);
    localStorage.setItem("fps-loadout", '{"cast":null}');
    expect((await show()).page.textContent).toContain("Au hasard");
    localStorage.clear();
  });

  it("lance le jeu", async () => {
    const go = vi.spyOn(TestBed.inject(Router), "navigate");
    go.mockResolvedValue(true);
    const { page } = await show();
    page.querySelector<HTMLButtonElement>(".button-main")?.click();
    expect(go).toHaveBeenCalledWith(["/jeu"], {
      queryParams: { mode: undefined },
    });
    button(page, "Cibles")?.click();
    expect(go).toHaveBeenCalledWith(["/jeu"], {
      queryParams: { mode: "cibles" },
    });
  });

  it("propose l'installation quand le navigateur l'offre", async () => {
    const { fixture, page } = await show();
    expect(page.textContent).not.toContain("Installer");
    const offer = {
      prompt: vi.fn(async () => undefined),
      userChoice: Promise.resolve({ outcome: "accepted" }),
    };
    Object.assign(window, { __installPrompt: offer });
    window.dispatchEvent(new Event("installpromptready"));
    await fixture.whenStable();
    const install = button(page, "Installer");
    expect(install?.textContent).toContain("Installer");
    install?.click();
    expect(offer.prompt).toHaveBeenCalled();
  });
});
