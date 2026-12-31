import { TestBed } from "@angular/core/testing";
import { UiFeel } from "../../shared/ui-feel";
import { CastListComponent } from "./cast-list.component";

describe("la frise des personnages", () => {
  const show = async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const buzz = vi.spyOn(TestBed.inject(UiFeel), "buzz");
    const fixture = TestBed.createComponent(CastListComponent);
    fixture.componentRef.setInput("creations", []);
    fixture.componentRef.setInput("picked", ["cowboy"]);
    const page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    // (jsdom ne met rien en page : cent pixels par époque)
    const list = page.querySelector<HTMLElement>(".cast")!;
    [...list.children].forEach((group, i) =>
      Object.defineProperty(group, "offsetTop", { value: i * 100 }),
    );
    Object.defineProperty(list, "scrollHeight", { value: 2000 });
    const glide = vi.fn();
    list.scrollTo = glide as typeof list.scrollTo;
    const scroll = async (top: number) => {
      list.scrollTop = top;
      list.dispatchEvent(new Event("scroll"));
      await fixture.whenStable();
    };
    const lit = () =>
      page.querySelector(".eras [aria-current]")!.textContent!.trim();
    await fixture.whenStable();
    return { page, list, buzz, glide, scroll, lit };
  };
  afterEach(() => vi.unstubAllGlobals());

  it("vibre une fois à chaque époque passée en faisant défiler", async () => {
    const { buzz, scroll, lit } = await show();
    expect(buzz).not.toHaveBeenCalled();
    await scroll(410);
    buzz.mockClear();
    await scroll(420);
    expect(buzz).not.toHaveBeenCalled();
    await scroll(510);
    expect(lit()).toBe("1930-50");
    expect(buzz.mock.calls).toEqual([["era"]]);
  });

  it("glisse vers l'époque touchée, sans vibrer à chaque époque traversée", async () => {
    const { page, list, buzz, glide, scroll, lit } = await show();
    await scroll(410);
    buzz.mockClear();
    [...page.querySelectorAll<HTMLElement>(".eras button")].at(-1)!.click();
    expect(glide).toHaveBeenCalledWith({ top: 1200, behavior: "smooth" });
    await scroll(600);
    expect(lit()).toBe("Loufoques");
    await scroll(1200);
    // (seulement celle du bouton)
    expect(buzz.mock.calls).toEqual([["press"]]);
    // (arrivée : le doigt reprend la main)
    await scroll(1100);
    expect(lit()).toBe("Futur");
    // Un doigt posé pendant le glissement l'interrompt
    page.querySelector<HTMLElement>(".eras button")!.click();
    list.dispatchEvent(new Event("pointerdown"));
    await scroll(500);
    expect(lit()).toBe("1930-50");
  });
});
