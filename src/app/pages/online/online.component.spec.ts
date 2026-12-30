import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { SAMPLES } from "../../craft/samples";
import type { Playable } from "../../game/craft-modes";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { FIRST_RULES, advised } from "../../game/match-rules";
import { type Parcel, parcelOf } from "../../game/parcel";
import { type Lobby, OnlineService } from "../../net/online.service";
import { DEFAULT_SET } from "../../sim/armory";
import { OnlineComponent } from "./online.component";

const PHOTO = "data:image/webp;base64,AAAA";
const map = {
  ...{ id: "carte1", name: "Le Bar du Ravin", plan: SAMPLES.petite },
  ...{ photo: PHOTO, touched: 5, before: null },
} as Playable;
const parcel = parcelOf(map, "Max");
const seat = (name: string, camp: 0 | 1 = 0) => ({
  name,
  cast: null,
  made: null,
  busy: false,
  playing: false,
  camp,
});
const salon = (host: boolean): Lobby => ({
  ...{ step: "lobby", code: "ABCDE", host, me: host ? 0 : 1 },
  players: [seat("Max"), seat("Zoé")],
  table: {
    ...{ map: "tower", set: DEFAULT_SET, rules: FIRST_RULES, faces: [] },
    ...{ troop: "Toutes époques" },
    craft: { stamp: 1, name: "Le Bar du Ravin", by: "Max" },
  },
});
const idle: Lobby = { step: "idle", trouble: null };

