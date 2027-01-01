import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { SAMPLES } from "../../craft/samples";
import { loadLoadout } from "../../game/loadout";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { UiFeel } from "../../shared/ui-feel";
import { VERSION_NAME } from "../../shared/release-notes";
import { TitleComponent } from "./title.component";

describe("l'écran titre", () => {
  let shelf: MemoryShelf;
  beforeEach(() => {
    // (jsdom n'a pas matchMedia)
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    shelf = new MemoryShelf();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SHELF, useValue: shelf }],
    });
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
        /^Personnages 76, et les vôtres \/arcade\?etape=perso$/,
      ),
      expect.stringMatching(/^Ligue Et défis.*\/ligue$/),
      expect.stringMatching(/^Éditeur de cartes.*\/cartes$/),
      "Réglages /reglages",
      "Profil /profil",
      "Musique /musique",
    ]);
  });

  it("propose la VR dans un casque, pas sur un téléphone", async () => {
    const shown = async (userAgent: string) => {
      const xr = { isSessionSupported: () => Promise.resolve(true) };
      vi.stubGlobal("navigator", { ...navigator, userAgent, xr });
      const { page } = await show();
      return page.querySelector('a[href="/casque"]') !== null;
    };
    expect(await shown("Mozilla/5.0 (Linux; Android 14; Pixel 8)")).toBe(false);
    expect(await shown("X11; Linux; Quest 3 OculusBrowser/40")).toBe(true);
  });

  it("rejoue sur une carte inventée, si l'on en a pris une dans l'Arcade", async () => {
    localStorage.setItem("fps-loadout", '{"map":"castle","invented":true}');
    const go = vi.spyOn(TestBed.inject(Router), "navigate");
    go.mockResolvedValue(true);
    const { page } = await show();
    const quick = button(page, "Partie rapide")!;
    expect(quick.textContent).toContain("carte inventée");
    expect(quick.textContent).not.toContain("Froidecuisse");
    quick.click();
    await new Promise((done) => setTimeout(done));
    expect(go).toHaveBeenLastCalledWith(["/jeu"], {
      queryParams: { inventee: "oui" },
    });
    // (choisir une autre carte y met fin)
    page.querySelector<HTMLButtonElement>("button.plate")!.click();
    expect(loadLoadout().invented).toBe(false);
    localStorage.clear();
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
      expect(plate().textContent).toContain("Karaoké-chō");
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

  describe("avec une carte de l'appareil", () => {
    afterEach(() => localStorage.clear());

    const start = async (rules = "{}") => {
      localStorage.setItem("fps-loadout", '{"map":"castle","mine":"a"}');
      localStorage.setItem("fps-rules", rules);
      const go = vi.spyOn(TestBed.inject(Router), "navigate");
      go.mockResolvedValue(true);
      const { fixture, page } = await show();
      const settle = async () => {
        await new Promise((done) => setTimeout(done));
        await fixture.whenStable();
      };
      const main = page.querySelector<HTMLButtonElement>(".button-main")!;
      await vi.waitFor(() => expect(main.textContent).not.toContain("…"));
      return { page, go, main, settle };
    };
    const put = (plan: unknown) =>
      shelf.put({
        ...{ id: "a", name: "Chez Zoé", photo: "", touched: 1, before: null },
        plan: plan as typeof SAMPLES.petite,
      });

    it("la nomme, et y joue", async () => {
      await put(SAMPLES.petite);
      const { go, main, settle } = await start();
      expect(main.textContent).toContain("Chez Zoé");
      main.click();
      await settle();
      expect(go).toHaveBeenLastCalledWith(["/jeu"], {
        queryParams: { carte: "a" },
      });
    });

    it("se passe d'elle si elle n'est plus là, ou plus lisible, ou sans ce mode", async () => {
      const cases = [
        [null, "{}"],
        [{ version: 99 }, "{}"],
        [SAMPLES.petite, '{"mode":"zones"}'],
      ] as const;
      for (const [plan, rules] of cases) {
        await (plan ? put(plan) : shelf.drop("a"));
        const { go, main, settle } = await start(rules);
        expect(main.textContent).toContain("Froidecuisse");
        main.click();
        await settle();
        expect(go).toHaveBeenLastCalledWith(["/jeu"]);
      }
    });

    it("la quitte pour celle de l'horloge", async () => {
      await put(SAMPLES.petite);
      const { page } = await start();
      page.querySelector<HTMLButtonElement>("button.plate")!.click();
      expect(loadLoadout()).toMatchObject({ map: "castle", mine: null });
    });
  });

  it("dit sa version, tout petit", async () => {
    const { page } = await show();
    expect(page.querySelector(".version")?.textContent).toBe(
      `v${VERSION_NAME}`,
    );
  });

  it("lance le jeu", async () => {
    const go = vi.spyOn(TestBed.inject(Router), "navigate");
    go.mockResolvedValue(true);
    const { page } = await show();
    page.querySelector<HTMLButtonElement>(".button-main")?.click();
    expect(go).toHaveBeenCalledWith(["/jeu"]);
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
