import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { HeadsetComponent } from "./headset.component";

describe("l'entrée du casque", () => {
  it("sans casque, le dit et ne charge pas la carte", async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(HeadsetComponent);
    fixture.componentRef.setInput("carte", "castle");
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector("h1")!.textContent).toBe("Froidecuisse");
    await vi.waitFor(() =>
      expect(page.querySelector('[role="alert"]')?.textContent).toContain(
        "Aucun casque",
      ),
    );
    expect(page.querySelector(".button-main")).toBeNull();
  });
});
