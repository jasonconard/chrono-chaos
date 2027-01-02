import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { TUNES } from "../../audio/tunes";
import { DEFAULTS, loadSettings, saveSettings } from "../../game/settings";
import { chosenTune } from "../../game/tune-choice";
import { MenuMusic } from "../../shared/menu-music";
import { MusicComponent } from "./music.component";

describe("le lecteur de musique", () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => localStorage.clear());

  const show = async (touched = true) => {
    if (touched) {
      TestBed.inject(MenuMusic);
      document.body.click();
    }
    const fixture = TestBed.createComponent(MusicComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (name: string) => {
      const button = [...page.querySelectorAll("button")].find(
        (b) =>
          b.getAttribute("aria-label") === name ||
          b.textContent!.includes(name),
      );
      button!.click();
      await fixture.whenStable();
    };
    const title = () => page.querySelector("h2")!.textContent!.trim();
    return { fixture, page, press, title };
  };

  it("montre tous les morceaux, avec leur carte, et celui qui joue", async () => {
    const { page, title } = await show();
    const all = [...page.querySelectorAll(".tunes button")];
    expect(all).toHaveLength(TUNES.length);
    expect(all[1]!.textContent).toContain("Cow-boy");
    expect(all[1]!.textContent).toContain("Trou-les-Mouches");
    expect(title()).toBe("Chrono Chaos");
    expect(all[0]!.getAttribute("aria-pressed")).toBe("true");
  });

  it("joue celui qu'on touche, passe au suivant et se met en pause", async () => {
    const { press, title } = await show();
    const music = TestBed.inject(MenuMusic);
    await press("Gothique");
    expect(title()).toBe("Gothique");
    await press("Morceau suivant");
    expect(title()).toBe("Kurosaki");
    await press("Pause");
    expect(music.playing()).toBe(false);
    await press("Lecture");
    expect(music.playing()).toBe(true);
  });

  it("page ouverte directement, le premier appui lance la musique", async () => {
    const { press } = await show(false);
    const music = TestBed.inject(MenuMusic);
    expect(music.playing()).toBe(false);
    await press("Lecture");
    expect(music.playing()).toBe(true);
  });

  it("à l'ouverture, un morceau est suivi d'un autre, sauf en boucle", async () => {
    const { press } = await show();
    const music = TestBed.inject(MenuMusic);
    expect(music.endless()).toBe(false);
    await press("En boucle");
    expect(music.endless()).toBe(true);
  });

  it("avance dans le morceau, et dit où il en est", async () => {
    const { fixture, page } = await show();
    const gauge = page.querySelector<HTMLInputElement>(
      "[aria-label='Avancée dans le morceau']",
    )!;
    expect(gauge.max).toBe("120");
    gauge.value = "65";
    gauge.dispatchEvent(new Event("input", { bubbles: true }));
    await fixture.whenStable();
    expect(TestBed.inject(MenuMusic).at()).toBe(65);
    expect(page.querySelector(".time")!.textContent).toContain("1:05");
  });

  it("règle le volume de la musique", async () => {
    const { page } = await show();
    const gauge = page.querySelector<HTMLInputElement>(
      "[aria-label='Volume de la musique']",
    )!;
    gauge.value = "30";
    gauge.dispatchEvent(new Event("input", { bubbles: true }));
    expect(loadSettings().music).toBe(30);
  });

  it("dit que la musique est à zéro, et la remet", async () => {
    saveSettings({ ...DEFAULTS, music: 0, volume: 0 });
    const { page, press } = await show();
    const music = TestBed.inject(MenuMusic);
    music.toggle();
    expect(page.textContent).toContain("La musique est à zéro");
    await press("Remettre le son");
    expect(music.playing()).toBe(true);
    expect(loadSettings()).toEqual(DEFAULTS);
    expect(page.textContent).not.toContain("La musique est à zéro");
  });

  it("choisit où entendre le morceau, et remet tout d'origine", async () => {
    const { page, press } = await show();
    await press("Karaoké");
    await press("Utiliser pour…");
    expect(page.querySelector("h1")!.textContent).toContain(
      "« Karaoké » pour…",
    );
    const place = (name: string) =>
      [...page.querySelectorAll(".places button")].find((b) =>
        b.textContent!.includes(name),
      )!;
    expect(place("Karaoké-chō").getAttribute("aria-pressed")).toBe("true");
    expect(place("Bourbon Alley").textContent).toContain("Bourbon");
    await press("Bourbon Alley");
    expect(chosenTune("alley")).toBe("karaoke");
    expect(place("Bourbon Alley").getAttribute("aria-pressed")).toBe("true");
    // (décocher rend la musique d'origine ; la sienne ne s'enlève pas)
    await press("Bourbon Alley");
    expect(chosenTune("alley")).toBe("bourbon");
    await press("Karaoké-chō");
    expect(chosenTune("karaoke")).toBe("karaoke");
    await press("Les menus");
    await press("Tout remettre d’origine");
    expect(chosenTune("menus")).toBe("neon");
    await press("Retour");
    expect(page.querySelector("h1")!.textContent).toContain("Musique");
  });

  it("revient à l'accueil", async () => {
    const go = vi.spyOn(TestBed.inject(Router), "navigate");
    const { press } = await show();
    await press("Retour");
    expect(go).toHaveBeenCalledWith(["/"]);
  });
});
