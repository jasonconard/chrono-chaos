import { Component, ElementRef, inject } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { SideBySide } from "./side-by-side";

@Component({ selector: "app-page", template: "<p>Vie</p>" })
class PageComponent {
  constructor() {
    inject(SideBySide).follow(
      inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    );
  }
}

describe("l'écran coupé en deux", () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: "editeur", component: PageComponent },
          { path: "arcade", component: PageComponent },
        ]),
      ],
    });
  });
  const split = () => [
    document.documentElement.classList.contains("side-by-side"),
    document.querySelectorAll(".mirror p").length,
  ];

  it("se coupe et se remet, sauf dans l'éditeur", async () => {
    const fixture = TestBed.createComponent(PageComponent);
    const view = TestBed.inject(SideBySide);
    await fixture.whenStable();
    expect(split()).toEqual([false, 0]);
    view.want(true);
    await fixture.whenStable();
    expect(split()).toEqual([true, 1]);
    const router = TestBed.inject(Router);
    await router.navigateByUrl("/editeur?id=a");
    await fixture.whenStable();
    expect(split()).toEqual([false, 0]);
    await router.navigateByUrl("/arcade");
    await fixture.whenStable();
    expect(split()).toEqual([true, 1]);
    fixture.destroy();
    expect(split()).toEqual([false, 0]);
  });
});
