import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { Blueprint } from "../../craft/blueprint";
import { unpacked } from "../../craft/mask";
import { reliefOf } from "../../craft/relief";
import type { Shown } from "../../craft/model";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import type { Orbit } from "../../render/orbit";
import { BOARDS, type Board } from "./board";
import { EditorComponent } from "./editor.component";

const mound = { x: 20, z: 20, w: 10, d: 10, high: 2 } as const;

/** Une maquette qui ne dessine rien */
class FakeBoard implements Board {
  weight = 1000;
  orbit: Orbit | null = null;
  readonly shown: Blueprint[] = [];
  onView = () => undefined;
  ghost = vi.fn();
  picked = vi.fn();
  carry = vi.fn<Board["carry"]>();
  inspect = async () => null;
  repair = async () => null;
  invent = async () => null;
  photo = async () => "";
  dispose = vi.fn();
  /** (comme la vraie, elle met la vue à l'étage montré) */
  async show(plan: Blueprint, { level }: Shown) {
    this.shown.push(plan);
    this.orbit!.level = level;
    return this.weight;
  }
}

describe("le terrain à l'écran", () => {
  let board: FakeBoard;
  let wide = false;
  let orbit: Orbit;
  const shelf = () => TestBed.inject(SHELF);
  beforeEach(() => {
    wide = false;
    board = new FakeBoard();
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduced-motion") || wide,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    const boards = {
      open: async (_: unknown, view: Orbit) => {
        orbit = board.orbit = view;
        view.resize(827, 374);
        return board;
      },
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SHELF, useValue: new MemoryShelf() },
        { provide: BOARDS, useValue: boards },
      ],
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const show = async (more: Partial<Blueprint> = {}) => {
    const plan: Blueprint = {
      ...{ version: 1, name: "Le Bar", halls: [], spawns: [], arms: [] },
      ...{ ground: { x: 0, z: 0, w: 60, d: 60 }, ...more },
    };
    await shelf().put({
      ...{ id: "a", name: "Le Bar", plan, photo: "", touched: 1, before: null },
    });
    const fixture = TestBed.createComponent(EditorComponent);
    fixture.componentRef.setInput("id", "a");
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
    const send = (
      type: string,
      [offsetX, offsetY]: readonly [number, number],
      pointerId = 1,
    ) => {
      const canvas = page.querySelector("canvas")!;
      const more = { pointerId, pointerType: "touch", button: 0 };
      canvas.dispatchEvent(
        Object.assign(new Event(type), { ...more, offsetX, offsetY }),
      );
    };
    /** Le doigt passe par ces points du relief ; un seul : un toucher bref */
    const finger = async (...spots: (readonly [number, number])[]) => {
      const relief = reliefOf(board.shown.at(-1)!);
      // (la vue peut changer en route, le doigt reste où il est)
      const pixels = spots.map(([x, z]) =>
        orbit.project(x, relief.heightAt(...spots[0]!), z),
      );
      send("pointerdown", pixels[0]!);
      pixels.slice(1).forEach((at) => send("pointermove", at));
      send("pointerup", pixels.at(-1)!);
      await settle();
    };
    const key = async (name: string, more: KeyboardEventInit = {}) => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: name, bubbles: true, ...more }),
      );
      await settle();
    };
    const last = () => board.shown.at(-1)!;
    return { page, button, press, finger, send, key, last, settle };
  };

  it("trace un plateau du doigt, le règle, puis en change", async () => {
    const { page, press, finger, last, button } = await show();
    await press("Terrain");
    expect(page.querySelectorAll(".tools button")).toHaveLength(9);
    // Sans outil, le doigt déplace la vue
    const { x } = orbit.state;
    await finger([30, 30], [36, 30]);
    expect(orbit.state.x).not.toBe(x);
    await press("Plateau");
    await press("3 m");
    await finger([20.4, 20.4], [24, 24], [29.6, 27.6]);
    expect(last().mounds).toEqual([{ x: 20, z: 20, w: 10, d: 8, high: 3 }]);
    expect(page.querySelector(".choice")!.textContent).toContain("10 × 8 m");
    await press("3,8 m");
    expect(last().mounds![0]!.high).toBe(3.8);
    await press("Copier");
    expect(last().mounds).toHaveLength(2);
    await press("Supprimer");
    expect(last().mounds).toHaveLength(1);
    // La bande revient, l'outil toujours en main
    expect(button("Plateau").getAttribute("aria-pressed")).toBe("true");
    await press("Défaire");
    expect(last().mounds).toHaveLength(2);
  });

  it("reprend un plateau : le doigt le traîne, ses poignées l'étirent", async () => {
    const { page, press, finger, last, settle } = await show({
      mounds: [mound],
    });
    await press("Terrain");
    await finger([25, 25]);
    expect(page.querySelector(".choice")!.textContent).toContain("Plateau");
    const spots = [
      ...page.querySelectorAll<HTMLElement>("app-terrain-handles .spot"),
    ].map(({ style }) => style.translate.split(" ").map(parseFloat));
    expect(spots).toHaveLength(5);
    // (aucune n'en cache une autre, même vue de loin)
    const apart = spots.flatMap(([x, y], k) =>
      spots.slice(k + 1).map(([a, b]) => Math.hypot(x! - a!, y! - b!)),
    );
    expect(Math.min(...apart)).toBeGreaterThan(40);
    await finger([25, 25], [28, 25], [31, 27]);
    expect(last().mounds).toEqual([{ ...mound, x: 26, z: 22 }]);
    const pull = async (
      grip: string,
      ...spots: (readonly [number, number, number])[]
    ) => {
      const spot = page.querySelector(`app-terrain-handles ${grip}`)!;
      const types = ["pointerdown", ...spots.slice(1).map(() => "pointermove")];
      [...types, "pointerup"].forEach((type, k) => {
        const at = spots[Math.min(k, spots.length - 1)]!;
        const [clientX, clientY] = orbit.project(...at);
        const event = Object.assign(new Event(type), {
          ...{ pointerId: 4, clientX, clientY },
        });
        spot.dispatchEvent(event);
      });
      await settle();
    };
    await pull("[data-side=e]", [36, 2, 27], [39, 2, 27]);
    expect(last().mounds).toEqual([{ ...mound, x: 26, z: 22, w: 13 }]);
    await pull(".tall", [32, 2, 27], [32, 3.1, 27]);
    expect(last().mounds![0]).toMatchObject({ high: 3, w: 13 });
  });

  it("laisse deux doigts déplacer la vue, même outil en main", async () => {
    const { press, send, last, settle, button } = await show();
    await press("Terrain");
    await press("Peindre");
    const before = last();
    send("pointerdown", [400, 150]);
    send("pointermove", [430, 150]);
    await settle();
    expect(last().paint).toBeDefined();
    send("pointerdown", [500, 150], 2);
    await settle();
    expect(last()).toBe(before);
    const { x } = orbit.state;
    send("pointermove", [540, 190], 2);
    expect(orbit.state.x).not.toBe(x);
    send("pointerup", [540, 190], 2);
    send("pointerup", [430, 150]);
    await settle();
    expect(last()).toBe(before);
    expect(button("Défaire").getAttribute("aria-disabled")).toBe("true");
  });

  it("peint de la couleur choisie, et cache la bande pendant le trait", async () => {
    const { page, press, send, last, settle } = await show();
    await press("Terrain");
    await press("Peindre");
    await press("Neige");
    await press("Large");
    send("pointerdown", [300, 150]);
    send("pointermove", [340, 150]);
    await settle();
    expect(page.querySelector("app-terrain-band")).toBeNull();
    send("pointerup", [340, 150]);
    await settle();
    expect(page.querySelector("app-terrain-band")).not.toBeNull();
    const cells = unpacked(last().paint, 60 * 60, 6);
    expect(cells.filter((v) => v === 2).length).toBeGreaterThan(20);
    expect(cells.every((v) => v === 0 || v === 2)).toBe(true);
  });

  it("se conduit au clavier : Entrée commence, les flèches tracent, Entrée finit", async () => {
    const { page, press, key, last } = await show();
    await press("Terrain");
    await press("Creuser");
    await key("Enter");
    for (const way of ["ArrowRight", "ArrowDown", "ArrowRight", "ArrowDown"]) {
      await key(way);
    }
    expect(page.querySelector(".bubble")!.textContent).toContain(
      "Fosse de 2 m",
    );
    await key("Enter");
    expect(last().mounds).toHaveLength(1);
    expect(last().mounds![0]!.high).toBe(-2);
    // Échap lâche ce qui est choisi, puis l'outil
    await key("Escape");
    expect(page.querySelector(".tools [aria-pressed=true]")).not.toBeNull();
    await key("Escape");
    expect(page.querySelector(".tools [aria-pressed=true]")).toBeNull();
    // Un trait commencé s'annule
    await press("Aplanir");
    await key("Enter");
    await key("ArrowRight");
    await key("Escape");
    expect(last().mounds).toHaveLength(1);
  });

  it("pose un objet et un départ sur un plateau d'un étage, vu d'en bas", async () => {
    const { press, finger, last } = await show({
      mounds: [{ ...mound, high: 3.8 }],
    });
    await press("Décor");
    await press("Meubles");
    await press("Tonneau");
    const top = [25, 25] as const;
    await finger(top);
    await press("Poser");
    expect(last().things).toMatchObject([{ piece: "tonneau", level: 1 }]);
    expect(last().things![0]!.y ?? 0).toBeCloseTo(0);
    await press("Jeu");
    await press("Départ");
    await finger([23, 23]);
    expect(last().spawns).toMatchObject([{ level: 1 }]);
    expect(last().spawns[0]!.x).toBeCloseTo(23, 0);
  });

  it("pose un bâtiment et une salle sur un plateau d'un étage, vus d'en bas", async () => {
    const { press, finger, last } = await show({
      mounds: [{ x: 4, z: 4, w: 40, d: 40, high: 3.8 }],
    });
    await press("Bâtiments");
    await press("Barbier");
    await finger([14, 24]);
    const marks = board.carry.mock.lastCall![1];
    expect(marks).toMatchObject({ ok: null, outlines: [{ low: 3.8 }] });
    await press("Poser");
    expect(last().houses).toMatchObject([{ level: 1 }]);
    // (toucher à côté le lâche)
    await finger([56, 56]);
    await press("Salles");
    await press("Petite");
    await finger([34, 34]);
    await press("Poser");
    expect(last().halls).toMatchObject([{ level: 1 }]);
  });

  it("dit pourquoi il n'y a rien à sculpter sans terrain", async () => {
    const { page, press } = await show({
      ...{ ground: undefined },
      halls: [{ x: 4, z: 4, w: 8, d: 6, dress: "saloon" }],
    });
    await press("Terrain");
    expect(page.querySelector("app-terrain-band")!.textContent).toContain(
      "pas de terrain",
    );
  });

  it("a ses réglages dans le panneau de l'ordinateur", async () => {
    wide = true;
    const { page, press, finger, last } = await show({ mounds: [mound] });
    await press("Terrain");
    await finger([25, 25]);
    await press("Longueur : un mètre de plus");
    expect(last().mounds).toEqual([{ ...mound, w: 11 }]);
    expect(page.querySelector(".choice")!.textContent).toContain("11 × 10 m");
  });
});
