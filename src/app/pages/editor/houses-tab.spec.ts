import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { type Blueprint, type House, STOREY } from "../../craft/blueprint";
import { FULL, type Shown } from "../../craft/model";
import { PAD } from "../../input/gamepad";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import type { Orbit } from "../../render/orbit";
import { BOARDS, type Board } from "./board";
import { EditorComponent } from "./editor.component";

const saloon: House = { id: "saloon", x: 14, z: 14 };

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

describe("les bâtiments à l'écran", () => {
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
    /** Le doigt passe par ces points du sol ; un seul : un toucher bref */
    const finger = async (...spots: (readonly [number, number])[]) => {
      const canvas = page.querySelector("canvas")!;
      const level = orbit.level * STOREY;
      // (la vue peut changer d'étage en route, le doigt reste où il est)
      const pixels = spots.map(([x, z]) => orbit.project(x, level, z));
      const send = (type: string, [offsetX, offsetY]: [number, number]) => {
        const more = { pointerId: 1, pointerType: "touch", button: 0 };
        canvas.dispatchEvent(
          Object.assign(new Event(type), { ...more, offsetX, offsetY }),
        );
      };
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
    return { page, button, press, finger, key, last, settle };
  };

  it("se posent depuis leur onglet, entre Salles et Décor", async () => {
    const { page, button, press, finger, last } = await show();
    const tabs = [...page.querySelectorAll(".tab")];
    expect(tabs.map((one) => one.textContent!.trim())).toEqual([
      ...["Salles", "Bâtiments", "Décor", "Jeu", "Défi"],
      ...["Mécanismes", "Terrain"],
    ]);
    await press("Bâtiments");
    expect(page.querySelectorAll("app-houses-band button")).toHaveLength(8);
    await press("Forge");
    expect(page.querySelector(".bubble")!.textContent).toContain("au sud");
    expect(board.carry.mock.lastCall![1]).toMatchObject({ ok: null });
    await finger([40, 20]);
    await press("Tourner");
    expect(page.querySelector(".bubble")!.textContent).toContain("à l’ouest");
    await press("Poser");
    expect(last().houses).toMatchObject([{ id: "forge" }]);
    // Il est choisi : son nom, d'où il vient, et ce qu'on peut en faire
    expect(page.querySelector(".choice")!.textContent).toContain("Forge");
    expect(page.textContent).toContain("De Trou-les-Mouches");
    expect(button("Murs")).toBeUndefined();
    await press("Défaire");
    expect(last().houses ?? []).toHaveLength(0);
    await press("Refaire");
    expect(last().houses).toHaveLength(1);
  });

  it("disent en rouge pourquoi ils ne se posent pas", async () => {
    const { page, button, press, finger, last } = await show({
      houses: [saloon],
    });
    await press("Bâtiments");
    await press("Banque");
    await finger([20, 20]);
    expect(board.carry.mock.lastCall![1]).toMatchObject({ ok: false });
    expect(page.querySelector(".bubble.no")!.textContent).toContain("prise");
    expect(button("Poser").getAttribute("aria-disabled")).toBe("true");
    await press("Annuler");
    expect(last().houses).toEqual([saloon]);
  });

  it("se choisissent et se traînent du doigt, même depuis l'étage", async () => {
    const { page, press, finger, last } = await show({ houses: [saloon] });
    await finger([20, 20]);
    expect(page.textContent).toContain("Saloon");
    await finger([20, 20], [22, 22], [30, 30]);
    expect(last().houses).toEqual([{ ...saloon, x: 24, z: 24 }]);
    expect(page.textContent).toContain("Saloon");
    await finger([2, 2]);
    expect(page.textContent).not.toContain("Saloon");
    await press("Étage du dessus");
    await finger([30, 30]);
    expect(page.textContent).toContain("Saloon");
    await finger([30, 30], [28, 28], [20, 20]);
    expect(last().houses).toEqual([saloon]);
    expect(page.querySelector(".levels output")!.textContent).toBe("1");
  });

  it("laissent toucher leurs meubles dans l'onglet « Décor » seulement", async () => {
    const { page, press, finger } = await show({
      houses: [saloon],
      things: [{ piece: "tonneau", x: 20, z: 20 }],
    });
    await press("Bâtiments");
    await finger([20, 20]);
    expect(page.textContent).toContain("De Trou-les-Mouches");
    await finger([2, 2]);
    await press("Décor");
    await finger([20, 20]);
    expect(page.querySelector("app-thing-bar")!.textContent).toContain(
      "Tonneau",
    );
  });

  it("suivent le clavier comme une salle", async () => {
    const { page, key, last, finger } = await show({ houses: [saloon] });
    await finger([20, 20]);
    await key("r");
    expect(last().houses![0]!.turn).toBe(1);
    await key("d", { ctrlKey: true });
    await key("ArrowRight");
    await key("ArrowRight");
    expect(page.textContent).toContain("Hors du terrain");
    await key("ArrowLeft");
    await key("Enter");
    expect(last().houses).toHaveLength(2);
    await key("Delete");
    expect(last().houses).toHaveLength(1);
    await key("z", { ctrlKey: true });
    expect(last().houses).toHaveLength(2);
    // Une copie qu'on lâche ne laisse rien
    await key("d", { ctrlKey: true });
    await key("Delete");
    expect(page.textContent).toContain("Poser");
    await key("Escape");
    expect(last().houses).toHaveLength(2);
    expect(page.textContent).not.toContain("Poser");
  });

  it("ne se posent plus quand la carte est pleine", async () => {
    board.weight = FULL;
    const { page, button, press, finger } = await show({ houses: [saloon] });
    await press("Bâtiments");
    expect(button("Grange").disabled).toBe(true);
    expect(page.textContent).toContain("Carte pleine");
    await finger([20, 20]);
    expect(button("Copier").disabled).toBe(true);
    expect(button("Déplacer").disabled).toBe(false);
  });

  it("restent grisés sur une carte sans terrain, avec la raison", async () => {
    const { page, button, press } = await show({
      ground: undefined,
      halls: [{ x: 4, z: 4, w: 8, d: 8, dress: "saloon" }],
    });
    expect(button("Bâtiments").classList).toContain("off");
    await press("Bâtiments");
    expect(page.querySelector(".band")!.textContent).toContain(
      "pas de terrain",
    );
    expect(button("Grange")).toBeUndefined();
  });

  it("se montrent aussi à l'ordinateur, à côté de la salle choisie", async () => {
    wide = true;
    const { page, press, button } = await show({
      halls: [{ x: 4, z: 4, w: 8, d: 8, dress: "saloon" }],
    });
    await press("Bâtiments");
    expect(page.querySelector(".choice")!.textContent).toContain("bâtiment");
    await press("Banque");
    expect(button("Poser")).toBeDefined();
    // (un autre le remplace dans la main, une salle aussi)
    await press("Église");
    expect(page.querySelector(".hold")!.textContent).toContain("Église");
    await press("Salles");
    await press("Petite");
    expect(page.querySelector(".hold")!.textContent).toContain("Petite");
    await press("Poser");
    expect(board.shown.at(-1)!.houses ?? []).toHaveLength(0);
  });

  describe("se démontent", () => {
    it("on voit d'abord ce qu'ils deviendraient, puis on décide", async () => {
      const { page, button, press, finger, last } = await show({
        houses: [saloon],
      });
      await finger([20, 20]);
      const names = [...page.querySelectorAll("app-room-actions button")];
      expect(names.map((one) => one.textContent!.trim())).toEqual([
        ...["Déplacer", "Tourner", "Démonter", "Copier", "Supprimer"],
      ]);
      await press("Démonter");
      const panel = page.querySelector(".apart")!;
      expect(panel.textContent).toContain(
        "Démonté, il devient des salles à modifier",
      );
      expect(panel.textContent).toContain("Le fronton devient un muret");
      expect(panel.textContent).not.toContain("faute de place");
      expect(last().halls.length).toBeGreaterThan(1);
      expect(page.querySelector("app-room-actions")).toBeNull();
      await press("Annuler");
      expect(last().houses).toEqual([saloon]);
      expect(page.querySelector(".apart")).toBeNull();
      expect(button("Copier")).toBeDefined();
      await press("Démonter");
      await press("Démonter");
      expect(last().houses ?? []).toHaveLength(0);
      expect(button("Murs")).toBeDefined();
      await press("Défaire");
      expect(last()).toMatchObject({ houses: [saloon], halls: [] });
      expect(button("Démonter")).toBeDefined();
    });

    it("comptent les objets qui s'en vont", async () => {
      const crow = { piece: "oiseau-noir", x: 20.1, z: 22.1, y: 5 };
      const { page, press, finger } = await show({
        houses: [{ id: "church", x: 14, z: 14 }],
        things: [crow],
      });
      await finger([17, 18]);
      await press("Démonter");
      expect(page.querySelector(".apart")!.textContent).toContain(
        "1 objet s’en va, faute de place",
      );
    });

    it("se valident et se laissent à la manette", async () => {
      const down = new Set<number>();
      const pad = () => ({
        ...{ connected: true, mapping: "standard", axes: [0, 0, 0, 0] },
        buttons: Array.from({ length: 17 }, (_, i) => ({
          pressed: down.has(i),
          value: 0,
        })),
      });
      vi.stubGlobal("navigator", { getGamepads: () => [pad()] });
      const { page, finger, last, settle } = await show({ houses: [saloon] });
      const hit = async (button: number) => {
        for (const pressed of [true, false]) {
          down[pressed ? "add" : "delete"](button);
          await new Promise((done) => setTimeout(done, 60));
        }
        await settle();
      };
      await new Promise((done) => setTimeout(done, 60));
      await finger([20, 20]);
      /** Y entre dans la barre ; sur « Démonter », A l'enfonce */
      const dismantle = async () => {
        await hit(PAD.y);
        [...page.querySelectorAll<HTMLElement>("app-room-actions button")]
          .find((one) => one.textContent!.trim() === "Démonter")!
          .focus();
        await hit(PAD.a);
      };
      await dismantle();
      expect(page.querySelector(".apart")).not.toBeNull();
      await hit(PAD.b);
      expect(page.querySelector(".apart")).toBeNull();
      expect(last().houses).toEqual([saloon]);
      expect(page.textContent).toContain("De Trou-les-Mouches");
      await dismantle();
      await hit(PAD.a);
      expect(page.querySelector(".apart")).toBeNull();
      expect(last().halls.length).toBeGreaterThan(1);
    });

    it("se laissent d'un Échap ou de « Défaire »", async () => {
      const { page, press, finger, key, last } = await show({
        houses: [saloon],
      });
      await finger([20, 20]);
      for (const leave of [() => key("Escape"), () => press("Défaire")]) {
        await press("Démonter");
        expect(page.querySelector(".apart")).not.toBeNull();
        await leave();
        expect(page.querySelector(".apart")).toBeNull();
        expect(last().houses).toEqual([saloon]);
        // (il reste choisi)
        expect(page.textContent).toContain("De Trou-les-Mouches");
      }
      // Entrée valide, comme pour poser ; un seul pas en arrière ramène tout
      await press("Démonter");
      await key("Enter");
      expect(last().houses ?? []).toHaveLength(0);
      await key("z", { ctrlKey: true });
      expect(last().houses).toEqual([saloon]);
    });

    it("ne se traînent plus du doigt une fois démontés à l'essai", async () => {
      const { page, press, finger, key, last } = await show({
        houses: [saloon],
      });
      await finger([20, 20]);
      await press("Démonter");
      const seen = last();
      await finger([20, 20], [22, 22], [30, 30]);
      await finger([2, 2]);
      await key("r");
      expect(last()).toBe(seen);
      expect(page.querySelector(".apart")).not.toBeNull();
      expect(page.querySelector(".hold")).toBeNull();
    });

    it("disent que la carte serait trop pleine, et ne font rien", async () => {
      const { page, button, press, finger, last } = await show({
        houses: [saloon],
      });
      await finger([20, 20]);
      board.weight = 1.12 * FULL;
      await press("Démonter");
      const panel = page.querySelector(".apart")!;
      expect(panel.textContent).toContain("112 %");
      expect(button("Démonter").getAttribute("aria-disabled")).toBe("true");
      await press("Démonter");
      expect(page.querySelector(".notice")!.textContent).toContain("112 %");
      expect(page.querySelector(".apart")).not.toBeNull();
      await press("Annuler");
      expect(last().houses).toEqual([saloon]);
    });

    it("de même à l'ordinateur, dans le panneau de droite", async () => {
      wide = true;
      const { page, press, finger, last } = await show({ houses: [saloon] });
      await finger([20, 20]);
      await press("Démonter");
      expect(page.querySelectorAll(".choice")).toHaveLength(1);
      expect(page.querySelector(".choice .apart")).not.toBeNull();
      await press("Démonter");
      expect(last().halls.length).toBeGreaterThan(1);
    });
  });
});
