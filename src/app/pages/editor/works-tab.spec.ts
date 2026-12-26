import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { Blueprint } from "../../craft/blueprint";
import type { Shown } from "../../craft/model";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import type { Orbit } from "../../render/orbit";
import { BOARDS, type Board } from "./board";
import { EditorComponent } from "./editor.component";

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
  async show(plan: Blueprint, { level }: Shown) {
    this.shown.push(plan);
    this.orbit!.level = level;
    return this.weight;
  }
}

type Pixel = readonly [x: number, y: number];

describe("l'onglet « Mécanismes »", () => {
  let board: FakeBoard;
  let orbit: Orbit;
  let wide = false;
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
      ...{ version: 1, name: "Le Bar", spawns: [], arms: [] },
      halls: [
        {
          ...{ x: 10, z: 8, w: 12, d: 10, dress: "saloon", top: "terrace" },
          walls: { s: "door" },
        },
      ],
      ground: { x: 0, z: 0, w: 32, d: 32 },
      ...more,
    };
    await TestBed.inject(SHELF).put({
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
          one.getAttribute("aria-label") === name ||
          one.textContent!.trim() === name,
      )!;
    const press = async (name: string) => {
      button(name).click();
      await settle();
    };
    /** Un toucher bref de la maquette, à cet endroit d'un sol */
    const touch = async (x: number, z: number, y = 0) => {
      const canvas = page.querySelector("canvas")!;
      const [offsetX, offsetY] = orbit.project(x, y, z);
      const finger = { pointerId: 1, pointerType: "touch", button: 0 };
      for (const type of ["pointerdown", "pointerup"]) {
        canvas.dispatchEvent(
          Object.assign(new Event(type), { ...finger, offsetX, offsetY }),
        );
      }
      await settle();
    };
    const mark = (key: string) =>
      page.querySelector<HTMLElement>(`app-gadget-marks [data-key="${key}"]`)!;
    const middleOf = (key: string): Pixel => {
      const [x, y] = mark(key).style.translate.split(" ").map(parseFloat);
      return [x!, y!];
    };
    /** Un doigt posé sur ce médaillon, traîné jusque-là */
    const pull = async (key: string, ...way: readonly Pixel[]) => {
      const one = mark(key);
      const send = async (type: string, [clientX, clientY]: Pixel) => {
        one.dispatchEvent(
          Object.assign(new Event(type), { pointerId: 2, clientX, clientY }),
        );
        await settle();
      };
      const from = middleOf(key);
      await send("pointerdown", from);
      for (const at of way) {
        await send("pointermove", at);
      }
      await send("pointerup", way.at(-1) ?? from);
    };
    const key = async (name: string) => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: name, bubbles: true }),
      );
      await settle();
    };
    const last = () => board.shown.at(-1)!;
    return { page, button, press, touch, mark, middleOf, pull, key, last };
  };

  it("est entre « Défi » et « Terrain », et chaque pièce est expliquée", async () => {
    const { page, press } = await show();
    const tabs = [...page.querySelectorAll(".tab")].map((one) =>
      one.textContent!.trim(),
    );
    expect(tabs.slice(-3)).toEqual(["Défi", "Mécanismes", "Terrain"]);
    await press("Mécanismes");
    const band = [
      ...page.querySelectorAll<HTMLElement>("app-gadgets-band button"),
    ];
    const names = band.map((one) => one.getAttribute("aria-label"));
    expect(names.slice(0, 6)).toEqual([
      ...["Bouton", "Cible", "Dalle", "Porte", "Herse", "Passage secret"],
    ]);
    expect(names.slice(6, 9)).toEqual([
      ...["Plateforme", "Téléporteur", "Tremplin"],
    ]);
    for (const one of band) {
      expect(one.title.length).toBeGreaterThan(10);
      expect(one.getAttribute("aria-description")).toBe(one.title);
    }
  });

  it("pose une porte et une dalle, puis les relie d'un trait de doigt", async () => {
    const { page, press, touch, middleOf, pull, last, mark } = await show();
    await press("Mécanismes");
    await press("Porte");
    await touch(16, 18);
    expect(last().gadgets).toEqual([
      expect.objectContaining({ id: 1, kind: "door", x: 16, z: 18 }),
    ]);
    await press("Terminé");
    await press("Dalle");
    await touch(6, 24);
    expect(page.querySelector("app-gadget-marks p")!.textContent).toContain(
      "Tirez un fil vers…",
    );
    expect(mark("1start").getAttribute("aria-label")).toBe("Porte, à relier");
    await pull("2start", [100, 100], middleOf("1start"));
    expect(last().wires).toEqual([{ from: 2, to: 1 }]);
    expect(page.querySelectorAll("path.thread")).toHaveLength(1);
    expect(page.querySelector("app-gadget-bar")!.textContent).toContain(
      "Ouvre 1 porte",
    );
    // Lâché dans le vide, rien ne change ; un simple toucher le retire
    await pull("2start", [40, 40]);
    expect(last().wires).toHaveLength(1);
    await pull("1start");
    expect(last().wires ?? []).toEqual([]);
    await press("Défaire");
    expect(last().wires).toHaveLength(1);
  });

  it("relie au clavier : d'une cible à l'autre, puis Entrée", async () => {
    const { page, press, touch, key, last } = await show();
    await press("Mécanismes");
    await press("Porte");
    await touch(16, 18);
    await press("Terminé");
    await press("Tremplin");
    await touch(4, 26);
    await press("Terminé");
    await press("Dalle");
    await touch(26, 26);
    await press("Relier");
    const shown = () =>
      page.querySelector("app-gadget-bar .what")!.textContent!.trim();
    const first = shown();
    await key("ArrowRight");
    expect(shown()).not.toBe(first);
    await key("ArrowLeft");
    expect(shown()).toBe(first);
    await key("Enter");
    expect(last().wires).toHaveLength(1);
    expect(shown()).toContain("Relié d’un fil");
    await key("Escape");
    expect(page.querySelector("app-gadget-bar")!.textContent).toContain(
      "Supprimer",
    );
    await key("Delete");
    expect(last().gadgets).toHaveLength(2);
    expect(last().wires ?? []).toEqual([]);
  });

  it("déplace avec « Déplacer », et l'arrivée jusqu'à la terrasse", async () => {
    const { page, press, touch, last, pull, button } = await show();
    await press("Mécanismes");
    await press("Tremplin");
    await touch(26, 14);
    const { end } = last().gadgets![0]!;
    await press("Déplacer");
    await touch(26, 16);
    await press("Poser");
    expect(last().gadgets![0]).toMatchObject({ x: 26, z: 16, end });
    await pull("1end");
    expect(page.querySelector(".what b")!.textContent).toContain("Arrivée");
    await press("Déplacer");
    await press("Étage du dessus");
    await touch(18, 13, 3.8);
    await press("Poser");
    expect(last().gadgets![0]!.end).toEqual({ x: 18, z: 13, level: 1 });
    expect(button("Étage du dessous")).toBeTruthy();
  });

  it("dit pourquoi un bouton ne tient pas là ; Échap le lâche", async () => {
    const { page, press, touch, key, button, last } = await show();
    await press("Mécanismes");
    await press("Bouton");
    await touch(27, 27);
    expect(page.querySelector(".notice")!.textContent).toContain(
      "Il faut un mur",
    );
    expect(button("Bouton").getAttribute("aria-pressed")).toBe("true");
    await key("Escape");
    expect(button("Bouton").getAttribute("aria-pressed")).toBe("false");
    expect(last().gadgets).toBeUndefined();
  });

  it("dit quoi faire à l'ordinateur", async () => {
    wide = true;
    const { page, press } = await show();
    await press("Mécanismes");
    expect(page.textContent).toContain("tirez un fil");
  });

  it("se conduit aussi à la manette : le menu, Relier, puis RB et A", async () => {
    const { page, press, touch, last } = await show();
    await press("Mécanismes");
    await press("Porte");
    await touch(16, 18);
    await press("Terminé");
    await press("Tremplin");
    await touch(4, 26);
    await press("Terminé");
    await press("Dalle");
    await touch(26, 26);
    const pressed = new Set<number>();
    const pad = () => ({
      ...{ connected: true, mapping: "standard", axes: [0, 0, 0, 0] },
      buttons: Array.from({ length: 17 }, (_, k) => ({
        ...{ pressed: pressed.has(k), touched: false },
        value: pressed.has(k) ? 1 : 0,
      })),
    });
    vi.stubGlobal("navigator", { getGamepads: () => [pad()] });
    const frames = () => new Promise((done) => setTimeout(done, 60));
    const push = async (button: number) => {
      pressed.add(button);
      await frames();
      pressed.clear();
      await frames();
    };
    const [a, b, y, rb] = [0, 1, 3, 5];
    const shown = () =>
      page.querySelector("app-gadget-bar .what")!.textContent!.trim();
    // (un bouton déjà tenu à la première lecture ne compte pas)
    await frames();
    await push(y!);
    expect(document.activeElement!.textContent!.trim()).toBe("Relier");
    await push(a!);
    const first = shown();
    expect(first).toContain("Pas encore relié");
    expect(document.activeElement!.textContent!.trim()).toBe("Relier");
    await push(rb!);
    expect(shown()).not.toBe(first);
    await push(a!);
    expect(last().wires).toHaveLength(1);
    expect(shown()).toContain("Relié d’un fil");
    // (B ferme le menu, puis « Relier »)
    await push(b!);
    await push(b!);
    expect(page.querySelector("app-gadget-bar")!.textContent).toContain(
      "Déplacer",
    );
  });

  it("un médaillon s'enfonce comme un bouton", async () => {
    const { press, touch, mark, last } = await show();
    await press("Mécanismes");
    await press("Porte");
    await touch(16, 18);
    await press("Terminé");
    await press("Dalle");
    await touch(26, 26);
    mark("1start").click();
    await new Promise((done) => setTimeout(done));
    expect(last().wires).toEqual([{ from: 2, to: 1 }]);
  });
});
