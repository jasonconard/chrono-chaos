import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { DEFAULTS, Settings } from "../game/settings";
import { SettingsPanelComponent } from "./settings-panel.component";

describe("le panneau des réglages", () => {
  beforeEach(() => {
    vi.stubGlobal("FpsFeel", {
      hasGyro: () => true,
      hasVibrator: () => true,
      vibrate: () => {},
    });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => vi.unstubAllGlobals());

  const show = async (settings: Settings = DEFAULTS) => {
    const fixture = TestBed.createComponent(SettingsPanelComponent);
    const saved: Settings[] = [];
    fixture.componentRef.setInput("settings", settings);
    fixture.componentInstance.changed.subscribe((next) => saved.push(next));
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const gauge = [...page.querySelectorAll("label")].find((l) =>
      l.textContent!.includes("Gyroscope"),
    )!;
    return { page, saved, gauge };
  };

  it("règle le gyroscope cran par cran", async () => {
    const { gauge, saved } = await show({ ...DEFAULTS, gyro: 8 });
    const input = gauge.querySelector("input")!;
    expect(gauge.querySelector("output")!.textContent).toBe("×2");
    input.stepUp();
    input.dispatchEvent(new Event("input"));
    expect(saved.at(-1)!.gyro).toBe(9);
  });

  it("dit « Non » au premier cran", async () => {
    const { gauge } = await show({ ...DEFAULTS, gyro: 0 });
    expect(gauge.querySelector("output")!.textContent).toBe("Non");
  });

  it("annonce la vibration forte sur le « Oui » des vibrations", async () => {
    const { page } = await show();
    const strong = page.querySelectorAll("[data-cue=rumble]");
    expect(strong).toHaveLength(1);
    expect(strong[0]!.textContent!.trim()).toBe("Oui");
    expect(strong[0]!.closest("[aria-label=Vibrations]")).not.toBeNull();
  });

  const pick = (page: HTMLElement, row: string, option: string) =>
    [...page.querySelectorAll<HTMLElement>(`[aria-label="${row}"] button`)]
      .find((button) => button.textContent!.trim() === option)!
      .click();

  it("ne montre les réglages d'essai qu'avec « Debug »", async () => {
    const plain = await show();
    expect(plain.page.textContent).not.toContain("Afficher les FPS");
    pick(plain.page, "Debug", "Oui");
    expect(plain.saved.at(-1)!.debug).toBe(true);
    const all = { ...DEFAULTS, debug: true, fps: true, unlock: true };
    const { page, saved } = await show(all);
    expect(page.textContent).toContain("Afficher les FPS");
    pick(page, "Debug", "Non");
    // (rien d'invisible ne reste allumé)
    expect(saved.at(-1)).toEqual(DEFAULTS);
  });

  it("laisse sortir du plein écran, là où il existe", async () => {
    expect((await show()).page.textContent).not.toContain("Plein écran");
    const leave = vi.fn(() => Promise.resolve());
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.stubGlobal("FpsFeel", undefined);
    Object.assign(document.documentElement, { requestFullscreen: vi.fn() });
    Object.assign(document, { exitFullscreen: leave });
    const { page, saved } = await show();
    pick(page, "Plein écran", "Non");
    expect(saved.at(-1)!.fullscreen).toBe(false);
    expect(leave).toHaveBeenCalled();
  });
});
