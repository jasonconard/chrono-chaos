import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import type { Blueprint, Hall } from "../../craft/blueprint";
import { type Fault, type Report, inspect } from "../../craft/check";
import { work } from "../../craft/workshop";
import { FULL } from "../../craft/model";
import { PAD } from "../../input/gamepad";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import type { VisitOptions, Visitor } from "../../game/visit";
import type { Orbit } from "../../render/orbit";
import { BOARDS, type Board } from "./board";
import { EditorComponent } from "./editor.component";
import { VISITS } from "./visits";

const hall = (x: number, z: number, w: number, d: number): Hall => ({
  ...{ x, z, w, d, dress: "saloon" },
});

/** Une maquette qui ne dessine rien */
class FakeBoard implements Board {
  weight = 1000;
  readonly shown: Blueprint[] = [];
  onView = () => undefined;
  ghost = vi.fn();
  picked = vi.fn();
  carry = vi.fn();
  inspect = async (plan: Blueprint): Promise<Report | null> => inspect(plan);
  repair = async (plan: Blueprint, fault: Fault | null) =>
    work({ type: "repair", plan, fault }, () => 0)[0] as Blueprint | null;
  invent = async () => null;
  photo = vi.fn(async () => "data:image/webp;base64,AAAA");
  dispose = vi.fn();
  async show(plan: Blueprint) {
    this.shown.push(plan);
    return this.weight;
  }
}