describe("l'écran du salon", () => {
  const lobby = signal<Lobby>(idle);
  const arrived = signal<Parcel | null>(null);
  const remaining = signal<number | null>(null);
  const online = {
    ...{ lobby, parcel: arrived, ready: signal(false), remaining },
    ...{ create: vi.fn(), refresh: vi.fn(), leave: vi.fn(), side: vi.fn() },
    ...{ propose: vi.fn(), adopt: vi.fn(), choose: vi.fn() },
  };
  let shelf: MemoryShelf;

  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.clearAllMocks();
    lobby.set(idle);
    arrived.set(null);
    shelf = new MemoryShelf();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SHELF, useValue: shelf },
        { provide: OnlineService, useValue: online },
      ],
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const show = async (creer?: string, envie?: string) => {
    const go = vi.spyOn(TestBed.inject(Router), "navigate");
    go.mockResolvedValue(true);
    const fixture = TestBed.createComponent(OnlineComponent);
    fixture.componentRef.setInput("creer", creer);
    fixture.componentRef.setInput("envie", envie);
    const page = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      for (let i = 0; i < 4; i++) {
        await new Promise((done) => setTimeout(done));
        await fixture.whenStable();
      }
    };
    await settle();
    const button = (text: string) =>
      [...page.querySelectorAll("button")].find((one) =>
        one.textContent!.includes(text),
      );
    return {
      fixture,
      page,
      go,
      settle,
      button,
      row: () => page.querySelector(".row"),
    };
  };

  it("nomme la carte créée et son auteur, puis montre sa photo", async () => {
    lobby.set(salon(false));
    const { row, settle, button } = await show();
    expect(row()!.textContent).toMatch(/Carte de Max\s+Le Bar du Ravin/);
    // (elle arrive un peu après le reste : pas l'image de la carte d'époque)
    expect(row()!.querySelector("img")).toBeNull();
    expect(button("Garder")).toBeUndefined();
    arrived.set(parcel);
    await settle();
    expect(row()!.querySelector("img")!.src).toBe(PHOTO);
  });

  it("laisse un invité la garder", async () => {
    lobby.set(salon(false));
    arrived.set(parcel);
    const { settle, button } = await show();
    button("Garder cette carte")!.focus();
    button("Garder cette carte")!.click();
    await settle();
    expect(await shelf.all()).toHaveLength(1);
    // (le même bouton : on ne perd pas sa place à la manette)
    expect(document.activeElement).toBe(button("Dans vos cartes") ?? null);
  });

  it("ne le propose pas à l'hôte, qui l'a déjà", async () => {
    lobby.set(salon(true));
    arrived.set(parcel);
    const { row, button } = await show();
    expect(row()!.textContent).toMatch(/Carte de Max\s+Le Bar du Ravin/);
    expect(row()!.querySelector("img")!.src).toBe(PHOTO);
    expect(button("Garder")).toBeUndefined();
  });

  it("laisse chacun choisir son camp, dans les modes à deux camps", async () => {
    const room = salon(false) as Extract<Lobby, { step: "lobby" }>;
    lobby.set(room);
    const { page, button, settle } = await show();
    expect(button("Camp")).toBeUndefined();
    expect(page.textContent).not.toContain("Camp 1");
    lobby.set({
      ...room,
      players: [seat("Max"), seat("Zoé", 1)],
      table: { ...room.table, rules: advised("teams") },
    });
    await settle();
    expect(page.textContent).toMatch(/Mode : Équipes\s*20 victimes/);
    const rows = [...page.querySelectorAll("li")];
    expect(rows.map((row) => row.classList.contains("rival"))).toEqual([
      ...[true, false],
    ]);
    expect(rows[0]!.textContent).toContain("Camp 1");
    button("Camp 2")!.click();
    expect(online.side).toHaveBeenCalledWith(0);
  });

  it("dit à qui attend que la partie est en cours, et qui y joue", async () => {
    const room = salon(false) as Extract<Lobby, { step: "lobby" }>;
    lobby.set({
      ...room,
      players: [{ ...seat("Max"), playing: true }, seat("Zoé")],
    });
    const { page, settle } = await show();
    expect(page.textContent).toContain("La partie en cours");
    expect(page.textContent).toContain("Vous jouez la suivante");
    expect(page.querySelector("li")!.textContent).toContain("en jeu");
    remaining.set(200);
    await settle();
    expect(page.textContent).toContain("Encore 3:20");
    remaining.set(0);
    await settle();
    expect(page.textContent).toContain("Finie");
    remaining.set(null);
    lobby.set(room);
    await settle();
    expect(page.textContent).toContain("La prochaine partie");
    expect(page.textContent).toContain("L’hôte va lancer");
  });

  const wishing = (host: boolean): Lobby => {
    const room = salon(host) as Extract<Lobby, { step: "lobby" }>;
    const wish = { map: "manor", mode: "zones" } as const;
    return { ...room, players: [seat("Max"), { ...seat("Zoé"), wish }] };
  };

  it("laisse l'hôte adopter une envie d'un appui", async () => {
    lobby.set(wishing(true));
    const { page, button } = await show();
    expect(page.textContent).toContain("Un appui adopte l’envie");
    const adopt = button("Villa Sépulcre")!;
    expect(adopt.textContent).toContain("Zones");
    expect(adopt.getAttribute("aria-label")).toBe(
      "Adopter l’envie de Zoé : Villa Sépulcre, Zones",
    );
    adopt.click();
    expect(online.adopt).toHaveBeenCalledWith(1);
  });

  it("montre son envie à l'invité, et celles des autres sans bouton", async () => {
    lobby.set(salon(false));
    const { page, settle, button } = await show();
    const link = () => page.querySelector(".me a")!;
    expect(link().textContent).toContain("Proposer");
    expect(link().getAttribute("href")).toBe("/en-ligne?envie=oui");
    lobby.set(wishing(false));
    await settle();
    expect(link().textContent).toContain("Villa Sépulcre");
    lobby.set({ ...wishing(false), me: 0 } as Lobby);
    await settle();
    expect(page.querySelectorAll("li")[1]!.textContent).toContain("Zones");
    expect(button("Villa")).toBeUndefined();
  });

  it("propose une carte et un mode, l'un ou l'autre suffit", async () => {
    lobby.set(salon(false));
    const { fixture, page, go, settle, button } = await show(undefined, "oui");
    expect(online.choose).toHaveBeenCalledWith(true);
    expect(page.textContent).toContain("Votre envie");
    const main = button("Proposer")!;
    expect(main.disabled).toBe(true);
    button("Froidecuisse")!.click();
    button("Horde")!.click();
    await settle();
    // (la Horde ne vient qu'à la villa)
    expect(button("Villa")!.getAttribute("aria-pressed")).toBe("true");
    button("Virus")!.click();
    button("Tour Kurosaki")!.click();
    await settle();
    main.click();
    expect(online.propose).toHaveBeenCalledWith({
      map: "tower",
      mode: "virus",
    });
    expect(go).toHaveBeenCalledWith(["/en-ligne"], { replaceUrl: true });
    fixture.componentRef.setInput("envie", undefined);
    await settle();
    expect(online.choose).toHaveBeenLastCalledWith(false);
    expect(page.textContent).toContain("Salon");
  });

  it("retire son envie, ou revient sans rien changer", async () => {
    lobby.set(wishing(false));
    const { page, button } = await show(undefined, "oui");
    expect(button("Zones")!.getAttribute("aria-pressed")).toBe("true");
    page.querySelector<HTMLButtonElement>("[aria-label='Retour']")!.click();
    expect(online.propose).not.toHaveBeenCalled();
    expect(online.leave).not.toHaveBeenCalled();
    button("Ne rien proposer")!.click();
    expect(online.propose).toHaveBeenCalledWith(null);
  });

  it("n'ouvre pas l'écran des envies à l'hôte", async () => {
    lobby.set(salon(true));
    const { page } = await show(undefined, "oui");
    expect(page.textContent).not.toContain("Votre envie");
    expect(online.choose).not.toHaveBeenCalled();
  });

  it("ne parle pas de bots en horde", async () => {
    const room = salon(true) as Extract<Lobby, { step: "lobby" }>;
    const table = { ...room.table, rules: advised("horde") };
    lobby.set({ ...room, table });
    const { page } = await show();
    expect(page.textContent).toMatch(/Mode : Horde\s*3 vies, 9 à la fois/);
    expect(page.textContent).not.toMatch(/bots|libres|Camp/);
  });

  it("crée le salon tout de suite si on l'a demandé, et l'oublie", async () => {
    const { go } = await show("oui");
    expect(online.create).toHaveBeenCalledOnce();
    // (ni le retour ni un rechargement n'en recréent un)
    expect(go).toHaveBeenCalledWith(["/en-ligne"], { replaceUrl: true });
    const plain = await show();
    expect(online.create).toHaveBeenCalledOnce();
    expect(plain.go).toHaveBeenCalledTimes(1);
  });

  it("garde le salon qu'on tient déjà, avec la nouvelle carte", async () => {
    lobby.set(salon(true));
    await show("oui");
    expect(online.create).not.toHaveBeenCalled();
    expect(online.refresh).toHaveBeenCalled();
    // (invité chez un ami, on ouvre bien le sien)
    lobby.set(salon(false));
    await show("oui");
    expect(online.create).toHaveBeenCalledOnce();
  });
});
