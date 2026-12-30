import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { DEFAULTS, Settings } from "../game/settings";
import { allowGyro, wakeGyro } from "../shared/gyro-access";
import { MAP_IDS } from "../sim/maps";
import { SettingsPanelComponent } from "./settings-panel.component";

describe("le panneau des réglages", () => {
  beforeEach(() => {
    vi.stubGlobal("FpsFeel", {
      hasGyro: () => true,
      hasVibrator: () => true,
      vibrate: () => {},
    });
    wakeGyro();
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

  it("ne propose l'écart des yeux que pour une télé 3D", async () => {
    const eyes = (page: HTMLElement) =>
      [...page.querySelectorAll("label")].find((l) =>
        l.textContent!.includes("Écart des yeux"),
      );
    const flat = await show();
    expect(eyes(flat.page)).toBeUndefined();
    flat.page
      .querySelector<HTMLElement>('[aria-label="Télé 3D"] button:last-child')!
      .click();
    expect(flat.saved.at(-1)!.stereo).toBe(true);
    const { page, saved } = await show({ ...DEFAULTS, stereo: true });
    expect(eyes(page)!.querySelector("output")!.textContent).toBe("7 cm");
    const input = eyes(page)!.querySelector("input")!;
    input.stepDown();
    input.dispatchEvent(new Event("input"));
    expect(saved.at(-1)!.eyes).toBe(6.5);
  });

  it("ne propose la visite en VR qu'avec un casque", async () => {
    const visit = async (found: boolean) => {
      vi.stubGlobal("navigator", {
        xr: { isSessionSupported: () => Promise.resolve(found) },
      });
      const fixture = TestBed.createComponent(SettingsPanelComponent);
      fixture.componentRef.setInput("settings", DEFAULTS);
      fixture.componentRef.setInput("lab", true);
      await fixture.whenStable();
      const page = fixture.nativeElement as HTMLElement;
      return page.querySelectorAll('[aria-label="Visite en VR"] a').length;
    };
    expect(await visit(false)).toBe(0);
    expect(await visit(true)).toBe(MAP_IDS.length);
  });

  it("dit « Non » au premier cran", async () => {
    const { gauge } = await show({ ...DEFAULTS, gyro: 0 });
    expect(gauge.querySelector("output")!.textContent).toBe("Non");
  });

  describe("dans un navigateur qui demande l'accord", () => {
    const ask = vi.fn<() => Promise<string>>();
    const open = async (known: "ask" | "granted", gyro = 0) => {
      vi.stubGlobal("FpsFeel", undefined);
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      vi.stubGlobal("DeviceMotionEvent", { requestPermission: ask });
      ask.mockReset();
      if (known === "ask") {
        ask.mockRejectedValueOnce(new Error("sans appui"));
      } else {
        ask.mockResolvedValueOnce("granted");
      }
      await allowGyro();
      return show({ ...DEFAULTS, gyro });
    };
    const row = (page: HTMLElement) =>
      page.querySelector<HTMLElement>('[aria-label="Gyroscope"]');

    it("montre un bouton, puis allume le gyroscope une fois accepté", async () => {
      const { page, saved } = await open("ask");
      ask.mockResolvedValueOnce("granted");
      row(page)!.querySelector("button")!.click();
      // (demandé pendant l'appui même, sinon Safari refuse)
      expect(ask).toHaveBeenCalledTimes(2);
      await vi.waitFor(() => expect(saved.at(-1)?.gyro).toBe(8));
      await vi.waitFor(() => expect(row(page)).toBeNull());
      expect(page.textContent).toContain("Gyroscope");
    });

    it("garde la vitesse déjà choisie", async () => {
      const { page, saved } = await open("ask", 12);
      ask.mockResolvedValueOnce("granted");
      row(page)!.querySelector("button")!.click();
      await vi.waitFor(() => expect(saved.at(-1)?.gyro).toBe(12));
    });

    it("explique quoi faire après un refus", async () => {
      const { page, saved } = await open("ask");
      ask.mockResolvedValueOnce("denied");
      row(page)!.querySelector("button")!.click();
      await vi.waitFor(() =>
        expect(row(page)!.textContent).toContain("Refusé"),
      );
      expect(row(page)!.querySelector("button")).toBeNull();
      expect(saved.at(-1)!.gyro).toBe(0);
    });

    it("montre la jauge si l'accord est déjà donné", async () => {
      const { page, gauge } = await open("granted");
      expect(row(page)).toBeNull();
      expect(gauge.querySelector("input")).not.toBeNull();
    });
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

  it("passe en plein écran sur ordinateur, et suit la touche Échap", async () => {
    const enter = vi.fn(() => Promise.resolve());
    const leave = vi.fn(() => Promise.resolve());
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("FpsFeel", undefined);
    Object.assign(document.documentElement, { requestFullscreen: enter });
    Object.assign(document, { exitFullscreen: leave });
    const screen = (element: Element | null) => {
      vi.spyOn(document, "fullscreenElement", "get").mockReturnValue(element);
      document.dispatchEvent(new Event("fullscreenchange"));
    };
    const chosen = (page: HTMLElement) =>
      page
        .querySelector('[aria-label="Plein écran"] [aria-pressed=true]')!
        .textContent!.trim();
    Object.defineProperty(document, "fullscreenElement", {
      ...{ configurable: true, get: () => null },
    });
    const { page, saved } = await show();
    expect(chosen(page)).toBe("Non");
    pick(page, "Plein écran", "Oui");
    expect(enter).toHaveBeenCalledTimes(1);
    screen(document.documentElement);
    await vi.waitFor(() => expect(chosen(page)).toBe("Oui"));
    pick(page, "Plein écran", "Non");
    expect(leave).toHaveBeenCalledTimes(1);
    screen(null);
    await vi.waitFor(() => expect(chosen(page)).toBe("Non"));
    // (rien à garder : au prochain lancement, le navigateur repart en fenêtre)
    expect(saved).toEqual([]);
    vi.restoreAllMocks();
  });
});
