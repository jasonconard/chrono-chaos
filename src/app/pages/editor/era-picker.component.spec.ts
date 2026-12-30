import { TestBed } from "@angular/core/testing";
import type { Blueprint } from "../../craft/blueprint";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { DecorBandComponent } from "./decor-band.component";
import { DecorState } from "./decor-state";
import { DressPanelComponent } from "./dress-panel.component";
import { EditorState } from "./editor-state";
import { EraState, UNIVERSES } from "./era-state";
import { RoomsBandComponent } from "./rooms-band.component";

const plan = (...dresses: string[]): Blueprint => ({
  ...{ version: 1, name: "Deux", spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 40 },
  halls: dresses.map((dress, k) => ({
    ...{ x: 2 + 8 * k, z: 2, w: 6, d: 6, dress },
  })),
});

describe("le choix de l'univers", () => {
  let state: EditorState;
  const open = async (...dresses: string[]) => {
    const one = plan(...dresses);
    await TestBed.inject(SHELF).put({
      ...{ id: "a", name: "", plan: one, photo: "", touched: 1, before: null },
    });
    await state.open("a");
  };
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...[EditorState, EraState, DecorState],
        { provide: SHELF, useValue: new MemoryShelf() },
      ],
    });
    state = TestBed.inject(EditorState);
  });
  const show = async (what: Parameters<typeof TestBed.createComponent>[0]) => {
    const fixture = TestBed.createComponent(what);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const all = () => [...root.querySelectorAll<HTMLElement>("button.cut")];
    const names = () => all().map((one) => one.textContent!.trim());
    const press = async (name: string) => {
      all()
        .find((one) => one.textContent!.includes(name))!
        .click();
      await fixture.whenStable();
    };
    return { names, press, fixture };
  };

  it("propose les univers prêts, chacun avec trois matières", () => {
    expect(UNIVERSES.map(({ name }) => name)).toEqual([
      ...[
        "Western",
        "Bureaux",
        "Château",
        "Ruelles",
        "Planète",
        "Tokyo",
        "Villa",
      ],
    ]);
    for (const { paints } of UNIVERSES) {
      expect(paints).toHaveLength(3);
    }
  });

  it("part de celui de la dernière salle, et n'en change pas tout seul", async () => {
    await open("saloon", "tower/office");
    const shop = TestBed.inject(EraState);
    expect(shop.era()).toBe("tower");
    state.choose({ kind: "hall", at: 1 });
    state.remove();
    expect(shop.era()).toBe("tower");
    await open("saloon");
    expect(shop.era()).toBe("town");
  });

  it("ouvre la liste à la place des salles, puis y revient", async () => {
    await open("saloon");
    const { names, press } = await show(RoomsBandComponent);
    expect(names()[0]).toContain("Western");
    expect(names()[1]).toBe("Petite");
    await press("Univers");
    expect(names().slice(1)).toEqual([
      ...[
        "Western",
        "Bureaux",
        "Château",
        "Ruelles",
        "Planète",
        "Tokyo",
        "Villa",
      ],
    ]);
    await press("Bureaux");
    expect(names()[0]).toContain("Bureaux");
    expect(names()).not.toContain("Petite");
    expect(names().length).toBeGreaterThan(6);
  });

  it("vaut aussi pour les objets", async () => {
    await open("saloon");
    TestBed.inject(DecorState).shelf.set("furniture");
    TestBed.inject(EraState).era.set("tower");
    const { names } = await show(DecorBandComponent);
    expect(names()).toContain("Photocopieuse");
    expect(names()).not.toContain("Piano");
  });

  it("propose les figurants dans tous les univers", async () => {
    await open("saloon");
    const decor = TestBed.inject(DecorState);
    decor.shelf.set("extras");
    TestBed.inject(EraState).era.set("tower");
    const { names, fixture } = await show(DecorBandComponent);
    const root = fixture.nativeElement as HTMLElement;
    const on = root.querySelector(".slant[aria-pressed='true']");
    expect(on!.textContent!.trim()).toBe("Figurants");
    expect(names()).toContain("Poule blanche");
    expect(names()).toContain("Lucienne");
    // (l'univers, puis six bêtes et quarante et une personnes)
    expect(names()).toHaveLength(1 + 6 + 41);
  });

  it("montre les habillages de la salle choisie, puis ceux d'un autre univers", async () => {
    await open("saloon", "tower/office");
    state.choose({ kind: "hall", at: 1 });
    const { names, press, fixture } = await show(DressPanelComponent);
    expect(names()).toContain("Open space");
    expect(names()).not.toContain("Saloon");
    await press("Univers");
    await press("Western");
    await press("Saloon");
    expect(state.hall()!.dress).toBe("saloon");
    state.choose({ kind: "hall", at: 0 });
    await fixture.whenStable();
    expect(names()).toContain("Saloon");
  });
});
