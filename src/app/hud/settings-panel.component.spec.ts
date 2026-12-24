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
});
