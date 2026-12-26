import { TestBed } from "@angular/core/testing";
import { JOINTS } from "./labels";
import { WallMarkComponent } from "./wall-mark.component";

it("chaque sorte de mur a son dessin à elle", () => {
  const drawn = JOINTS.map(({ kind }) => {
    const fixture = TestBed.createComponent(WallMarkComponent);
    fixture.componentRef.setInput("kind", kind);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return [...root.querySelectorAll("path")]
      .map((path) => path.getAttribute("d"))
      .join(" ");
  });
  expect(new Set(drawn).size).toBe(JOINTS.length);
});
