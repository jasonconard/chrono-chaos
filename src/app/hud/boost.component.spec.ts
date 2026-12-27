import { TestBed } from "@angular/core/testing";
import { BoostComponent } from "./boost.component";

it("dit son bonus et le temps qui reste, et prévient à la fin", async () => {
  const fixture = TestBed.createComponent(BoostComponent);
  fixture.componentRef.setInput("boost", { kind: "ghost", left: 9 });
  await fixture.whenStable();
  const plate: HTMLElement = fixture.nativeElement.querySelector("p");
  expect(plate.textContent).toContain("Invisible");
  expect(plate.getAttribute("aria-label")).toBe("Invisible, encore 9 s");
  expect(plate.classList.contains("ending")).toBe(false);
  fixture.componentRef.setInput("boost", { kind: "ghost", left: 3 });
  await fixture.whenStable();
  expect(plate.classList.contains("ending")).toBe(true);
});
