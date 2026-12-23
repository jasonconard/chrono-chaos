import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { loadSettings } from "../../game/settings";
import { SettingsComponent } from "./settings.component";

describe("la page des réglages", () => {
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

  it("retient les choix, et ouvre la page de test avec les mesures", async () => {
    const fixture = TestBed.createComponent(SettingsComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (text: string) => {
      [...page.querySelectorAll("button")]
        .find((b) => b.textContent?.includes(text))!
        .click();
      await fixture.whenStable();
    };
    expect(page.textContent).not.toContain("Personnages et voix");
    const yes = (label: string) =>
      page
        .querySelector<HTMLElement>(
          `[aria-label="${label}"] button:last-child`,
        )!
        .click();
    yes("Mode gore");
    await fixture.whenStable();
    expect(loadSettings()).toMatchObject({ fps: false, gore: true });
    yes("Afficher les FPS");
    await fixture.whenStable();
    await press("Facile");
    expect(loadSettings()).toMatchObject({ fps: true, level: "easy" });
    expect(page.textContent).toContain("Personnages et voix");
    await press("Par défaut");
    expect(loadSettings()).toMatchObject({
      ...{ fps: false, gore: false, level: "normal" },
    });
  });
});
