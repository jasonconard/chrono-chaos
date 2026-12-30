import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import type { Blueprint } from "../../craft/blueprint";
import { challenged, scoresOf } from "../../game/map-scores";
import { FieldNotes } from "../../game/field-notes";
import { INVENTOR } from "../../game/inventor";
import { GameRuntime, type RuntimeOptions } from "../../game/game-runtime";
import type { HudState } from "../../game/hud-state";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { loadSettings, saveSettings } from "../../game/settings";
import type { Rank } from "../../game/standings";
import { anyWish, invent } from "../../craft/invent";
import { LIVE } from "../../shared/live-cast.component";
import { PlayComponent } from "./play.component";

const me: Rank = {
  ...{ name: "Vous", cast: "hana", made: null, look: null, me: true },
  ...{ kills: 3, deaths: 1, mine: null, lives: null, held: null, feats: [] },
};

describe("une partie sur une carte inventée", () => {
  let shelf: MemoryShelf;
  let seeds: number[];
  const invented = vi.fn(async (seed: number) => {
    seeds.push(seed);
    return { ...invent(anyWish(seed), seed), name: `Carte ${seeds.length}` };
  });
  let games: { options: RuntimeOptions; dispose: ReturnType<typeof vi.fn> }[];
  const restart = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    [seeds, games] = [[], []];
    invented.mockClear();
    restart.mockClear();
    shelf = new MemoryShelf();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(GameRuntime, "start").mockImplementation(async (options) => {
      const game = { options, dispose: vi.fn(), restart };
      games.push(game);
      return game as unknown as GameRuntime;
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SHELF, useValue: shelf },
        { provide: INVENTOR, useValue: invented },
        { provide: LIVE, useValue: () => new Promise(() => undefined) },
      ],
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const settle = async (fixture: ComponentFixture<unknown>) => {
    for (let k = 0; k < 6; k++) {
      await fixture.whenStable();
      await new Promise((done) => setTimeout(done));
    }
  };
  const show = async (inputs: Record<string, unknown>) => {
    const fixture = TestBed.createComponent(PlayComponent);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await settle(fixture);
    const page = fixture.nativeElement as HTMLElement;
    const button = (name: string) =>
      [...page.querySelectorAll("button")].find((one) =>
        one.textContent!.includes(name),
      );
    const press = async (name: string) => {
      button(name)!.click();
      await settle(fixture);
    };
    /** La partie en cours se termine */
    const end = async () => {
      games.at(-1)!.options.onHud({
        ...{ ranks: [me], paused: false, mode: "solo", played: 60 },
        ...{ goal: 10, score: 3, place: 1, rival: "Rosa", rivalScore: 2 },
        ...{ left: 134, alive: true, peril: 0, ammo: 6, magazine: 6 },
        ...{ device: "touch", weapon: "revolver", stance: "stand" },
      } as unknown as HudState);
      await settle(fixture);
    };
    return { fixture, page, button, press, end };
  };

  it("en tire une, y joue, et en propose la garde à la fin", async () => {
    const { button, press, end } = await show({ inventee: "oui" });
    expect(seeds).toHaveLength(1);
    expect(games.at(-1)!.options.craft!.plan.name).toBe("Carte 1");
    await end();
    await press("Garder");
    const [kept] = await shelf.all();
    expect(kept).toMatchObject({ name: "Carte 1" });
    expect(kept!.origin).toBeUndefined();
    expect(button("Dans vos cartes")).toBeDefined();
  });

  it("en tire une autre à chaque « Rejouer », sur une toile neuve", async () => {
    const { page, button, press, end } = await show({ inventee: "oui" });
    const canvas = page.querySelector("canvas");
    await end();
    await press("Garder");
    await press("Rejouer");
    expect(restart).not.toHaveBeenCalled();
    expect(games).toHaveLength(2);
    expect(games[0]!.dispose).toHaveBeenCalledTimes(1);
    expect(games[1]!.options.craft!.plan.name).toBe("Carte 2");
    expect(new Set(seeds).size).toBe(2);
    expect(page.querySelectorAll("canvas")).toHaveLength(1);
    expect(page.querySelector("canvas")).not.toBe(canvas);
    expect(games[1]!.options.canvas).toBe(page.querySelector("canvas"));
    await end();
    // (celle-ci n'est pas encore gardée)
    expect(button("Garder")).toBeDefined();
    expect(await shelf.all()).toHaveLength(1);
  });

  describe("le défi d'une carte", () => {
    const PLAN: Blueprint = {
      ...{ version: 1, name: "Le Ravin", halls: [], arms: [] },
      ...{ ground: { x: 0, z: 0, w: 20, d: 20 }, spawns: [{ x: 3, z: 3 }] },
      quest: { kind: "race" },
      marks: [
        { x: 5, z: 5 },
        { x: 9, z: 5 },
      ],
    };
    const keep = (plan: Blueprint) =>
      shelf.put(
        challenged(
          {
            ...{ id: "carte1", name: plan.name, plan, photo: "" },
            ...{ touched: 1, before: null },
          },
          { by: "Max", value: 42 },
        ),
      );
    const finish = async (
      fixture: ComponentFixture<unknown>,
      won: boolean,
      score: number,
    ) => {
      games.at(-1)!.options.onHud({
        ...{ ranks: [me], paused: false, mode: "solo", played: score },
        ...{ goal: 10, score: 3, place: 1, rival: "Rosa", rivalScore: 2 },
        ...{ left: 134, alive: true, peril: 0, ammo: 6, magazine: 6 },
        ...{ device: "touch", weapon: "revolver", stance: "stand" },
        tried: { won, score },
      } as unknown as HudState);
      await settle(fixture);
    };

    it("se joue contre le score reçu, et garde le sien", async () => {
      await keep(PLAN);
      const { fixture, page } = await show({ carte: "carte1", defi: "oui" });
      expect(games[0]!.options.quest).toMatchObject({
        ...{ kind: "race", rival: { by: "Max", value: 42 } },
      });
      await finish(fixture, true, 38);
      expect(page.querySelector("app-match-over")).toBeNull();
      expect(page.querySelector("app-quest-over h1")!.textContent).toBe("Or");
      const [map] = await shelf.all();
      expect(scoresOf(map!)?.mine).toBe(38);
      expect(map!.touched).toBe(1);
    });

    it("n'enregistre pas une course inachevée", async () => {
      await keep(PLAN);
      const { fixture, page } = await show({ carte: "carte1", defi: "oui" });
      await finish(fixture, false, 600);
      expect(page.querySelector("app-quest-over h1")!.textContent) //
        .toBe("Temps écoulé");
      expect(scoresOf((await shelf.all())[0]!)).not.toHaveProperty("mine");
    });

    it("n'est pas là quand on joue la carte autrement", async () => {
      await keep(PLAN);
      await show({ carte: "carte1" });
      expect(games[0]!.options.quest).toBeNull();
    });

    it("renvoie à ses cartes quand il n'est pas prêt", async () => {
      await keep({ ...PLAN, marks: [] });
      const go = vi
        .spyOn(TestBed.inject(Router), "navigate")
        .mockResolvedValue(true);
      await show({ carte: "carte1", defi: "oui" });
      expect(games).toHaveLength(0);
      expect(go).toHaveBeenCalledWith(["/cartes"]);
    });
  });

  it("dit que la carte n'a pas pu se faire", async () => {
    invented.mockRejectedValueOnce(new Error("Aucune place"));
    const { page } = await show({ inventee: "oui" });
    expect(page.querySelector("[role=alert]")).not.toBeNull();
    expect(games).toHaveLength(0);
  });

  it("lâche la partie qui se prépare encore quand on s'en va", async () => {
    const { fixture, press, end } = await show({ inventee: "oui" });
    await end();
    let give = (): void => undefined;
    invented.mockImplementationOnce(async (seed) => {
      await new Promise<void>((done) => (give = done));
      return invent(anyWish(seed), seed);
    });
    await press("Rejouer");
    fixture.destroy();
    give();
    await new Promise((done) => setTimeout(done));
    expect(games).toHaveLength(1);
    expect(games[0]!.dispose).toHaveBeenCalledTimes(1);
  });

  it("relance ailleurs la même partie, sans rien tirer", async () => {
    const { button, press, end } = await show({});
    await end();
    expect(button("Garder")).toBeUndefined();
    await press("Rejouer");
    expect(restart).toHaveBeenCalledTimes(1);
    expect(games).toHaveLength(1);
    expect(seeds).toHaveLength(0);
  });

  describe("commenter une capture en balade", () => {
    const pause = vi.fn();
    const resume = vi.fn();
    const walk = async (debug: boolean, desk: boolean) => {
      pause.mockClear();
      resume.mockClear();
      saveSettings({ ...loadSettings(), debug });
      vi.spyOn(TestBed.inject(FieldNotes), "open").mockResolvedValue(desk);
      vi.spyOn(TestBed.inject(FieldNotes), "send").mockResolvedValue(true);
      vi.mocked(GameRuntime.start).mockResolvedValue({
        ...{ pause, resume, dispose: vi.fn() },
        photo: () => "data:image/jpeg;base64,AA==",
        pose: () => ({ x: 1, y: 0, z: 2, yaw: 0, pitch: 0 }),
      } as unknown as GameRuntime);
      return show({ balade: "karaoke" });
    };

    it("T prend l'image et arrête le jeu ; Envoyer y ramène", async () => {
      const { fixture, page, press } = await walk(true, true);
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyT" }));
      await settle(fixture);
      expect(pause).toHaveBeenCalledTimes(1);
      expect(page.querySelector("app-field-note h2")!.textContent).toContain(
        "Karaoké-chō : x 1, y 0, z 2",
      );
      await press("Envoyer");
      expect(resume).toHaveBeenCalledTimes(1);
      expect(page.querySelector("app-field-note")).toBeNull();
      expect(page.textContent).toContain("Retour envoyé");
    });

    it.each([
      ["sans les réglages Debug", false, true],
      ["sans serveur pour les recevoir", true, false],
    ])("rien %s", async (_, debug, desk) => {
      const { fixture, page, button } = await walk(debug, desk);
      expect(button("Capture")).toBeUndefined();
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyT" }));
      await settle(fixture);
      expect(page.querySelector("app-field-note")).toBeNull();
    });
  });
});
