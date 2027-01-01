import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { HudState } from "../game/hud-state";
import { DEFAULTS, Settings } from "../game/settings";
import { TRIALS } from "../game/trials";
import type { MapId } from "../sim/maps";
import { PauseMenuComponent } from "./pause-menu.component";

describe("la pause", () => {
  beforeEach(() => {
    // (jsdom n'a pas matchMedia)
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => vi.unstubAllGlobals());

  const show = async (
    state: Partial<HudState>,
    visit?: MapId,
    built?: string,
    own = false,
  ) => {
    const fixture = TestBed.createComponent(PauseMenuComponent);
    const { componentRef, componentInstance } = fixture;
    componentRef.setInput("hud", {
      ...{ device: "touch", mode: "solo", goal: 10, score: 3, left: 134 },
      ...state,
    });
    componentRef.setInput("settings", DEFAULTS);
    componentRef.setInput("visit", visit ?? null);
    componentRef.setInput("built", built ?? null);
    componentRef.setInput("own", own);
    const changes: Settings[] = [];
    let resumed = 0;
    componentInstance.changed.subscribe((s) => changes.push(s));
    componentInstance.resumed.subscribe(() => resumed++);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (text: string) => {
      [...page.querySelectorAll("button")]
        .find((b) => b.textContent?.includes(text))!
        .click();
      await fixture.whenStable();
    };
    const escape = async () => {
      const event = new KeyboardEvent("keydown", { key: "Escape" });
      window.dispatchEvent(event);
      await fixture.whenStable();
    };
    return { page, press, escape, changes, resumed: () => resumed };
  };

  it("propose de rejouer un défi, et seulement un défi", async () => {
    const fixture = TestBed.createComponent(PauseMenuComponent);
    const { componentRef, componentInstance } = fixture;
    const hud = { device: "touch", mode: "solo", goal: 10, score: 3, left: 9 };
    componentRef.setInput("hud", hud);
    componentRef.setInput("settings", DEFAULTS);
    let again = 0;
    componentInstance.again.subscribe(() => again++);
    const page = fixture.nativeElement as HTMLElement;
    const button = async () => {
      await fixture.whenStable();
      return [...page.querySelectorAll("button")].find((one) =>
        one.textContent?.includes("Rejouer"),
      );
    };
    expect(await button()).toBeUndefined();
    componentRef.setInput("quest", true);
    expect(await button()).toBeDefined();
    componentRef.setInput("quest", false);
    componentRef.setInput("trial", TRIALS[0]);
    (await button())!.click();
    expect(again).toBe(1);
  });

  it("dit la musique de la partie, et en change", async () => {
    const fixture = TestBed.createComponent(PauseMenuComponent);
    const { componentRef, componentInstance } = fixture;
    const hud = { device: "touch", mode: "solo", goal: 10, score: 3, left: 9 };
    componentRef.setInput("hud", hud);
    componentRef.setInput("settings", DEFAULTS);
    const steps: number[] = [];
    componentInstance.tuned.subscribe((step) => steps.push(step));
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const line = () => page.querySelector("[aria-label=Musique]");
    expect(line()).toBeNull();
    componentRef.setInput("hud", { ...hud, tune: "bourbon" });
    await fixture.whenStable();
    expect(line()!.textContent).toContain("Bourbon");
    line()!
      .querySelectorAll("button")
      .forEach((button) => button.click());
    expect(steps).toEqual([-1, 1]);
    componentRef.setInput("settings", { ...DEFAULTS, music: 0 });
    await fixture.whenStable();
    expect(line()!.textContent).toContain("À zéro");
  });

  it("ramène à sa carte, à l'Arcade ou à l'accueil", async () => {
    const link = ({ page }: { page: HTMLElement }) => {
      const a = page.querySelector("a")!;
      return [a.textContent!.trim(), a.getAttribute("href")];
    };
    expect(link(await show({}))).toEqual(["Quitter la partie", "/"]);
    expect(link(await show({}, undefined, "abc"))).toEqual([
      ...["Revenir à ma carte", "/editeur?id=abc"],
    ]);
    expect(link(await show({}, undefined, undefined, true))).toEqual([
      ...["Quitter la partie", "/arcade"],
    ]);
  });

  it("rappelle ce que compte un défi, pas un nombre de points à atteindre", async () => {
    const seen = async (state: Partial<HudState>) =>
      (await show({ goal: 1, left: Infinity, played: 12, rival: "", ...state }))
        .page.textContent;
    expect(await seen({ score: 3, unit: "/ 8 anneaux" })).toContain(
      "3 / 8 anneaux, depuis 0:12",
    );
    const smash = {
      score: 5,
      unit: "points",
      rival: "restants",
      rivalScore: 7,
    };
    expect(await seen({ ...smash, left: 80 })).toContain(
      "5 points, 7 restants, encore 1:20",
    );
  });

  it("rappelle la partie et les commandes du périphérique utilisé", async () => {
    const touch = await show({});
    expect(touch.page.textContent).toContain("3 points sur 10, encore 2:14");
    expect(touch.page.textContent).toContain("Pouce gauche");
    const endless = await show({ left: Infinity, played: 75 });
    expect(endless.page.textContent).toContain("3 points sur 10, depuis 1:15");
    const teams = await show({ mode: "teams", rivalScore: 1 });
    expect(teams.page.textContent).toContain(
      "3 à 1, objectif 20".replace("20", "10"),
    );
    const last = await show({ mode: "survival", score: 1, rivalScore: 5 });
    expect(last.page.textContent).toContain("1 vie, 5 encore debout");
    const timed = await show({ mode: "countdown", left: 43, rivalScore: 5 });
    expect(timed.page.textContent).toContain(
      "0:43 à vivre, 3 victimes, 5 encore debout",
    );
    const pad = await show({ device: "gamepad", goal: null, score: 1 });
    expect(pad.page.textContent).toContain("Entraînement : 1 cible");
    expect(pad.page.textContent).toContain("Gâchette droite");
  });

  it("dit quelle carte on visite, et ramène aux réglages", async () => {
    const { page } = await show({ goal: null, score: 0 }, "tower");
    expect(page.textContent).toContain("Balade : Tour Kurosaki");
    expect(page.textContent).not.toContain("Entraînement");
    const quit = page.querySelector("a")!;
    expect(quit.getAttribute("href")).toBe("/reglages");
  });

  it("ouvre les réglages sur place, et Échap en revient", async () => {
    const { page, press, escape, changes, resumed } = await show({});
    await press("Réglages");
    expect(page.textContent).not.toContain("Reprendre");
    await press("Difficile");
    const slider = page.querySelector("input")!;
    slider.value = "20";
    slider.dispatchEvent(new Event("input"));
    expect(changes).toEqual([
      { ...DEFAULTS, level: "hard" },
      { ...DEFAULTS, volume: 20 },
    ]);
    await escape();
    expect(page.textContent).toContain("Reprendre");
    expect(resumed()).toBe(0);
    await escape();
    expect(resumed()).toBe(1);
  });
});
