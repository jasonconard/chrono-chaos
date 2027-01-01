import { signal } from "@angular/core";
import { loadLoadout, saveLoadout } from "../../game/loadout";
import { advised, loadRules } from "../../game/match-rules";
import { myName } from "../../game/my-name";
import { loadSettings } from "../../game/settings";
import type { Lobby } from "../../net/online.service";
import type { GameMode } from "../../sim/world";
import { MOST_BOTS, PREFS, type VrPrefs } from "../prefs";
import { type Desk, type Launch, Menu, type Playing, soloRules } from "./menu";
import { type Button, SIZE, buttonAt } from "./sheet";

const setup = (playing: Playing | null = null) => {
  const lobby = signal<Lobby>({ step: "idle", trouble: null });
  let prefs: VrPrefs = PREFS;
  const launched: Launch[] = [];
  const online = {
    ...{ lobby, remaining: signal<number | null>(null) },
    ...{ create: vi.fn(), join: vi.fn(), start: vi.fn(), leave: vi.fn() },
    ...{ side: vi.fn(), adopt: vi.fn(), propose: vi.fn() },
    ...{ choose: vi.fn(), refresh: vi.fn() },
  };
  const desk = {
    ...{ online, playing: () => playing, prefs: () => prefs },
    tune: (next: VrPrefs) => (prefs = next),
    launch: (what: Launch) => launched.push(what),
    ...{ resume: vi.fn(), again: vi.fn(), quit: vi.fn(), exit: vi.fn() },
  };
  const menu = new Menu(desk as unknown as Desk);
  const buttons = () =>
    menu.sheet().items.filter((item): item is Button => item.kind === "button");
  const press = (label: string, nth = 0) => {
    const found = buttons().filter((one) => one.label.startsWith(label))[nth];
    expect(found, `${label} (${menu.page})`).toBeDefined();
    expect(found!.off ?? false).toBe(false);
    found!.press();
  };
  const texts = () =>
    menu
      .sheet()
      .items.flatMap((item) => (item.kind === "text" ? [item.text] : []));
  return { menu, online, desk, launched, press, buttons, texts, lobby };
};

const seat = (name: string, more = {}) =>
  ({
    ...{ name, cast: "cowboy", made: null, camp: 0, busy: false },
    ...{ playing: false, title: null, wish: null, ...more },
  }) as never;
const room = (host: boolean, players: never[]): Lobby =>
  ({
    ...{ step: "lobby", code: "AB2CD", host, players, me: host ? 0 : 1 },
    table: {
      ...{ rules: loadRules(), set: loadLoadout().set, map: "town" },
      ...{ craft: null, troop: "", faces: [] },
    },
  }) as never;

