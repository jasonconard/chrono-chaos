import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { DEFAULTS, loadSettings, saveSettings } from "../../game/settings";
import { MAPS, MAP_IDS } from "../../sim/maps";
import { VERSION_NAME } from "../../shared/release-notes";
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

  it("dit la version et ses nouveautés", async () => {
    const fixture = TestBed.createComponent(SettingsComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const text = page.querySelector("[aria-label=Nouveautés]")!.textContent;
    expect(text).toContain(`Version ${VERSION_NAME}`);
  });

  it("propose de se balader seul dans chaque carte, avec « Debug »", async () => {
    saveSettings({ ...DEFAULTS, debug: true });
    const fixture = TestBed.createComponent(SettingsComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const links = [
      ...page.querySelectorAll<HTMLAnchorElement>("[aria-label=Balade] a"),
    ];
    expect(links.map((a) => a.textContent!.trim())).toEqual(
      MAP_IDS.map((id) => MAPS[id].name),
    );
    expect(links.at(-1)!.getAttribute("href")).toBe("/jeu?balade=karaoke");
  });

  it("ne propose de tout débloquer qu'avec « Debug »", async () => {
    const switches = async () => {
      const fixture = TestBed.createComponent(SettingsComponent);
      await fixture.whenStable();
      const page = fixture.nativeElement as HTMLElement;
      return page.querySelectorAll("[aria-label='Tout débloquer'] button");
    };
    expect(await switches()).toHaveLength(0);
    saveSettings({ ...DEFAULTS, debug: true });
    const [, yes] = await switches();
    (yes as HTMLElement).click();
    expect(loadSettings().unlock).toBe(true);
  });

  it("retient les choix, et ouvre la page de test avec « Debug »", async () => {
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
    yes("Debug");
    await fixture.whenStable();
    yes("Afficher les FPS");
    await fixture.whenStable();
    await press("Facile");
    expect(loadSettings()).toMatchObject({ fps: true, level: "easy" });
    expect(page.textContent).toContain("Personnages et voix");
    await press("Par défaut");
    expect(loadSettings()).toMatchObject({
      ...{ debug: false, fps: false, gore: false, level: "normal" },
    });
  });
});