describe("l'éditeur de cartes", () => {
  let shelf: MemoryShelf;
  let board: FakeBoard;
  let wide = false;
  let orbit: Orbit;
  const visit = vi.fn<(options: VisitOptions) => Visitor>(() => ({
    ...{ show: vi.fn(), roam: vi.fn(), dispose: vi.fn() },
    pose: () => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }),
    photo: async () => "",
    baked: async () => null,
  }));
  beforeEach(() => {
    visit.mockClear();
    wide = false;
    shelf = new MemoryShelf();
    board = new FakeBoard();
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduced-motion") || wide,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SHELF, useValue: shelf },
        {
          provide: VISITS,
          useValue: { start: async (options: VisitOptions) => visit(options) },
        },
        {
          provide: BOARDS,
          useValue: {
            open: async (_: unknown, view: Orbit) => {
              orbit = view;
              view.resize(827, 374);
              return board;
            },
          },
        },
      ],
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  /** Pourquoi on ouvre l'éditeur, dans l'adresse */
  let visite: string | undefined;
  afterEach(() => (visite = undefined));

  const show = async (...halls: Hall[]) => {
    const plan: Blueprint = {
      ...{ version: 1, name: "Le Bar", halls, spawns: [], arms: [] },
      ground: { x: 0, z: 0, w: 40, d: 40 },
    };
    await shelf.put({
      ...{ id: "a", name: "Le Bar", plan, photo: "", touched: 1, before: null },
    });
    const fixture = TestBed.createComponent(EditorComponent);
    fixture.componentRef.setInput("id", "a");
    fixture.componentRef.setInput("visite", visite);
    document.body.appendChild(fixture.nativeElement);
    const settle = async () => {
      await fixture.whenStable();
      await new Promise((done) => setTimeout(done));
      await fixture.whenStable();
    };
    await settle();
    const page = fixture.nativeElement as HTMLElement;
    const button = (name: string) =>
      [...page.querySelectorAll("button")].find(
        (one) =>
          one.textContent!.trim() === name ||
          one.getAttribute("aria-label") === name,
      )!;
    const press = async (name: string) => {
      button(name).click();
      await settle();
    };
    /** Un toucher bref au milieu de cette case */
    const touch = async (x: number, z: number) => {
      const [offsetX, offsetY] = orbit.project(x, 0, z);
      const canvas = page.querySelector("canvas")!;
      for (const type of ["pointerdown", "pointerup"]) {
        const event = new Event(type);
        Object.assign(event, {
          ...{ pointerId: 1, pointerType: "touch", button: 0 },
          ...{ offsetX, offsetY },
        });
        canvas.dispatchEvent(event);
      }
      await settle();
    };
    const key = async (name: string, more: KeyboardEventInit = {}) => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: name, bubbles: true, ...more }),
      );
      await settle();
    };
    const last = () => board.shown.at(-1)!;
    return { fixture, page, button, press, touch, key, last, settle };
  };

  it("pose une salle choisie dans la bande", async () => {
    const { page, press, last } = await show();
    await press("Petite");
    expect(page.textContent).toContain("s’ouvrira ici");
    await press("Poser");
    expect(last().halls).toHaveLength(1);
    // Elle est choisie : on peut la modifier aussitôt
    expect(page.textContent).toContain("Saloon");
    expect(page.textContent).toContain("4 × 4 m");
    await press("Défaire");
    expect(last().halls).toHaveLength(0);
  });

  it("éteint « Poser » quand la place est prise, et dit pourquoi", async () => {
    const { page, button, press, touch, last } = await show(hall(4, 4, 32, 30));
    await press("Petite");
    await touch(20, 20);
    expect(button("Poser").getAttribute("aria-disabled")).toBe("true");
    expect(page.querySelector("[role=status]")!.textContent).toContain(
      "La place est prise",
    );
    await press("Poser");
    expect(page.querySelector("[role=alert]")!.textContent).toContain("prise");
    await press("Annuler");
    expect(last().halls).toHaveLength(1);
  });

  it("choisit une salle du doigt, et la lâche en touchant ailleurs", async () => {
    const { page, touch, button } = await show(hall(10, 10, 12, 10));
    await touch(16, 15);
    expect(page.textContent).toContain("12 × 10 m");
    expect(page.querySelectorAll(".grip")).toHaveLength(4);
    await touch(34, 34);
    expect(button("Petite")).toBeDefined();
  });

  it("s'approche d'une salle trop petite pour les doigts, pas des autres", async () => {
    const { touch } = await show(hall(4, 4, 6, 5), hall(20, 20, 8, 8));
    const { far } = orbit.state;
    await touch(7, 6);
    expect(orbit.state.far).toBeLessThan(far / 2);
    const near = orbit.state.far;
    await touch(22, 22);
    expect(orbit.state.far).toBe(near);
  });

  it("garde sous les yeux la salle qu'on prend, même si l'aimant l'éloigne", async () => {
    const { press } = await show(hall(4, 4, 32, 14));
    orbit.zoom(4);
    await press("Grande");
    // (le devant de la salle, sous le grand bâtiment)
    const [x, y] = orbit.project(20, 0, 26);
    expect(x).toBeGreaterThan(64);
    expect(x).toBeLessThan(827 - 64);
    expect(y).toBeGreaterThan(62);
    expect(y).toBeLessThan(374 - 100);
  });

  it("tire un côté avec sa poignée", async () => {
    const { page, touch, last, settle } = await show(hall(10, 10, 12, 10));
    await touch(16, 15);
    const grip = page.querySelector("[data-side=e]")!;
    const send = (type: string, x: number) => {
      const [clientX, clientY] = orbit.project(x, 0, 15);
      const event = new Event(type);
      Object.assign(event, { pointerId: 3, clientX, clientY });
      grip.dispatchEvent(event);
    };
    send("pointerdown", 22);
    send("pointermove", 25);
    send("pointerup", 25);
    await settle();
    expect(last().halls[0]).toMatchObject({ x: 10, w: 15 });
  });

  it("montre sous terre le contour des salles du dessus", async () => {
    const { page, press } = await show(hall(4, 4, 6, 5), {
      ...hall(4, 4, 6, 5),
      level: 1,
    });
    expect(page.querySelectorAll("polygon")).toHaveLength(0);
    await press("Étage du dessous");
    // (le terrain, et la salle du rez-de-chaussée)
    expect(page.querySelectorAll("polygon")).toHaveLength(2);
  });

  it("change un côté de mur, morceau par morceau", async () => {
    const { page, touch, press, last } = await show(hall(10, 10, 8, 8));
    await touch(14, 14);
    await press("Murs");
    expect(page.textContent).toContain("Côté sud");
    await press("Fenêtre");
    expect(last().halls[0]!.walls!.s).toHaveLength(3);
    await press("Fenêtre, morceau 3");
    await press("Porte");
    expect(last().halls[0]!.walls!.s).toMatchObject([
      ...[{ kind: "window" }, { kind: "door" }, { kind: "window" }],
    ]);
    await press("Terminé");
    expect(page.textContent).toContain("Habillage");
  });

  it("habille la salle, et règle sa hauteur", async () => {
    const { touch, press, last } = await show(hall(10, 10, 8, 8));
    await touch(14, 14);
    await press("Habillage");
    await press("Écurie");
    expect(last().halls[0]!.dress).toBe("barn");
    await press("Sol");
    await press("Dalles");
    expect(last().halls[0]!.finish).toEqual({ floor: "slab" });
    await press("Terminé");
    await press("Hauteur");
    await press("Deux étages");
    await press("Longueur : un mètre de plus");
    expect(last().halls[0]).toMatchObject({ tall: 2, w: 9 });
  });

  it("sait qu'une terrasse de bureau est déjà à ciel ouvert", async () => {
    const roof = { ...hall(10, 10, 8, 8), dress: "tower/roof" };
    const { touch, press, button } = await show(roof);
    await touch(14, 14);
    await press("Hauteur");
    const open = button("Ciel ouvert");
    expect(open.getAttribute("aria-pressed")).toBe("true");
  });

  it("n'offre plus de salles quand la carte est pleine", async () => {
    board.weight = FULL;
    const { page, button } = await show(hall(4, 4, 6, 6));
    expect(button("Petite").disabled).toBe(true);
    expect(page.textContent).toContain("Carte pleine");
    expect(page.textContent).toContain("100 %");
  });

  it("suit le clavier, sauf quand on écrit le nom", async () => {
    const { page, touch, press, key, last } = await show(hall(10, 10, 8, 8));
    await touch(14, 14);
    await key("d", { ctrlKey: true });
    await key("Enter");
    expect(last().halls).toHaveLength(2);
    await key("Delete");
    expect(last().halls).toHaveLength(1);
    await key("z", { metaKey: true });
    expect(last().halls).toHaveLength(2);
    await press("Renommer la carte");
    const field = page.querySelector("input")!;
    field.value = "Chez Rosa";
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Delete", bubbles: true }),
    );
    await press("Terminé");
    expect(last().halls).toHaveLength(2);
    expect(page.textContent).toContain("Chez Rosa");
  });

  it("passe de la maquette à la bande avec la manette, et en revient", async () => {
    const down = new Set<number>();
    const pad = () => ({
      ...{ connected: true, mapping: "standard", axes: [0, 0, 0, 0] },
      buttons: Array.from({ length: 17 }, (_, i) => ({
        pressed: down.has(i),
        value: 0,
      })),
    });
    vi.stubGlobal("navigator", { getGamepads: () => [pad()] });
    const { page, last, settle } = await show(hall(16, 16, 8, 8));
    const hit = async (button: number) => {
      for (const pressed of [true, false]) {
        down[pressed ? "add" : "delete"](button);
        await new Promise((done) => setTimeout(done, 60));
      }
      await settle();
    };
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    const focused = () => document.activeElement!.textContent!.trim();
    // (un bouton déjà tenu à la première lecture ne compte pas)
    await new Promise((done) => setTimeout(done, 60));
    await hit(PAD.y);
    expect(focused()).toBe("Petite");
    await hit(PAD.b);
    expect(go).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
    // A, sur le viseur au milieu : la salle ; puis Y, « Déplacer », et A
    await hit(PAD.a);
    expect(page.textContent).toContain("8 × 8 m");
    await hit(PAD.y);
    expect(focused()).toBe("Déplacer");
    await hit(PAD.a);
    expect(page.textContent).toContain("Poser");
    // On conduit de nouveau la maquette : A pose
    await hit(PAD.x);
    await hit(PAD.a);
    expect(last().halls).toHaveLength(1);
    expect(page.textContent).toContain("Déplacer");
    expect(go).not.toHaveBeenCalled();
  });

  it("recule pas à pas avec Échap, puis quitte", async () => {
    const { page, touch, press, key } = await show(hall(10, 10, 8, 8));
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    await touch(14, 14);
    await press("Murs");
    await key("Escape");
    expect(page.textContent).toContain("Habillage");
    await key("Escape");
    expect(page.textContent).toContain("Petite");
    expect(go).not.toHaveBeenCalled();
    await key("Escape");
    expect(go).toHaveBeenCalledWith(["/cartes"]);
  });

  it("prend une photo et enregistre en partant", async () => {
    const { fixture, press } = await show();
    await press("Petite");
    await press("Poser");
    expect(await fixture.componentInstance.mayLeave()).toBe(true);
    const kept = (await shelf.find("a"))!;
    expect(kept.photo).toContain("data:image/webp");
    expect(kept.plan!.halls).toHaveLength(1);
  });

  it("dit une fois que l'appareil refuse d'enregistrer", async () => {
    const { page, press } = await show();
    vi.spyOn(shelf, "put").mockResolvedValue(false);
    await press("Petite");
    await press("Poser");
    await new Promise((done) => setTimeout(done, 700));
    expect(page.textContent).toContain("Pas enregistré");
    await press("Compris");
    expect(page.textContent).not.toContain("Pas enregistré");
  });

  it("pose des points de jeu à la suite, et déplace leurs repères", async () => {
    const { page, press, touch, last, settle } = await show(hall(4, 4, 32, 30));
    await press("Jeu");
    await press("Arme 3");
    await touch(12, 14);
    await touch(20, 14);
    expect(last().arms).toMatchObject([{ slot: 3 }, { slot: 3 }]);
    const markers = () => [
      ...page.querySelectorAll<HTMLElement>("app-markers button"),
    ];
    expect(markers()).toHaveLength(2);
    const send = (type: string, x: number, z: number) => {
      const [clientX, clientY] = orbit.project(x, 0, z);
      const event = new Event(type);
      Object.assign(event, { pointerId: 4, clientX, clientY });
      markers()
        .find((one) => one.dataset["key"] === "arm0")!
        .dispatchEvent(event);
    };
    send("pointerdown", 12, 14);
    send("pointermove", 16, 20);
    await settle();
    // (déplacé dans la page, un bouton perdrait le doigt qui le tient)
    expect(markers().map((one) => one.dataset["key"])).toEqual([
      ...["arm0", "arm1"],
    ]);
    send("pointerup", 16, 20);
    await settle();
    expect(last().arms[0]).toMatchObject({ x: 16, z: 20 });
    // Il est choisi : on peut l'enlever
    await press("Supprimer");
    expect(last().arms).toHaveLength(1);
    // Hors de l'onglet, les repères s'effacent
    await press("Salles");
    expect(markers()).toHaveLength(0);
  });

  it("prend un objet dans la bande, le pose, puis le change", async () => {
    const { page, press, touch, last } = await show(hall(4, 4, 32, 30));
    await press("Décor");
    await press("Meubles");
    await press("Tonneau");
    await touch(20, 18);
    expect(board.carry.mock.lastCall![0]).toMatchObject([{ piece: "tonneau" }]);
    expect(last().things ?? []).toHaveLength(0);
    await press("Poser");
    expect(last().things).toMatchObject([{ piece: "tonneau" }]);
    // La bande revient : on peut en prendre un autre aussitôt
    expect(page.textContent).toContain("Aux murs");
    const { x, z } = last().things![0]!;
    await touch(x, z);
    expect(page.textContent).toContain("Remplacer");
    await press("Remplacer");
    await press("Comptoir");
    expect(last().things).toMatchObject([{ piece: "comptoir" }]);
    await press("Supprimer");
    expect(last().things).toHaveLength(0);
    await press("Défaire");
    expect(last().things).toHaveLength(1);
  });

  it("choisit, prend et repose un repère ou un objet au clavier", async () => {
    const { press, key, last, touch } = await show(hall(4, 4, 32, 30));
    await press("Jeu");
    await press("Soin");
    // (le viseur est au milieu de la carte)
    await key("Enter");
    await key("Escape");
    expect(last().kits).toHaveLength(1);
    const { x, z } = last().kits![0]!;
    await key("Enter");
    expect(document.body.textContent).toContain("Rend des points de vie");
    await key("Enter");
    await key("ArrowRight");
    await key("ArrowRight");
    await key("Enter");
    expect(last().kits![0]!.x).toBeGreaterThan(x + 1);
    expect(last().kits![0]!.z).toBeCloseTo(z, 0);
    await key("Escape");
    // Un objet, pareil ; « Échap » le rend à sa place
    await press("Décor");
    await press("Meubles");
    await press("Tonneau");
    await touch(12, 12);
    await press("Poser");
    const barrel = last().things![0]!;
    const look = () => Object.assign(orbit.state, { x: barrel.x, z: barrel.z });
    look();
    await key("Enter");
    await key("Enter");
    await key("ArrowDown");
    await key("Escape");
    expect(last().things).toEqual([barrel]);
    // (il est resté choisi)
    look();
    await key("Enter");
    await key("ArrowDown");
    await key("Enter");
    expect(last().things![0]!.z).toBeGreaterThan(barrel.z + 0.5);
  });

  it("meuble une salle, et un seul pas rend celle d'avant", async () => {
    const { press, touch, last } = await show(hall(8, 8, 14, 10));
    await touch(15, 13);
    await press("Meubler");
    const first = last().things!;
    expect(first.length).toBeGreaterThan(0);
    await press("Meubler");
    expect(last().things).not.toEqual(first);
    await press("Défaire");
    expect(last().things ?? []).toHaveLength(0);
  });

  it("montre ce qui manque, et le répare", async () => {
    const { page, button, press, last } = await show();
    await new Promise((done) => setTimeout(done, 600));
    const open = page.querySelector<HTMLElement>(".check")!;
    const count = Number(open.textContent!.trim());
    expect(count).toBeGreaterThan(1);
    await press(open.getAttribute("aria-label")!);
    await press("Tout réparer");
    expect(last().bases).toHaveLength(2);
    await new Promise((done) => setTimeout(done, 600));
    await press("Fermer");
    expect(button("Contrôle")).toBeDefined();
  });

  it("règle l'heure et la musique, sans écrire ce qui est d'origine", async () => {
    const { press, last } = await show(hall(8, 8, 14, 10));
    await press("Réglages de la carte");
    await press("Nuit");
    expect(last().mood).toEqual({ hour: "night" });
    await press("Son");
    await press("Villa Sépulcre");
    expect(last().mood).toEqual({ hour: "night", tune: "manor" });
    await press("Ciel");
    await press("Soir");
    expect(last().mood).toEqual({ tune: "manor" });
  });

  it("montre sur la maquette le bord qu'on règle, et change celui-là", async () => {
    const { press, last } = await show(hall(8, 8, 14, 10));
    await press("Réglages de la carte");
    await press("Bords");
    await press("Côté est : clôture");
    const [shown, side] = board.picked.mock.lastCall!;
    expect([shown, side]).toEqual([
      { x: 0, z: 0, w: 40, d: 40, level: 0, tall: 1 },
      "e",
    ]);
    await press("Vide");
    expect(last().edges).toEqual({ e: "void" });
    await press("Défaire");
    expect(last().edges).toBeUndefined();
    await press("Fermer");
    expect(board.picked.mock.lastCall![0]).toBeNull();
  });

  it("part jouer en disant d'où il vient", async () => {
    const { press } = await show(hall(8, 8, 14, 10));
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    await press("Jouer");
    const queryParams = { carte: "a", retour: "editeur" };
    expect(go).toHaveBeenCalledWith(["/jeu"], { queryParams });
  });

  it("montre tout à la fois sur un grand écran", async () => {
    wide = true;
    const { page, touch, button, settle } = await show(hall(10, 10, 12, 10));
    await touch(16, 15);
    expect(button("Petite")).toBeDefined();
    expect(button("RDC").getAttribute("aria-pressed")).toBe("true");
    expect(button("Longueur : un mètre de plus")).toBeDefined();
    expect(page.textContent).toContain("Clic droit");
    // (en posant une salle, le panneau de droite reste là)
    button("Petite").click();
    await settle();
    expect(button("Poser")).toBeDefined();
    expect(page.querySelector(".choice")).not.toBeNull();
  });

  it("descend dans la carte là où l'on regarde, et remonte au même endroit", async () => {
    const { page, press, settle, last } = await show(hall(4, 4, 12, 12));
    await press("Étage du dessus");
    orbit.pan(40, 0);
    orbit.turn(0.4);
    await settle();
    const before = { ...orbit.state };
    const shown = board.shown.length;
    await press("Visiter");
    await settle();
    expect(visit).toHaveBeenCalledOnce();
    const { from, wish } = visit.mock.calls[0]![0];
    expect(from).toMatchObject({ level: 1, yaw: before.yaw });
    expect(wish.saved).toBe(last());
    expect(page.querySelector(".page")!.hasAttribute("inert")).toBe(true);
    // (la maquette attend, sans se redessiner)
    expect(board.shown).toHaveLength(shown);
    await press("Au plan");
    expect(page.querySelector("app-visit")).toBeNull();
    expect(orbit.state).toEqual(before);
    expect(page.querySelector(".levels output")!.textContent).toBe("1");
    expect(visit.mock.results[0]!.value.dispose).toHaveBeenCalled();
  });

  it("descend aussitôt dans la carte pour sa photo, puis revient à « Partager »", async () => {
    visite = "photo";
    const { page, press, settle } = await show(hall(4, 4, 12, 12));
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    await settle();
    expect(page.querySelector("app-visit")).not.toBeNull();
    await press("Au plan");
    expect(page.querySelector("app-visit")).toBeNull();
    // (une retouche ne redescend pas dans la carte)
    await press("Petite");
    expect(page.querySelector("app-visit")).toBeNull();
    page.querySelector<HTMLElement>("[data-cue=back]")!.click();
    expect(go).toHaveBeenLastCalledWith(["/cartes/partager"], {
      queryParams: { id: "a" },
    });
  });

  it("part jouer depuis la visite, et rien ne reste ouvert", async () => {
    const { page, press, settle } = await show(hall(4, 4, 12, 12));
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    await press("Visiter");
    await settle();
    [...page.querySelectorAll<HTMLElement>("app-visit button")]
      .find((one) => one.textContent!.includes("Jouer"))!
      .click();
    await settle();
    expect(page.querySelector("app-visit")).toBeNull();
    expect(go).toHaveBeenCalledWith(["/jeu"], {
      queryParams: { carte: "a", retour: "editeur" },
    });
  });
});
