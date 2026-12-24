import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { loadLoadout } from "../../game/loadout";
import { UiFeel } from "../../shared/ui-feel";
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

  it("ne montre aucun personnage, seulement les chemins du jeu", async () => {
    localStorage.setItem("fps-loadout", '{"cast":"rosa","map":"castle"}');
    const { page } = await show();
    expect(page.querySelectorAll('img[src*="menu/cast/"]')).toHaveLength(0);
    expect(page.textContent).not.toContain("Rosa");
    expect(button(page, "Partie rapide")!.textContent).toContain(
      "Froidecuisse",
    );
    const links = [...page.querySelectorAll("a")].map(
      (a) =>
        `${a.ariaLabel ?? a.getAttribute("aria-label") ?? a.textContent!.trim()} ${a.getAttribute("href")}`,
    );
    expect(links).toEqual([
      expect.stringMatching(/^Arcade.*\/arcade$/),
      expect.stringMatching(/^En ligne.*\/en-ligne$/),
      expect.stringMatching(
        /^Personnages 65, et les vôtres \/arcade\?etape=perso$/,
      ),
      "Réglages /reglages",
    ]);
  });

  describe("l'horloge", () => {
    beforeEach(() =>
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }),
    );
    afterEach(() => {
      vi.useRealTimers();
      localStorage.clear();
    });

    const open = () => {
      const fixture = TestBed.createComponent(TitleComponent);
      fixture.detectChanges();
      const page = fixture.nativeElement as HTMLElement;
      const wait = (ms: number) => {
        vi.advanceTimersByTime(ms);
        fixture.detectChanges();
      };
      const plate = () =>
        page.querySelector<HTMLButtonElement>("button.plate")!;
      const mark = () =>
        [...page.querySelectorAll(".marks i")].findIndex((i) =>
          i.classList.contains("on"),
        );
      return { fixture, page, wait, plate, mark };
    };

    it("fait sentir le parasite, sauf si l'on demande moins de mouvement", () => {
      const buzz = vi.spyOn(TestBed.inject(UiFeel), "buzz");
      const { wait } = open();
      wait(7900);
      expect(buzz).not.toHaveBeenCalled();
      wait(200);
      expect(buzz.mock.calls).toEqual([["glitch"]]);
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      wait(9000);
      expect(buzz).toHaveBeenCalledTimes(1);
    });

    it("part de la carte choisie et en montre une autre toutes les 8 s", () => {
      localStorage.setItem("fps-loadout", '{"map":"tower"}');
      const { page, wait, plate, mark } = open();
      expect(plate().textContent).toContain("Tour Kurosaki");
      expect(mark()).toBe(2);
      wait(7900);
      expect(page.querySelector(".tear")).toBeNull();
      wait(200);
      expect(page.querySelector(".tear")).not.toBeNull();
      expect(plate().textContent).toContain("Tour Kurosaki");
      wait(1000);
      expect(page.querySelector(".tear")).toBeNull();
      expect(plate().textContent).toContain("Bourbon Alley");
      expect(mark()).toBe(3);
      wait(8000);
      wait(1000);
      expect(plate().textContent).toContain("Planète K");
      wait(8000);
      wait(1000);
      expect(plate().textContent).toContain("Villa Sépulcre");
      wait(8000);
      wait(1000);
      expect(plate().textContent).toContain("Trou-les-Mouches");
    });

    it("change sans parasite quand on demande moins de mouvement", () => {
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      const { page, wait, plate } = open();
      wait(8000);
      expect(page.querySelector(".tear")).toBeNull();
      expect(plate().textContent).toContain("Froidecuisse");
    });

    it("ouvre les règles sur la carte montrée, et la retient", () => {
      localStorage.setItem("fps-loadout", '{"cast":"rosa","map":null}');
      const go = vi.spyOn(TestBed.inject(Router), "navigate");
      go.mockResolvedValue(true);
      const { wait, plate } = open();
      wait(8000);
      wait(1000);
      plate().click();
      expect(go).toHaveBeenCalledWith(["/arcade"], {
        queryParams: { etape: "regles" },
      });
      expect(loadLoadout()).toMatchObject({ cast: "rosa", map: "castle" });
    });

    it("s'arrête quand la page est cachée ou quittée", () => {
      const hidden = vi.spyOn(document, "hidden", "get");
      const { fixture, wait, plate } = open();
      wait(8100);
      hidden.mockReturnValue(true);
      document.dispatchEvent(new Event("visibilitychange"));
      expect(vi.getTimerCount()).toBe(0);
      wait(60_000);
      expect(plate().textContent).toContain("Trou-les-Mouches");
      hidden.mockReturnValue(false);
      document.dispatchEvent(new Event("visibilitychange"));
      wait(8000);
      wait(1000);
      expect(plate().textContent).toContain("Froidecuisse");
      fixture.destroy();
      document.dispatchEvent(new Event("visibilitychange"));
      expect(vi.getTimerCount()).toBe(0);
    });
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
