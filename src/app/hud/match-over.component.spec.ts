import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { SAMPLES } from "../craft/samples";
import type { Playable } from "../game/craft-modes";
import { MemoryShelf, SHELF } from "../game/map-shelf";
import { parcelOf } from "../game/parcel";
import type { Rank } from "../game/standings";
import { KeeperService } from "../net/keeper.service";
import { LIVE } from "../shared/live-cast.component";
import { MatchOverComponent } from "./match-over.component";

describe("la fin de partie", () => {
  const me: Rank = {
    name: "Vous",
    cast: "hana" as const,
    made: null,
    look: null,
    kills: 10,
    deaths: 2,
    me: true,
    mine: null,
    lives: null,
    held: null,
    feats: [{ name: "Sniper", line: "Ses victimes tombent à 18 m" }],
  };
  const rosa: Rank = {
    ...{
      name: "Rosa",
      cast: "rosa" as const,
      made: null,
      look: null,
      kills: 7,
      deaths: 4,
      me: false,
    },
    ...{ feats: [], mine: null, lives: null, held: null },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LIVE, useValue: () => new Promise(() => undefined) },
      ],
    });
  });

  const show = async (inputs: Record<string, unknown>) => {
    const fixture = TestBed.createComponent(MatchOverComponent);
    for (const [name, value] of Object.entries({
      played: 64.3,
      ...inputs,
    })) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const actions = [...page.querySelectorAll("a, button")].map((b) =>
      b.textContent?.trim(),
    );
    return { page, actions };
  };

  it("montre le handicap de ceux qui en ont un", async () => {
    const { page } = await show({
      ranks: [{ ...me, handicap: "heavy" }, rosa],
    });
    const badges = [...page.querySelectorAll("app-handicap-badge")];
    expect(badges.map((b) => b.textContent)).toEqual([
      expect.stringContaining("Fort"),
    ]);
  });

  it("montre le vainqueur, ou le meilleur du camp qui gagne", async () => {
    const star = (page: HTMLElement) =>
      page.querySelector("app-live-cast img")?.getAttribute("src");
    const alone = await show({ ranks: [rosa, me] });
    expect(star(alone.page)).toContain("rosa");
    const ours = { ...me, mine: true, kills: 3 };
    const theirs = { ...rosa, mine: false, kills: 5 };
    const camps = await show({ ranks: [ours, theirs] });
    expect(star(camps.page)).toContain("rosa");
    const even = await show({ ranks: [ours, { ...theirs, kills: 3 }] });
    expect(star(even.page)).toContain("hana");
  });

  it("fête une victoire, avec le temps qu'elle a pris", async () => {
    const { page, actions } = await show({ ranks: [me, rosa] });
    expect(page.querySelector("h1")?.textContent).toBe("Victoire !");
    expect(page.textContent).toContain("10 points en 1:04");
    expect(actions).toEqual([
      ...["Rejouer", "Succès", "Changer la partie", "Quitter"],
    ]);
    expect(page.querySelectorAll("tbody app-face")).toHaveLength(2);
    expect(page.querySelector(".me")?.textContent).toContain("Vous");
  });

  it("donne ma place dans une défaite", async () => {
    const ranks = [rosa, { ...me, kills: 1 }];
    const { page } = await show({ ranks });
    expect(page.querySelector("h1")?.textContent).toBe("Rosa l'emporte");
    expect(page.textContent).toContain("Vous finissez n° 2, avec 1 point");
    expect(page.textContent).not.toContain("1 points");
  });

  it("ne propose pas à un invité ce qui lui ferait quitter la partie", async () => {
    const guest = { ranks: [me, rosa], host: false, online: true };
    const { page, actions } = await show(guest);
    expect(actions).toEqual(["Au salon", "Succès", "Quitter le groupe"]);
    expect(page.textContent).toContain("L’hôte choisit la suite");
  });

  it("laisse l'hôte relancer, sans quitter les autres", async () => {
    const { actions } = await show({ ranks: [me, rosa], online: true });
    expect(actions).toEqual([
      ...["Rejouer", "Changer la partie", "Succès", "Quitter le groupe"],
    ]);
  });

  it("propose de garder la carte d'un ami, puis dit qu'elle y est", async () => {
    const shelf = new MemoryShelf();
    TestBed.overrideProvider(SHELF, { useValue: shelf });
    const map = {
      ...{ id: "carte1", name: "Le Ravin", plan: SAMPLES.petite },
      ...{ photo: "", touched: 5, before: null },
    } as Playable;
    await TestBed.inject(KeeperService).look(parcelOf(map, "Max"));
    const guest = { ranks: [me, rosa], host: false, online: true };
    const { page, actions } = await show(guest);
    expect(actions).toEqual([
      ...["Au salon", "Garder cette carte", "Succès", "Quitter le groupe"],
    ]);
    page.querySelector<HTMLButtonElement>("app-keep-map button")!.click();
    await new Promise((done) => setTimeout(done, 20));
    expect(page.querySelector("app-keep-map")!.textContent).toContain(
      "Dans vos cartes",
    );
    expect(await shelf.all()).toHaveLength(1);
  });

  it("montre les succès, puis leur explication d'un appui", async () => {
    const { page } = await show({ ranks: [me, rosa] });
    expect(page.querySelector("tbody .me small")?.textContent).toBe("Sniper");
    expect(page.textContent).not.toContain("tombent à 18 m");
    const button = [...page.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "Succès",
    )!;
    button.click();
    await new Promise((done) => setTimeout(done));
    expect(page.querySelector(".stories")?.textContent).toContain(
      "tombent à 18 m",
    );
    expect(button.textContent?.trim()).toBe("Classement");
  });

  it("n'en parle pas tant qu'ils ne sont pas arrivés", async () => {
    const { actions } = await show({ ranks: [{ ...me, feats: [] }, rosa] });
    expect(actions).not.toContain("Succès");
  });

  it("sépare les deux camps, avec leur total", async () => {
    const goro = { ...rosa, name: "Goro", kills: 12, mine: false };
    const ranks = [
      ...[goro, { ...rosa, mine: false }],
      ...[{ ...me, mine: true }],
    ];
    const { page } = await show({ ranks });
    expect(page.querySelector("h1")?.textContent).toBe("Défaite");
    expect(page.textContent).toContain("10 à 19");
    const camps = [...page.querySelectorAll(".camp")].map((c) =>
      c.textContent?.replace(/\s+/g, " ").trim(),
    );
    expect(camps[0]).toMatch(/^Eux.*19/);
    expect(camps[1]).toMatch(/^Nous.*10/);
    const won = await show({ ranks: [...ranks].reverse() });
    expect(won.page.querySelector("h1")?.textContent).toBe("Défaite");
  });

  it("dit égalité quand les camps finissent au même point", async () => {
    const ranks = [
      { ...me, mine: true },
      { ...rosa, kills: 10, mine: false },
    ];
    const { page } = await show({ ranks });
    expect(page.querySelector("h1")?.textContent).toBe("Égalité");
  });

  it("montre le temps tenu dans un compte à rebours", async () => {
    const ranks = [
      { ...me, held: 192 },
      { ...rosa, held: 75 },
    ];
    const { page } = await show({ ranks, played: 192 });
    expect(page.querySelector("thead")?.textContent).toContain("Tenu");
    expect(page.querySelector("tbody")?.textContent).toContain("1:15");
    expect(page.textContent).toContain("Dernier debout en 3:12");
  });

  it("montre les vies en survie", async () => {
    const ranks = [
      { ...rosa, lives: 2 },
      { ...me, lives: 0 },
    ];
    const { page } = await show({ ranks });
    expect(page.querySelector("thead")?.textContent).toContain("Vies");
    expect(page.textContent).toContain("Vous finissez n° 2");
    const won = await show({ ranks: [{ ...me, lives: 1 }, rosa] });
    expect(won.page.textContent).toContain("Dernier debout en 1:04");
  });

  const heads = (page: HTMLElement) =>
    [...page.querySelectorAll("thead th")].map((th) => th.textContent?.trim());

  it("classe au temps passé avec le sablier", async () => {
    const ranks = [
      { ...rosa, points: 60.2 },
      { ...me, points: 12, kills: 9 },
    ];
    const { page } = await show({ ranks, mode: "hourglass" });
    expect(heads(page)).toEqual(["Classement", "Sablier", "Victimes"]);
    const cells = [...page.querySelectorAll("tbody .me td")];
    expect(cells.slice(2).map((td) => td.textContent)).toEqual(["0:12", "9"]);
    expect(page.textContent).toContain("Vous finissez n° 2, avec 12 s");
  });

  it("donne le score des zones, et ce que chacun a pris", async () => {
    const ranks = [
      { ...me, mine: true, total: 200, deeds: 4 },
      { ...rosa, mine: false, total: 150, deeds: 3, kills: 30 },
    ];
    const { page } = await show({ ranks, mode: "zones" });
    expect(page.querySelector("h1")?.textContent).toBe("Victoire !");
    expect(page.textContent).toContain(
      "200 à 150, dont 4 zones prises par vous",
    );
    expect(heads(page)).toEqual(["Classement", "Zones", "Victimes"]);
  });

  it("compte les points de règne du Colosse", async () => {
    const ranks = [
      { ...me, points: 60.4, kills: 6 },
      { ...rosa, points: 41.9 },
    ];
    const { page } = await show({ ranks, mode: "colossus", played: 150 });
    expect(heads(page)).toEqual(["Classement", "Règne", "Victimes"]);
    expect(page.textContent).toContain("60 points de règne en 2:30");
    const cells = [...page.querySelectorAll("tbody .me td")];
    expect(cells.slice(2).map((td) => td.textContent)).toEqual(["60", "6"]);
  });

  it.each([
    [73, 45, "Victoire !", "Votre protégé a tenu 1:13, le leur 0:45"],
    [
      ...([120.08, 120.112, "Défaite"] as const),
      "Votre protégé a tenu 2:00, le leur 2:00, 80 de vie contre 112",
    ],
  ])("compare les temps des deux protégés : %s, %s", async (a, b, won, sum) => {
    const ranks = [
      { ...me, mine: true, total: a },
      { ...rosa, mine: false, total: b },
    ];
    const { page } = await show({ ranks, mode: "escort", played: 200 });
    expect(page.textContent).toContain(won);
    expect(page.querySelector(".sum")!.textContent).toBe(sum);
  });

  it("compte au magot les butins rapportés", async () => {
    const ranks = [
      { ...me, mine: true, total: 3, deeds: 2 },
      { ...rosa, mine: false, total: 1, deeds: 1 },
    ];
    const { page } = await show({ ranks, mode: "heist" });
    expect(page.querySelector("h1")?.textContent).toBe("Victoire !");
    expect(page.textContent).toContain(
      "3 à 1, dont 2 butins rapportés par vous",
    );
    expect(heads(page)).toEqual(["Classement", "Butins", "Victimes"]);
  });

  it("fait gagner tous ceux qui ont échappé au virus", async () => {
    const ranks = [
      { ...rosa, points: 180, deeds: 0, won: true },
      { ...me, points: 180, deeds: 0, won: true },
      { ...rosa, points: 20, deeds: 3, won: false },
    ];
    const { page } = await show({ ranks, mode: "virus", played: 180 });
    expect(page.querySelector("h1")?.textContent).toBe("Victoire !");
    expect(page.textContent).toContain("Vous avez échappé au virus");
    expect(heads(page)).toEqual(["Classement", "Sain", "Contaminés"]);
    const lost = await show({
      ranks: [
        { ...rosa, won: true, points: 180, deeds: 0 },
        { ...me, won: false, points: 65, deeds: 2 },
      ],
      mode: "virus",
    });
    expect(lost.page.querySelector("h1")?.textContent).toBe("Rosa l'emporte");
    expect(lost.page.textContent).toContain(
      "Le virus vous a eu au bout de 1:05",
    );
  });

  it("dit la vague atteinte, et les points contre la horde", async () => {
    const ranks = [{ ...me, wave: 7, points: 640, kills: 52, won: false }];
    const { page } = await show({ ranks, mode: "horde", played: 312 });
    expect(page.querySelector("h1")?.textContent).toBe("Vague 7");
    expect(page.textContent).toContain(
      "La horde vous a eu au bout de 5:12, avec 640 points",
    );
    expect(heads(page)).toEqual(["Classement", "Points", "Victimes"]);
  });

  it("ramène à sa carte quand on y jouait", async () => {
    const links = async (inputs: object) => {
      const { page } = await show({ ranks: [me, rosa], ...inputs });
      return [...page.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    };
    expect(await links({})).toEqual(["/arcade?etape=perso", "/"]);
    expect(await links({ built: "abc" })).toEqual(["/editeur?id=abc"]);
  });
});
