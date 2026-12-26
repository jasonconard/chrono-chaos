import { TestBed } from "@angular/core/testing";
import { CameraViewComponent } from "./camera-view.component";

describe("l'image d'une caméra", () => {
  it("dit laquelle, et combien il y en a", async () => {
    const fixture = TestBed.createComponent(CameraViewComponent);
    fixture.componentRef.setInput("look", { at: 2, of: 3 });
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const label = page.querySelector("p")!;
    expect(label.textContent!.trim()).toBe("CAM 2/3");
    expect(label.getAttribute("aria-label")).toBe("Caméra 2 sur 3");
  });

  it("grésille à chaque changement de caméra", async () => {
    const fixture = TestBed.createComponent(CameraViewComponent);
    const snow = async (at: number) => {
      fixture.componentRef.setInput("look", { at, of: 2 });
      await fixture.whenStable();
      return (fixture.nativeElement as HTMLElement).querySelector(".snow");
    };
    const first = await snow(1);
    expect(first).not.toBeNull();
    // (un élément neuf : son animation repart de zéro)
    expect(await snow(2)).not.toBe(first);
  });
});
