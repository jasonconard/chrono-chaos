import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { Step } from "./downloads";
import { Phase, LoaderService } from "./loader.service";
import { LoadingComponent } from "./loading.component";
import { RELEASE_NOTES } from "./release-notes";

describe("l'écran de chargement", () => {
  const step = (name: string, urls: string[]): Step => ({
    ...{ name, urls, about: `${name}, dit autrement`, weight: 1 },
  });
  const skip = vi.fn();
  const setup = async (phase: Phase, done = [2, 0]) => {
    const loader = {
      phase: signal(phase),
      steps: signal([step("Les armes", ["a", "b"]), step("La tour", ["c"])]),
      done: signal(done),
      percent: signal(50),
      notes: signal(RELEASE_NOTES),
      skip,
    };
    TestBed.configureTestingModule({
      providers: [{ provide: LoaderService, useValue: loader }],
    });
    const fixture = TestBed.createComponent(LoadingComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  it("ne montre rien quand tout est là", async () => {
    expect((await setup("none")).querySelector("section")).toBeNull();
  });

  it("dit l'étape, ce qui est arrivé, la version et ses nouveautés", async () => {
    const page = await setup("first");
    const text = page.textContent!;
    expect(text).toContain("Premier chargement");
    expect(text).toContain("50 %");
    expect(text).toContain("2 fichiers sur 3");
    expect(text).toContain("La tour, dit autrement");
    expect(text).toContain(`Version ${RELEASE_NOTES[0]!.version}`);
    expect(text).toContain(RELEASE_NOTES[0]!.notes[0]!);
    expect(page.querySelectorAll("ol .done").length).toBe(1);
    expect(page.querySelectorAll("path.on").length).toBe(6);
  });

  it("dit qu'il range, une fois tout arrivé", async () => {
    const text = (await setup("update", [2, 1])).textContent;
    expect(text).toContain("Presque prêt");
  });

  it("accorde le compte des fichiers", async () => {
    const text = (await setup("update", [1, 0])).textContent;
    expect(text).toContain("1 fichier sur 3");
  });

  it("laisse jouer sans attendre", async () => {
    const page = await setup("update");
    page.querySelector("button")!.click();
    expect(skip).toHaveBeenCalledOnce();
  });
});