describe("les menus du casque", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("tiennent dans le panneau, sans bouton par-dessus un autre", () => {
    const ranks = Array.from({ length: 8 }, (_, i) => ({
      ...{ name: `R${i}`, kills: 9 - i, deaths: 1, me: i === 7, mine: null },
      feats: [],
    })) as never;
    const pages = [
      ...(["home", "solo", "arms", "cast", "visits", "comfort"] as const),
      ...(["online", "join", "name", "pause", "over", "failed"] as const),
      ...(["lobby", "wish"] as const),
    ];
    for (const page of pages) {
      const playing = { online: false, host: true, match: true, ranks };
      const { menu, buttons, lobby } = setup(playing);
      if (page === "lobby" || page === "wish") {
        lobby.set(room(true, [seat("A"), seat("B"), seat("C"), seat("D")]));
      }
      menu.go(page);
      const sheet = menu.sheet();
      expect(menu.page).toBe(page);
      for (const { at } of sheet.items) {
        expect(at.x, page).toBeGreaterThanOrEqual(0);
        expect(at.x + at.w, page).toBeLessThanOrEqual(SIZE.w);
        expect(at.y + at.h, page).toBeLessThanOrEqual(SIZE.h);
      }
      for (const button of buttons()) {
        const { x, y, w, h } = button.at;
        // (le doigt le trouve, et lui seul)
        const found = buttonAt(sheet, x + w / 2, y + h / 2);
        expect(found?.label, page).toBe(button.off ? undefined : button.label);
        // (visé d'une main qui tremble, à 1,7 m)
        expect(Math.min(w, h), `${page} ${button.label}`).toBeGreaterThan(60);
      }
    }
  });

  it("préparent une partie : carte, mode, adversaires, difficulté", () => {
    const { menu, press, launched, desk } = setup();
    saveLoadout({ ...loadLoadout(), map: "town" });
    press("Jouer");
    press("›");
    expect(loadLoadout().map).toBe("castle");
    press("›", 1);
    expect(loadRules().mode).toBe("teams");
    press("‹", 2);
    expect(desk.prefs().bots).toBe(PREFS.bots - 1);
    press("›", 3);
    expect(loadSettings().level).toBe("hard");
    press("C’est parti");
    expect(launched).toEqual([{ kind: "solo" }]);
    expect(menu.back()).toBe(true);
    expect(menu.page).toBe("home");
    expect(menu.back()).toBe(false);
  });

  it("mettent plus de monde sur les grandes cartes, sauf dans la Horde", () => {
    const full = { ...PREFS, bots: MOST_BOTS };
    const on = (map: "town" | "tower" | "manor" | null, mode: GameMode) =>
      soloRules(advised(mode), map, full).bots;
    expect(on("tower", "solo")).toBe(11);
    expect(on("town", "teams")).toBe(9);
    expect(on(null, "solo")).toBe(9);
    expect(on("manor", "horde")).toBe(9);
    expect(soloRules(advised("solo"), "tower", PREFS).bots).toBe(PREFS.bots);
  });

  it("la Horde emmène là où elle se joue", () => {
    const { press } = setup();
    press("Jouer");
    for (let i = 0; i < 12 && loadRules().mode !== "horde"; i++) {
      press("›", 1);
    }
    expect(["manor", "karaoke"]).toContain(loadLoadout().map);
  });

  it("« Retour » ramène d'où l'on vient", () => {
    const { menu, press } = setup();
    press("Jouer");
    press("Armes");
    press("Valider");
    expect(menu.page).toBe("solo");
  });

  it("tapent un nom, puis un code, et rejoignent", () => {
    const { menu, press, online, lobby, buttons } = setup();
    press("En ligne");
    press("Votre nom");
    for (const letter of "MAX") {
      press(letter);
    }
    press("Valider");
    expect(myName()).toBe("Max");
    press("Rejoindre");
    for (const letter of "AB2CDE") {
      press(letter);
    }
    press("Rejoindre");
    expect(online.join).toHaveBeenCalledWith("AB2CD", "Max");
    lobby.set({ step: "connecting" });
    expect(buttons().find(({ label }) => label === "Rejoindre")!.off).toBe(
      true,
    );
    lobby.set(room(false, [seat("Léa"), seat("Max")]));
    menu.sheet();
    expect(menu.page).toBe("lobby");
  });

  it("l'hôte attend quelqu'un, règle la partie, adopte une envie et lance", () => {
    const { menu, press, online, lobby, buttons, texts } = setup();
    lobby.set(room(true, [seat("Max")]));
    menu.go("lobby");
    expect(texts()).toContain("Code : A B 2 C D");
    expect(buttons().find(({ label }) => label === "Lancer")!.off).toBe(true);
    const wish = { map: "castle", mode: null };
    lobby.set(room(true, [seat("Max"), seat("Léa", { wish })]));
    press("Léa");
    expect(online.adopt).toHaveBeenCalledWith(1);
    press("›");
    expect(online.refresh).toHaveBeenCalled();
    press("Lancer");
    expect(online.start).toHaveBeenCalled();
  });

  it("un invité propose, et l'hôte parti le ramène", () => {
    const { menu, press, online, lobby, texts } = setup();
    lobby.set(room(false, [seat("Léa"), seat("Max")]));
    menu.go("lobby");
    press("Proposer");
    press("›");
    press("Proposer");
    expect(online.propose).toHaveBeenCalledWith({ map: "town", mode: null });
    expect(menu.page).toBe("lobby");
    lobby.set({ step: "idle", trouble: "left" });
    expect(texts()).toContain("L'hôte a fermé la partie.");
    expect(menu.page).toBe("online");
  });

  it("en pause, un invité ne peut pas recommencer la partie des autres", () => {
    const names = (playing: Partial<Playing>) => {
      const all = { online: true, host: false, match: true, ranks: null };
      const { menu, buttons } = setup({ ...all, ...playing });
      menu.go("pause");
      return buttons().map(({ label }) => label);
    };
    expect(names({})).not.toContain("Recommencer");
    expect(names({ host: true })).toContain("Recommencer");
    expect(names({ online: false, host: true })).toContain("Menu principal");
  });
});
