import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { GameRuntime, type RuntimeOptions } from "../../game/game-runtime";
import type { HudState } from "../../game/hud-state";
import { FIRST_RULES } from "../../game/match-rules";
import type { Rank } from "../../game/standings";
import { type Lobby, OnlineService } from "../../net/online.service";
import type { Party, PlayState } from "../../net/play";
import { LIVE } from "../../shared/live-cast.component";
import { DEFAULT_SET } from "../../sim/armory";
import { PlayComponent } from "./play.component";

const ranks: Rank[] = [
  {
    ...{ name: "Max", cast: "hana", made: null, look: null, me: true },
    ...{ kills: 3, deaths: 1, mine: null, lives: null, held: null, feats: [] },
  },
];
const seat = (name: string, playing: boolean) => ({
  ...{ name, playing, cast: null, made: null, busy: false },
  camp: 0 as const,
});
const group = (host: boolean): Lobby => ({
  ...{ step: "lobby", code: "K7PXR", host, me: host ? 0 : 1 },
  players: [seat("Max", true), seat("Zoé", true), seat("Léo", false)],
  table: {
    ...{ map: "tower", craft: null, set: DEFAULT_SET, rules: FIRST_RULES },
    ...{ troop: "Toutes époques", faces: [] },
  },
});

describe("une partie du groupe", () => {
  const lobby = signal<Lobby>(group(true));
  const party = signal<Party | null>(null);
  const replay = vi.fn();
  const leave = vi.fn();
  const online = {
    ...{ lobby, replay, leave, ready: () => party() !== null },
    take: () => {
      const taken = party();
      party.set(null);
      return taken;
    },
  };
  let games: {
    options: RuntimeOptions;
    dispose: ReturnType<typeof vi.fn>;
    restart: ReturnType<typeof vi.fn>;
  }[];
  const made = (host = true) =>
    ({
      ...{ plan: {}, me: 0, host, parcel: null },
      ...{ join: vi.fn(), leave: vi.fn() },
    }) as unknown as Party;

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    games = [];
    lobby.set(group(true));
    party.set(null);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.spyOn(GameRuntime, "start").mockImplementation(async (options) => {
      const game = { options, dispose: vi.fn(), restart: vi.fn() };
      games.push(game);
      return game as unknown as GameRuntime;
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: OnlineService, useValue: online },
        { provide: LIVE, useValue: () => new Promise(() => undefined) },
      ],
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const show = async (first: Party | null) => {
    const go = vi.spyOn(TestBed.inject(Router), "navigate");
    go.mockResolvedValue(true);
    party.set(first);
    const fixture = TestBed.createComponent(PlayComponent);
    fixture.componentRef.setInput("mode", "en-ligne");
    const settle = async () => {
      for (let i = 0; i < 6; i++) {
        await fixture.whenStable();
        await new Promise((done) => setTimeout(done));
      }
    };
    await settle();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (name: string) => {
      [...page.querySelectorAll("button")]
        .find((one) => one.textContent!.includes(name))!
        .click();
      await settle();
    };
    const hud = async (state: Partial<HudState>, game = games.at(-1)!) => {
      game.options.onHud({
        ...{ ranks: null, paused: false, mode: "solo", played: 60 },
        ...{ goal: 10, score: 3, place: 1, rival: "Rosa", rivalScore: 2 },
        ...{ left: 134, alive: true, peril: 0, ammo: 6, magazine: 6 },
        ...{ device: "touch", weapon: "revolver", stance: "stand" },
        ...{ online: "on" as PlayState, ...state },
      } as unknown as HudState);
      await settle();
    };
    return { fixture, page, go, press, hud, settle };
  };
  const salon = [["/en-ligne"], { replaceUrl: true }];

  it("revient au salon quand il n'y a rien à ouvrir", async () => {
    const { go } = await show(null);
    expect(go).toHaveBeenCalledWith(...salon);
    expect(games).toHaveLength(0);
  });

  it("ouvre la suivante sur place, et range la première", async () => {
    const [one, two] = [made(), made()];
    const { hud, settle, page, go } = await show(one);
    await hud({ ranks });
    party.set(two);
    await settle();
    expect(games.map(({ options }) => options.party)).toEqual([one, two]);
    expect(games[0]!.dispose).toHaveBeenCalledOnce();
    expect(one.leave).toHaveBeenCalled();
    expect(page.querySelector("app-match-over")).toBeNull();
    // (un dernier mot de la première n'y change rien)
    await hud({ online: "lost" }, games[0]);
    expect(go).not.toHaveBeenCalled();
  });

  it("rejoue sur place, sauf si le groupe demande une autre partie", async () => {
    const { hud, press } = await show(made());
    await hud({ ranks });
    replay.mockReturnValue(false);
    await press("Rejouer");
    expect(games[0]!.restart).not.toHaveBeenCalled();
    replay.mockReturnValue(true);
    await press("Rejouer");
    expect(games[0]!.restart).toHaveBeenCalledOnce();
  });

  it("suit l'hôte au salon, mais laisse voir les scores s'il quitte", async () => {
    lobby.set(group(false));
    const { hud, go, page } = await show(made(false));
    await hud({ ranks });
    expect(page.textContent).toContain("Max choisit la suite");
    lobby.set({ step: "idle", trouble: "left" });
    await hud({ ranks, online: "lost" });
    expect(go).not.toHaveBeenCalled();
    expect(page.textContent).toContain("L’hôte n’est plus là");
    lobby.set(group(false));
    await hud({ online: "lost" });
    expect(go).toHaveBeenCalledWith(...salon);
  });

  it("demande à l'hôte avant d'arrêter la partie de tous", async () => {
    const { hud, press, go, page } = await show(made());
    await hud({ paused: true });
    await press("Retour au salon");
    expect(page.textContent).toContain("s’arrête aussi pour Zoé.");
    expect(go).not.toHaveBeenCalled();
    await press("Continuer");
    await press("Retour au salon");
    await press("Au salon");
    expect(go).toHaveBeenCalledWith(...salon);
  });

  it("sort de la partie avec la page, et du groupe quand on le demande", async () => {
    const one = made(false);
    lobby.set(group(false));
    const { fixture, hud, press, go } = await show(one);
    await hud({ paused: true });
    await press("Retour au salon");
    expect(go).toHaveBeenLastCalledWith(...salon);
    expect(leave).not.toHaveBeenCalled();
    await press("Quitter le groupe");
    expect(leave).toHaveBeenCalledOnce();
    expect(go).toHaveBeenLastCalledWith(["/"]);
    fixture.destroy();
    expect(one.leave).toHaveBeenCalled();
  });
});
