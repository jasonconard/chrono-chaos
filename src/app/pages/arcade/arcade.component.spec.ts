import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { SAMPLES } from "../../craft/samples";
import { Creation, loadCreations, putCreation } from "../../game/creations";
import { fitSet, loadLoadout, saveLoadout } from "../../game/loadout";
import { MemoryShelf, SHELF, type SavedMap } from "../../game/map-shelf";
import {
  FIRST_RULES,
  MODE_NAMES,
  advised,
  loadRules,
  saveRules,
} from "../../game/match-rules";
import { PRIZES } from "../../game/ligue";
import { ANYONE, fitTroop, loadTroops } from "../../game/troops";
import { loadSettings, saveSettings } from "../../game/settings";
import { OnlineService } from "../../net/online.service";
import { DEFAULT_SET, WEAPONS } from "../../sim/armory";
import { CASTS } from "../../sim/cast";
import { DRAFTS, MAP_IDS } from "../../sim/maps";
import { ArcadeComponent } from "./arcade.component";

describe("les étapes d'une partie", () => {
  let shelf: MemoryShelf;
  beforeEach(() => {
    localStorage.clear();
    // (jsdom n'a pas matchMedia)
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    shelf = new MemoryShelf();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SHELF, useValue: shelf }],
    });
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

  it("montre en silhouette ceux qu'il faut encore gagner", async () => {
    const { page, press } = await show("perso");
    const sealed = page.querySelectorAll(".cast .sealed");
    expect(sealed).toHaveLength(PRIZES.length);
    expect(page.querySelector(".cast")!.textContent).not.toContain("Barnabé");
    (sealed[0] as HTMLElement).click();
    await press("À débloquer", ".cast");
    expect(page.querySelector(".chosen")!.textContent).toContain("À débloquer");
    expect(page.querySelector(".chosen a")!.getAttribute("href")).toMatch(
      /^\/ligue\?epreuve=/,
    );
    expect(loadLoadout().cast).toBe("cowboy");
    await press("Rosa", ".cast");
    expect(loadLoadout().cast).toBe("rosa");
    expect(page.querySelector(".chosen h1")!.textContent).toContain("Rosa");
  });

  it("venu d'une épreuve, ne demande que le personnage", async () => {
    const { page, press, go, steps } = await show(undefined, "ligue");
    expect(steps()).toHaveLength(1);
    expect(page.querySelector("app-who-step")).not.toBeNull();
    await press("C’est moi");
    expect(go.mock.lastCall![0]).toEqual(["/ligue"]);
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

  it("propose ses personnages créés, à modifier, dupliquer ou supprimer", async () => {
    putCreation(own("a", "Zoé"));
    const { page, press, steps } = await show("perso");
    await press("Zoé", ".cast");
    expect(loadLoadout().made).toBe("a");
    expect(steps()[3]).toContain("Zoé");
    expect(page.querySelector(".chosen a")!.getAttribute("href")).toContain(
      "id=a",
    );
    await press("Dupliquer");
    expect(loadCreations()).toHaveLength(2);
    expect(steps()[3]).toContain("Zoé 2");
    // (deux appuis pour supprimer : le premier demande)
    await press("Supprimer ce personnage");
    await press("Garder");
    expect(loadCreations()).toHaveLength(2);
    await press("Supprimer ce personnage");
    await press("Supprimer");
    expect(loadCreations().map(({ name }) => name)).toEqual(["Zoé"]);
    expect(loadLoadout().made).toBeNull();
    await press("Rosa", ".cast");
    expect(loadLoadout()).toMatchObject({ cast: "rosa", made: null });
  });

  it("règle son handicap avec deux flèches, et le retient", async () => {
    const { page, press } = await show("perso");
    const notch = () => page.querySelector(".notch p")!.textContent;
    expect(notch()).toContain("Aucun");
    await press("Handicap suivant");
    await press("Handicap suivant");
    expect(notch()).toContain("Fort");
    expect(loadLoadout().handicap).toBe("heavy");
    await press("Handicap suivant");
    expect(notch()).toContain("Coup de pouce");
    await press("Rosa", ".cast");
    expect(loadLoadout()).toMatchObject({ cast: "rosa", handicap: "boost" });
    await press("Handicap suivant");
    expect(loadLoadout().handicap).toBeUndefined();
  });

  it("dit quand le handicap ne sert à rien", async () => {
    saveRules({ ...advised("solo"), lethal: true });
    const { page } = await show("perso");
    expect(page.querySelector(".notch")!.textContent).toContain("Sans effet");
  });

  it("ouvre la création, et revient au salon si l'on en vient", async () => {
    const { press, go } = await show("perso", "en-ligne");
    await press("Créer", ".cast");
    expect(go).toHaveBeenLastCalledWith(["/creation"], {
      queryParams: { retour: "en-ligne" },
    });
  });

  it("propose au salon les modes qui s'y jouent, sans toucher au nombre de bots", async () => {
    saveRules({ ...advised("horde"), bots: 4 });
    TestBed.inject(OnlineService).lobby.set({
      ...{ step: "lobby", code: "ABCDE", host: true, me: 0 },
      players: [
        {
          name: "Ana",
          cast: null,
          made: null,
          busy: false,
          playing: false,
          camp: 0,
        },
      ],
      table: {
        ...{ map: null, craft: null, set: DEFAULT_SET },
        ...{ rules: FIRST_RULES, troop: "Toutes époques", faces: [] },
      },
    });
    const { page, press, go } = await show("mode", "en-ligne");
    const names = [...page.querySelectorAll(".modes b")];
    expect(names.map((b) => b.textContent)).toEqual([
      ...["Chacun pour soi", "Équipes", "Survie", "Compte à rebours"],
      ...["Le sablier", "Zones", "Virus", "Le Magot", "Le Colosse"],
      ...["Protection rapprochée", "Horde"],
    ]);
    await press("Équipes", ".modes");
    expect(loadRules()).toMatchObject({ mode: "teams", bots: 4 });
    expect(go).toHaveBeenLastCalledWith(
      ["/arcade"],
      expect.objectContaining({
        queryParams: { etape: "regles", troupe: null },
      }),
    );
  });

  it("saute d'une époque à l'autre", async () => {
    const { page, press } = await show("perso");
    const eras = page.querySelectorAll(".eras button");
    expect(eras).toHaveLength(13);
    const lit = () =>
      page.querySelector(".eras [aria-current]")!.textContent!.trim();
    // (le cow-boy est choisi)
    expect(lit()).toBe("Far West");
    await press("Futur", ".eras");
    expect(lit()).toBe("Futur");
  });

  it("choisit la troupe des bots depuis les règles", async () => {
    const rules = await show("regles");
    expect(rules.page.textContent).toContain("Gâchettes de l’Ouest");
    await rules.press("Choisir la troupe des bots");
    expect(rules.go.mock.lastCall![1]).toMatchObject({
      queryParams: { etape: "troupe" },
    });
    const { page, press, go } = await show("troupe");
    expect(
      page.querySelector(".troops [aria-pressed=true]")!.textContent,
    ).toContain("Gâchettes de l’Ouest");
    await press("Piste de danse");
    expect(loadLoadout().troop).toBe("piste");
    expect(page.querySelectorAll(".members app-face")).toHaveLength(8);
    await press("Toutes époques");
    expect(loadLoadout().troop).toBe(ANYONE);
    await press("Conseillée ici");
    expect(loadLoadout().troop).toBeNull();
    await press("Composer la mienne");
    expect(go.mock.lastCall![1]).toMatchObject({
      queryParams: { etape: "composer", troupe: "" },
    });
  });

  it("compose une troupe, la retient, puis la supprime", async () => {
    putCreation(own("a", "Zoé"));
    const { page, press, go } = await show("composer");
    const save = () =>
      page.querySelector<HTMLButtonElement>("header .save")!.disabled;
    expect(save()).toBe(true);
    await press("Partir d’une troupe");
    await press("Piste de danse", ".bases");
    await press("Zoé", ".cast");
    await press("Retirer Hana");
    const name = page.querySelector<HTMLInputElement>("section input")!;
    name.value = "Les copains";
    name.dispatchEvent(new Event("input"));
    expect(save()).toBe(false);
    await press("Enregistrer");
    const [troop] = loadTroops();
    expect(troop).toMatchObject({ name: "Les copains" });
    expect(troop!.members).toHaveLength(8);
    expect(troop!.members).toContain("a");
    expect(troop!.members).not.toContain("hana");
    expect(loadLoadout().troop).toBe(troop!.id);
    expect(go.mock.lastCall![1]).toMatchObject({
      queryParams: { etape: "troupe" },
    });
    const list = await show("troupe");
    expect(list.page.querySelector(".chosen")!.textContent).toContain(
      "Les copains",
    );
    await list.press("Supprimer cette troupe");
    await list.press("Supprimer", ".chosen");
    expect(loadTroops()).toEqual([]);
    expect(loadLoadout().troop).toBeNull();
  });

  it("n'accepte pas plus de douze personnages dans une troupe", async () => {
    const { page } = await show("composer");
    page
      .querySelectorAll<HTMLButtonElement>(".cast [aria-pressed]")
      .forEach((tile) => tile.click());
    await new Promise((done) => setTimeout(done));
    expect(page.querySelectorAll(".members app-face")).toHaveLength(12);
  });

  it("se joue depuis n'importe quelle étape", async () => {
    for (const step of [undefined, "carte", "regles", "perso"]) {
      const { press, go } = await show(step);
      await press("Jouer");
      expect(go).toHaveBeenLastCalledWith(["/jeu"]);
    }
  });

  it("ne propose les cartes en chantier qu'avec les réglages Debug", async () => {
    const maps = async () => {
      const { page } = await show("carte");
      return page.querySelectorAll(".maps button").length - 2;
    };
    expect(await maps()).toBe(MAP_IDS.length);
    saveSettings({ ...loadSettings(), debug: true });
    expect(await maps()).toBe(MAP_IDS.length + DRAFTS.length);
  });

  it("passe à la suite quand on a choisi le mode, puis la carte", async () => {
    const mode = await show();
    await mode.press("Chacun pour soi", ".step");
    expect(mode.go.mock.lastCall![1]).toMatchObject({
      queryParams: { etape: "carte" },
    });
    const { page, press, go } = await show("carte");
    // (toutes, puis le hasard et la carte inventée)
    expect(page.querySelectorAll(".maps button")).toHaveLength(
      MAP_IDS.length + 2,
    );
    await press("Froidecuisse", ".step");
    expect(loadLoadout().map).toBe("castle");
    expect(go.mock.lastCall![1]).toMatchObject({
      queryParams: { etape: "regles" },
    });
    await press("Au hasard", ".step");
    expect(loadLoadout().map).toBeNull();
  });

  describe("sur une carte inventée", () => {
    const tile = (page: HTMLElement) =>
      [...page.querySelectorAll<HTMLElement>(".maps button")].find((one) =>
        one.textContent!.includes("Carte inventée"),
      );

    it("en promet une neuve à chaque partie", async () => {
      saveLoadout({ ...loadLoadout(), mine: "a", map: "castle" });
      const { page, press, go, steps } = await show("carte");
      expect(tile(page)!.getAttribute("aria-pressed")).toBe("false");
      await press("Carte inventée", ".step");
      expect(loadLoadout()).toMatchObject({
        ...{ invented: true, mine: null, map: "castle" },
      });
      expect(go.mock.lastCall![1]).toMatchObject({
        queryParams: { etape: "regles" },
      });
      expect(steps()[1]).toContain("Carte inventée");
      expect(tile(page)!.getAttribute("aria-pressed")).toBe("true");
      expect(page.querySelectorAll(".maps [aria-pressed=true]")).toHaveLength(
        1,
      );
      expect(page.querySelector(".place")!.textContent).toContain(
        "10 combattants",
      );
      await press("Jouer", "header");
      expect(go).toHaveBeenLastCalledWith(["/jeu"], {
        queryParams: { inventee: "oui" },
      });
      // (une autre carte y met fin)
      await press("Froidecuisse", ".step");
      expect(loadLoadout().invented).toBe(false);
      await press("Jouer", "header");
      expect(go).toHaveBeenLastCalledWith(["/jeu"]);
    });

    it("se joue dans tous les modes, la horde comprise", async () => {
      saveLoadout({ ...loadLoadout(), invented: true });
      const modes = Object.values(MODE_NAMES);
      const { page } = await show();
      expect(page.querySelectorAll(".modes button")).toHaveLength(modes.length);
      for (const name of modes) {
        const { press, steps } = await show();
        await press(name, ".step");
        expect(steps()[1], name).toContain("Carte inventée");
        const where = await show("carte");
        expect(tile(where.page)!.getAttribute("aria-disabled")).toBeNull();
      }
      expect(loadLoadout().invented).toBe(true);
    });

    it("prend les armes et la troupe conseillées de l'Ouest", async () => {
      const set = fitSet(DEFAULT_SET, "tower");
      saveLoadout({ ...loadLoadout(), map: "tower", set });
      const { press } = await show("carte");
      await press("Carte inventée", ".step");
      expect(loadLoadout().set).toEqual(DEFAULT_SET);
      const { page } = await show("troupe");
      const here = fitTroop(null, "town", [])!;
      expect(page.querySelector(".troops")!.textContent).toContain(here.name);
    });

    it("ne se propose pas en ligne : on y joue sur la carte officielle", async () => {
      saveLoadout({ ...loadLoadout(), invented: true, map: "castle" });
      TestBed.inject(OnlineService).lobby.set({
        ...{ step: "lobby", code: "ABCDE", host: true, me: 0 },
        players: [
          {
            name: "Ana",
            cast: null,
            made: null,
            busy: false,
            playing: false,
            camp: 0,
          },
        ],
        table: {
          ...{ map: null, craft: null, set: DEFAULT_SET },
          ...{ rules: FIRST_RULES, troop: "Toutes époques", faces: [] },
        },
      });
      const { page, steps } = await show("carte", "en-ligne");
      expect(tile(page)).toBeUndefined();
      expect(steps()[1]).toContain("Froidecuisse");
    });
  });

  describe("avec les cartes de l'appareil", () => {
    const { petite, grande } = SAMPLES;
    const spot = { x: 4, z: 4 };
    const zones = ([0, 1, 2] as const).map((rank) => ({ ...spot, rank }));
    const put = (id: string, name: string, plan: SavedMap["plan"]) =>
      shelf.put({
        ...{ id, name, plan, before: null, touched: name.length },
        photo: "data:image/webp;base64,AAAA",
      });
    /** (les cartes se lisent après l'ouverture de la page) */
    const open = async (etape?: string, retour?: string) => {
      const view = await show(etape, retour);
      const settle = async () => {
        await new Promise((done) => setTimeout(done));
        await new Promise((done) => setTimeout(done));
      };
      await settle();
      const press = async (text: string, inside?: string) => {
        await view.press(text, inside);
        await settle();
      };
      const maps = () => [
        ...view.page.querySelectorAll<HTMLElement>(".maps button"),
      ];
      const map = (name: string) =>
        maps().find((one) => one.textContent!.includes(name))!;
      return { ...view, press, maps, map };
    };

    it("les montre après les autres, et joue à celle qu'on choisit", async () => {
      await put("a", "Chez Zoé", { ...grande, mood: { arms: "tower" } });
      const { page, press, maps, map, go, steps } = await open("carte");
      expect(maps()).toHaveLength(MAP_IDS.length + 3);
      expect(maps().at(-1)).toBe(map("Chez Zoé"));
      expect(map("Chez Zoé").querySelector("img")!.src).toMatch(/^data:image/);
      await press("Chez Zoé", ".maps");
      expect(loadLoadout()).toMatchObject({ mine: "a", map: "town" });
      expect(loadLoadout().set).toEqual(fitSet(DEFAULT_SET, "tower"));
      expect(go.mock.lastCall![1]).toMatchObject({
        queryParams: { etape: "regles" },
      });
      expect(steps()[1]).toContain("Chez Zoé");
      expect(map("Chez Zoé").getAttribute("aria-pressed")).toBe("true");
      expect(page.querySelectorAll(".maps [aria-pressed=true]")).toHaveLength(
        1,
      );
      expect(page.querySelector(".place")!.textContent).toContain(
        "10 combattants",
      );
      await press("Jouer", "header");
      expect(go).toHaveBeenLastCalledWith(["/jeu"], {
        queryParams: { carte: "a" },
      });
      await press("Froidecuisse", ".maps");
      expect(loadLoadout()).toMatchObject({ mine: null, map: "castle" });
      await press("Jouer", "header");
      expect(go).toHaveBeenLastCalledWith(["/jeu"]);
    });

    it("prend la troupe et les armes conseillées de son époque", async () => {
      await put("a", "Chez Zoé", { ...petite, mood: { arms: "tower" } });
      saveLoadout({ ...loadLoadout(), mine: "a" });
      const { page } = await open("troupe");
      const here = fitTroop(null, "tower", [])!;
      expect(page.querySelector(".troops")!.textContent).toContain(here.name);
      const { press } = await open("troupe");
      await press("Piste de danse");
      expect(loadLoadout()).toMatchObject({
        ...{ mine: "a", map: "town", troop: "piste" },
      });
    });

    it("grise celles qui ne permettent pas le mode, et dit pourquoi", async () => {
      await put("a", "Sans zone", petite);
      await put("b", "Avec trois zones", { ...petite, areas: zones });
      await put("c", "Illisible celle-là", null);
      saveLoadout({ ...loadLoadout(), mine: "a" });
      saveRules(advised("zones"));
      const { press, map, go, steps } = await open("carte");
      const off = (name: string) => map(name).getAttribute("aria-disabled");
      expect(off("Sans zone")).toBe("true");
      expect(map("Sans zone").textContent).toContain(
        "Il manque les trois zones",
      );
      expect(off("Avec trois zones")).toBeNull();
      expect(off("Illisible celle-là")).toBe("true");
      expect(map("Illisible celle-là").textContent).toContain("Illisible ici");
      // (en attendant, on joue sur la carte officielle)
      expect(steps()[1]).toContain("Trou-les-Mouches");
      await press("Jouer", "header");
      expect(go).toHaveBeenLastCalledWith(["/jeu"]);
      await press("Sans zone", ".maps");
      expect(go).toHaveBeenLastCalledWith(["/jeu"]);
      expect(loadLoadout().mine).toBe("a");
      await press("Avec trois zones", ".maps");
      expect(loadLoadout().mine).toBe("b");
    });

    it("la retrouve en revenant à un mode qu'elle permet", async () => {
      await put("a", "Chez Zoé", petite);
      saveLoadout({ ...loadLoadout(), mine: "a" });
      const { press, steps } = await open();
      expect(steps()[1]).toContain("Chez Zoé");
      await press("Zones", ".step");
      expect(steps()[1]).toContain("Trou-les-Mouches");
      await press("Survie", ".step");
      expect(steps()[1]).toContain("Chez Zoé");
    });

    it("y joue la horde, avec moins de bots si elle est petite", async () => {
      await put("a", "Chez Zoé", petite);
      saveLoadout({ ...loadLoadout(), mine: "a" });
      const { press, steps } = await open();
      await press("Horde", ".step");
      expect(steps()[1]).toContain("Chez Zoé");
      expect(loadRules()).toMatchObject({ mode: "horde", bots: 7 });
      const { page, maps } = await open("carte");
      expect(maps()).toHaveLength(4);
      expect(page.textContent).toContain("8 combattants");
    });

    it("se passe d'une carte supprimée", async () => {
      saveLoadout({ ...loadLoadout(), mine: "partie", map: "castle" });
      const { press, go, steps } = await open("regles");
      expect(steps()[1]).toContain("Froidecuisse");
      await press("Jouer", "header");
      expect(go).toHaveBeenLastCalledWith(["/jeu"]);
    });

    describe("au salon", () => {
      beforeEach(() => {
        TestBed.inject(OnlineService).lobby.set({
          ...{ step: "lobby", code: "ABCDE", host: true, me: 0 },
          players: [
            {
              name: "Ana",
              cast: null,
              made: null,
              busy: false,
              playing: false,
              camp: 0,
            },
          ],
          table: {
            ...{ map: null, craft: null, set: DEFAULT_SET },
            ...{ rules: FIRST_RULES, troop: "Toutes époques", faces: [] },
          },
        });
      });

      it("en choisit une et y revient, comme avec une officielle", async () => {
        await put("a", "Chez Zoé", { ...petite, mood: { arms: "tower" } });
        const { press, maps, go, steps } = await open("carte", "en-ligne");
        expect(maps()).toHaveLength(MAP_IDS.length + 2);
        await press("Chez Zoé", ".maps");
        expect(loadLoadout()).toMatchObject({ mine: "a", map: "town" });
        expect(loadLoadout().set).toEqual(fitSet(DEFAULT_SET, "tower"));
        expect(go).toHaveBeenLastCalledWith(["/en-ligne"]);
        expect(steps()[1]).toContain("Chez Zoé");
        await press("Froidecuisse", ".maps");
        expect(loadLoadout()).toMatchObject({ mine: null, map: "castle" });
      });

      it("grise celles où le mode ne se joue pas, comme en solo", async () => {
        const nothing = { ground: undefined, halls: [], flights: [] };
        await put("a", "Sans zone", petite);
        await put("b", "Toute vide", { ...petite, ...nothing });
        saveLoadout({ ...loadLoadout(), mine: "a" });
        saveRules(advised("escort"));
        const { press, map, go, steps } = await open("carte", "en-ligne");
        expect(steps()[1]).toContain("Sans zone");
        expect(map("Sans zone").getAttribute("aria-disabled")).toBeNull();
        expect(map("Toute vide").getAttribute("aria-disabled")).toBe("true");
        go.mockClear();
        await press("Toute vide", ".maps");
        expect(go).not.toHaveBeenCalled();
        expect(loadLoadout().mine).toBe("a");
      });
    });

    it("dit de qui vient une carte reçue", async () => {
      await put("a", "Chez Zoé", petite);
      const kept = (await shelf.find("a"))!;
      const origin = { key: "k", by: "Max", changed: false };
      await shelf.put({ ...kept, id: "b", name: "Le Ravin", origin });
      saveLoadout({ ...loadLoadout(), mine: "b" });
      const { page, map } = await open("carte");
      expect(map("Chez Zoé").textContent).toContain("Créée par vous");
      expect(map("Le Ravin").textContent).toContain("Une carte de Max");
      expect(page.querySelector(".place")!.textContent).not.toContain("Votre");
    });
  });

  it("règle les secondes de sablier, les points des zones, la durée du virus", async () => {
    const names = (page: HTMLElement) =>
      [...page.querySelectorAll(".step input")].map((one) =>
        one.getAttribute("aria-label"),
      );
    await (await show()).press("Le sablier", ".step");
    expect(names((await show("regles")).page)).toEqual(["À tenir", "Durée"]);
    await (await show()).press("Zones", ".step");
    const zones = await show("regles");
    expect(names(zones.page)).toEqual(["Points", "Durée"]);
    expect(zones.page.textContent).toContain("Tir allié");
    await (await show()).press("Virus", ".step");
    const virus = await show("regles");
    expect(names(virus.page)).toEqual(["Durée"]);
    expect(virus.page.textContent).not.toContain("Tir allié");
  });

  it("retient le mode, et règle ce qui le concerne", async () => {
    const { page, press, steps } = await show();
    expect(page.querySelectorAll(".modes button")).toHaveLength(11);
    await press("Équipes", ".step");
    expect(loadRules()).toEqual(advised("teams"));
    expect(steps()[0]).toContain("Équipes");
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

  it("mène la horde à la villa, ou à Karaoké-chō", async () => {
    const { press } = await show();
    await press("Horde", ".step");
    expect(loadRules()).toEqual(advised("horde"));
    expect(loadLoadout().map).toBe("manor");
    const where = await show("carte");
    const maps = [...where.page.querySelectorAll(".maps button > b")];
    expect(maps.map((map) => map.textContent)).toEqual([
      ...["Villa Sépulcre", "Karaoké-chō", "Carte inventée"],
    ]);
    const rules = await show("regles");
    expect(rules.page.textContent).toContain("À la fois");
    expect(rules.page.textContent).not.toContain("Troupe");
    const names = [...rules.page.querySelectorAll(".gauge input")].map(
      (input) => input.getAttribute("aria-label"),
    );
    expect(names).toEqual(["Vies"]);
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
    expect(page.querySelectorAll(".cast [aria-pressed]")).toHaveLength(
      CASTS.length,
    );
    await press("Hana", ".cast");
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

  it("ne propose à un invité du salon que son personnage", async () => {
    const { page, press, go, steps } = await show("regles", "en-ligne");
    expect(steps()).toHaveLength(1);
    expect(page.querySelectorAll(".cast [aria-pressed]")).toHaveLength(
      CASTS.length,
    );
    expect(page.textContent).not.toContain("Jouer");
    await press("Retour");
    expect(go).toHaveBeenLastCalledWith(["/en-ligne"]);
  });

  it("laisse l'hôte du salon régler la partie, sauf le nombre de bots", async () => {
    TestBed.inject(OnlineService).lobby.set({
      ...{ step: "lobby", code: "ABCDE", host: true, me: 0 },
      players: [
        {
          name: "Ana",
          cast: null,
          made: null,
          busy: false,
          playing: false,
          camp: 0,
        },
      ],
      table: {
        ...{ map: null, craft: null, set: DEFAULT_SET, rules: FIRST_RULES },
        ...{ troop: "Toutes époques", faces: [] },
      },
    });
    const { page, steps } = await show("regles", "en-ligne");
    expect(steps()).toHaveLength(4);
    expect(page.textContent).toContain("Victimes");
    expect(page.textContent).not.toContain("Nombre");
    const { press, go } = await show("carte", "en-ligne");
    await press("Froidecuisse", ".step");
    expect(loadLoadout().map).toBe("castle");
    expect(go).toHaveBeenLastCalledWith(["/en-ligne"]);
  });
});
