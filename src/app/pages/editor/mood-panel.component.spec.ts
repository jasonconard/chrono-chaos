import { TestBed } from "@angular/core/testing";
import type { Blueprint } from "../../craft/blueprint";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { EdgesState } from "./edges-state";
import { EditorState } from "./editor-state";
import { MoodPanelComponent } from "./mood-panel.component";

describe("les réglages de la carte", () => {
  const open = async (more: Partial<Blueprint> = {}) => {
    const plan: Blueprint = {
      ...{ version: 1, name: "Le Bar", halls: [], spawns: [], arms: [] },
      ...{ ground: { x: 0, z: 0, w: 40, d: 30 }, ...more },
    };
    const shelf = new MemoryShelf();
    await shelf.put({
      ...{ id: "a", name: "Le Bar", plan, photo: "", touched: 1, before: null },
    });
    TestBed.configureTestingModule({
      providers: [
        ...[EditorState, EdgesState, { provide: SHELF, useValue: shelf }],
      ],
    });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    const fixture = TestBed.createComponent(MoodPanelComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const button = (name: string) =>
      [...page.querySelectorAll("button")].find(
        (one) =>
          one.textContent!.trim() === name ||
          one.getAttribute("aria-label") === name,
      )!;
    const press = async (name: string) => {
      button(name).click();
      await fixture.whenStable();
    };
    return { fixture, state, page, button, press };
  };
  const pressed = (one: HTMLElement) => one.getAttribute("aria-pressed");

  it("range ses onglets comme la maquette", async () => {
    const { page } = await open();
    const names = [...page.querySelectorAll("header .slant")].map((one) =>
      one.textContent!.trim(),
    );
    expect(names).toEqual(["Ciel", "Bords", "Son", "Armes"]);
  });

  it("change l'horizon, sans écrire celui d'origine, et le défait", async () => {
    const { state, page, button, press } = await open();
    const row = page.querySelector("[aria-label=Horizon]")!;
    expect(
      [...row.querySelectorAll(".slant")].map((one) => one.textContent!.trim()),
    ).toEqual([
      ...["Désert", "Montagnes", "Gratte-ciel", "Avenue"],
      ...["Vieux quartier", "Canyons", "Forêt"],
    ]);
    expect(pressed(button("Désert"))).toBe("true");
    await press("Forêt");
    expect(state.plan().mood).toEqual({ horizon: "manor" });
    await press("Canyons");
    expect(state.plan().mood).toEqual({ horizon: "planet" });
    state.undo();
    expect(state.plan().mood).toEqual({ horizon: "manor" });
    state.redo();
    await press("Désert");
    expect(state.plan().mood).toBeUndefined();
  });

  it("met la carte au bord d'une avenue, au pied des tours", async () => {
    const { state, button, press } = await open();
    await press("Avenue");
    expect(state.plan().mood).toEqual({ horizon: "avenue" });
    expect(pressed(button("Avenue"))).toBe("true");
    // (celle de Bourbon Alley a changé de nom, pas de valeur)
    await press("Vieux quartier");
    expect(state.plan().mood).toEqual({ horizon: "alley" });
  });

  it("ne compte pas comme un changement le choix déjà fait", async () => {
    const { state, press } = await open();
    await press("Soir");
    await press("Désert");
    expect(state.canUndo()).toBe(false);
  });

  it("règle un bord côté par côté, puis partout", async () => {
    const { state, page, button, press } = await open();
    await press("Bords");
    expect(pressed(button("Côté sud : clôture"))).toBe("true");
    expect(pressed(button("Clôture"))).toBe("true");
    await press("Côté nord : clôture");
    await press("Vide");
    expect(state.plan().edges).toEqual({ n: "void" });
    expect(pressed(button("Côté nord : vide"))).toBe("true");
    expect(pressed(button("Côté sud : clôture"))).toBe("false");
    await press("Rochers");
    await press("Partout");
    expect(state.plan().edges).toEqual({
      ...{ n: "rocks", s: "rocks", w: "rocks", e: "rocks" },
    });
    state.undo();
    expect(state.plan().edges).toEqual({ n: "rocks" });
    state.redo();
    // (la clôture, celle d'une carte neuve, ne s'écrit pas)
    await press("Clôture");
    await press("Partout");
    expect(state.plan().edges).toBeUndefined();
    expect(page.querySelector("svg")).not.toBeNull();
  });

  it("montre sur la maquette le côté qu'on règle, tant que l'onglet est ouvert", async () => {
    const { fixture, press } = await open();
    const edges = TestBed.inject(EdgesState);
    expect(edges.shown()).toBeNull();
    await press("Bords");
    await press("Côté ouest : clôture");
    expect(edges.shown()).toBe("w");
    await press("Ciel");
    expect(edges.shown()).toBeNull();
    await press("Bords");
    fixture.destroy();
    expect(edges.shown()).toBeNull();
  });

  it("grise les bords d'une carte sans terrain, et dit pourquoi", async () => {
    const { page, button, press } = await open({ ground: undefined });
    expect(button("Bords").classList).toContain("off");
    await press("Bords");
    expect(page.textContent).toContain("pas de terrain");
    expect(button("Rochers")).toBeUndefined();
  });
});
