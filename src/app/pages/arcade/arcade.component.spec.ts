import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { Creation, putCreation } from "../../game/creations";
import { loadLoadout } from "../../game/loadout";
import { FIRST_RULES, advised, loadRules } from "../../game/match-rules";
import { loadSettings } from "../../game/settings";
import { OnlineService } from "../../net/online.service";
import { WEAPONS } from "../../sim/armory";
import { CASTS } from "../../sim/cast";
import { MAP_IDS } from "../../sim/maps";
import { ArcadeComponent } from "./arcade.component";

describe("les étapes d'une partie", () => {
  beforeEach(() => {
    localStorage.clear();
    // (jsdom n'a pas matchMedia)
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  const show = async (etape?: string, retour?: string) => {
    const go = vi.spyOn(TestBed.inject(Router), "navigate");
    go.mockResolvedValue(true);
    const fixture = TestBed.createComponent(ArcadeComponent);
    fixture.componentRef.setInput("etape", etape);
    fixture.componentRef.setInput("retour", retour);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (text: string, inside = "") => {
      [...page.querySelectorAll<HTMLElement>(`${inside} button`)]
        .find((b) =>
          (b.ariaLabel ?? b.getAttribute("aria-label") ?? b.textContent)!
            .trim()
            .includes(text),
        )!
        .click();
      await fixture.whenStable();
    };
    const steps = () =>
      [...page.querySelectorAll(".steps button")].map((b) => b.textContent);
    return { page, press, go, steps };
  };

  it("commence par le mode, tout le reste déjà rempli", async () => {
    const { page, steps } = await show();
    expect(page.querySelector("[aria-current=step]")?.textContent).toContain(
      "Mode",
    );
    expect(steps()).toHaveLength(4);
    expect(steps()[1]).toContain("Trou-les-Mouches");
    expect(steps()[2]).toContain("Conseillées");
    expect(steps()[3]).toContain("Le Cow-boy");
  });

  const own = (id: string, name: string): Creation => ({
    ...{ id, name, voice: "ada", portrait: "" },
    look: {
      body: "femme",
      pieces: {
        ...{ visage: "visage-a", coiffure: "coiffure-a", haut: "haut-a" },
        ...{ bas: "bas-a", chaussures: "chaussures-a" },
        jambes: "jambes-nues",
      },
      colors: {
        ...{ peau: "#f6d6c2", cheveux: "#8a3a1c", iris: "#4f9a5a" },
        ...{ levres: "#b8443f", paupieres: "#8a6a9a" },
      },
      fabrics: {},
    },
  });

  it("propose ses personnages créés, pour jouer ou en bots", async () => {
    putCreation(own("a", "Zoé"));
    putCreation(own("b", "Léon"));
    const { page, press, steps } = await show("perso");
    await press("Zoé", ".own");
    expect(loadLoadout().made).toBe("a");
    expect(steps()[3]).toContain("Zoé");
    expect(page.querySelector(".chosen a")!.getAttribute("href")).toContain(
      "id=a",
    );
    await press("Léon parmi les bots");
    expect(loadLoadout().guests).toEqual(["b"]);
    await press("Léon parmi les bots");
    expect(loadLoadout().guests).toEqual([]);
    await press("Rosa", ".cast");
    expect(loadLoadout()).toMatchObject({ cast: "rosa", made: null });
    const online = await show("perso", "en-ligne");
    await online.press("Zoé", ".own");
    expect(loadLoadout().made).toBe("a");
    // (seul l'hôte choisit les bots, et on revient au salon après la création)
    expect(online.page.querySelectorAll(".guest")).toHaveLength(0);
    for (const link of online.page.querySelectorAll("a[href*=creation]")) {
      expect(link.getAttribute("href")).toContain("retour=en-ligne");
    }
    expect(online.page.textContent).toContain("Créer un personnage");
  });

  it("laisse l'hôte du salon inviter ses personnages en bots", async () => {
    putCreation(own("a", "Zoé"));
    TestBed.inject(OnlineService).lobby.set({
      ...{ step: "lobby", code: "ABCDE", host: true, me: 0, map: null },
      players: [{ name: "Ana", cast: null, made: null, busy: false }],
    });
    const { press } = await show("perso", "en-ligne");
    await press("Zoé parmi les bots");
    expect(loadLoadout().guests).toEqual(["a"]);
  });

  it("se joue depuis n'importe quelle étape", async () => {
    for (const step of [undefined, "carte", "regles", "perso"]) {
      const { press, go } = await show(step);
      await press("Jouer");
      expect(go).toHaveBeenLastCalledWith(["/jeu"]);
    }
  });

  it("passe à la suite quand on a choisi le mode, puis la carte", async () => {
    const mode = await show();
    await mode.press("Chacun pour soi", ".step");
    expect(mode.go.mock.lastCall![1]).toMatchObject({
      queryParams: { etape: "carte" },
    });
    const { page, press, go } = await show("carte");
    expect(page.querySelectorAll(".maps button")).toHaveLength(
      MAP_IDS.length + 1,
    );
    await press("Froidecuisse", ".step");
    expect(loadLoadout().map).toBe("castle");
    expect(go.mock.lastCall![1]).toMatchObject({
      queryParams: { etape: "regles" },
    });
    await press("Au hasard", ".step");
    expect(loadLoadout().map).toBeNull();
  });

  it("retient le mode, et règle ce qui le concerne", async () => {
    const { page, press, steps } = await show();
    expect(page.querySelectorAll(".modes button")).toHaveLength(4);
    await press("Match à mort en équipe", ".step");
    expect(loadRules()).toEqual(advised("teams"));
    expect(steps()[0]).toContain("Match à mort en équipe");
    const teams = await show("regles");
    expect(teams.page.textContent).toContain("4 contre 4");
    await teams.press("Oui", ".step [aria-label='Tir allié']");
    expect(loadRules().friendly).toBe(true);
    await teams.press("Conseillées", ".step");
    await (await show()).press("Survie", ".step");
    expect(loadRules()).toEqual(advised("survival"));
    const last = await show("regles");
    expect(last.page.textContent).not.toContain("Victimes");
    const gauge = last.page.querySelector<HTMLInputElement>(".step input")!;
    expect(gauge.value).toBe("1");
    const seen = Array.from({ length: Number(gauge.max) + 1 }, (_, i) => {
      gauge.value = `${i}`;
      gauge.dispatchEvent(new Event("input"));
      return loadRules().lives;
    });
    expect(seen).toEqual([1, 3, 5, 10, 20, 30, 50, 100]);
    await new Promise((done) => setTimeout(done));
    expect(last.steps()[2]).toContain("À la carte");
  });

  it("règle le chrono d'un compte à rebours, sans durée ni victimes", async () => {
    const { press } = await show();
    await press("Compte à rebours", ".step");
    expect(loadRules()).toEqual(advised("countdown"));
    const { page } = await show("regles");
    const names = [...page.querySelectorAll(".gauge input")].map((input) =>
      input.getAttribute("aria-label"),
    );
    expect(names).toEqual(["Au départ", "Par victime"]);
    const [start, gain] =
      page.querySelectorAll<HTMLInputElement>(".gauge input");
    expect(start!.getAttribute("aria-valuetext")).toContain("1:30");
    expect(gain!.getAttribute("aria-valuetext")).toContain("+20 s");
    start!.value = start!.max;
    start!.dispatchEvent(new Event("input"));
    expect(loadRules().clock).toBe(300);
  });

  it("règle la partie, et revient aux règles conseillées", async () => {
    const { page, press, steps } = await show("regles");
    const goal = page.querySelector<HTMLInputElement>("[aria-label=Victimes]")!;
    const goals = Array.from({ length: Number(goal.max) + 1 }, (_, i) => {
      goal.value = `${i}`;
      goal.dispatchEvent(new Event("input"));
      return loadRules().goal;
    });
    expect(goals).toEqual([5, 10, 15, 20, 30, 50, 75, 100]);
    goal.value = "3";
    goal.dispatchEvent(new Event("input"));
    await new Promise((done) => setTimeout(done));
    const time = page.querySelector<HTMLInputElement>("[aria-label=Durée]")!;
    time.value = time.max;
    time.dispatchEvent(new Event("input"));
    expect(loadRules().time).toBe(Infinity);
    time.value = "1";
    time.dispatchEvent(new Event("input"));
    await new Promise((done) => setTimeout(done));
    await press("Un bot de moins", ".step");
    await press("Difficile", ".step");
    expect(loadRules()).toEqual({
      ...FIRST_RULES,
      ...{ goal: 20, time: 300, bots: 6 },
    });
    expect(loadSettings().level).toBe("hard");
    expect(steps()[2]).toContain("À la carte");
    await press("Conseillées", ".step");
    expect(loadRules()).toEqual(FIRST_RULES);
    expect(steps()[2]).toContain("Conseillées");
    // (jamais seul dans l'arène, ni plus de huit)
    expect(
      page.querySelector<HTMLButtonElement>("[aria-label='Un bot de plus']")!
        .disabled,
    ).toBe(true);
  });

  it("montre toute la troupe et retient le personnage", async () => {
    const { page, press } = await show("perso");
    expect(page.querySelectorAll(".cast button")).toHaveLength(CASTS.length);
    await press("Hana");
    expect(loadLoadout().cast).toBe("hana");
    expect(
      page.querySelector(".cast [aria-pressed=true]")?.textContent,
    ).toMatch("Hana");
    await press("Au hasard");
    expect(loadLoadout().cast).toBeNull();
    expect(page.querySelector(".chosen")?.textContent).toContain("Surprise");
    expect(page.querySelector(".cast [aria-pressed=true]")).toBeNull();
  });

  it("remplit les cinq places l'une après l'autre", async () => {
    const { page, press } = await show("armes");
    expect(page.querySelectorAll(".grid button")).toHaveLength(WEAPONS.length);
    await press("Katana", ".grid");
    await press("Dynamite", ".grid");
    expect(loadLoadout().set.slice(0, 2)).toEqual(["katana", "dynamite"]);
    expect(page.querySelectorAll(".slots button")).toHaveLength(5);
    const before = loadLoadout().set;
    await press("Set au hasard");
    expect(loadLoadout().set).not.toEqual(before);
  });

  it("revient des armes aux règles, puis à l'accueil", async () => {
    const arms = await show("armes");
    await arms.press("Retour");
    expect(arms.go.mock.lastCall![1]).toMatchObject({
      queryParams: { etape: "regles" },
    });
    const rules = await show("regles");
    await rules.press("Retour");
    expect(rules.go).toHaveBeenLastCalledWith(["/"]);
  });

  it("ne propose au salon que son personnage et ses armes", async () => {
    const { page, press, go, steps } = await show(undefined, "en-ligne");
    expect(steps()).toHaveLength(2);
    expect(page.querySelectorAll(".cast button")).toHaveLength(CASTS.length);
    expect(page.textContent).not.toContain("Jouer");
    await press("Retour");
    expect(go).toHaveBeenLastCalledWith(["/en-ligne"]);
  });
});
