import { TestBed } from "@angular/core/testing";
import type { Report } from "../../craft/check";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { CheckPanelComponent } from "./check-panel.component";
import { CheckState } from "./check-state";
import { EditorState } from "./editor-state";

type Row = Report["faults"][number];

describe("ce qui manque à la carte", () => {
  const open = async (faults: readonly Row[]) => {
    TestBed.configureTestingModule({
      providers: [
        EditorState,
        CheckState,
        { provide: SHELF, useValue: new MemoryShelf() },
      ],
    });
    TestBed.inject(CheckState).report.set({ faults, modes: [] });
    const fixture = TestBed.createComponent(CheckPanelComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const names = [...page.querySelectorAll("button")].map(
      (one) => one.getAttribute("aria-label") ?? one.textContent!.trim(),
    );
    return { page, fixes: names.filter((name) => /réparer/i.test(name)) };
  };
  const ledge: Row = {
    ...{ kind: "ledge", pick: { kind: "house", at: 0 } },
    ...{ blocks: [], at: { x: 1, z: 1, level: 0 } },
  };
  const missing = (kind: "areas" | "bases"): Row => ({
    ...{ kind, have: 0, want: 3 },
    ...{ blocks: ["zones"], at: null },
  });

  it("ne propose pas de réparer une porte au bord du vide", async () => {
    const { page, fixes } = await open([ledge]);
    expect(page.textContent).toContain("Porte au bord du vide");
    expect(fixes).toEqual([]);
  });

  it("répare le reste, un par un ou tout d'un coup", async () => {
    expect((await open([ledge, missing("areas")])).fixes).toHaveLength(1);
    TestBed.resetTestingModule();
    const both = await open([missing("areas"), missing("bases")]);
    expect(both.fixes).toHaveLength(3);
  });
});
