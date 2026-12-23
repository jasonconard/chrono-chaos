import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { voiceOf } from "../../audio/voices";
import { CAST, CASTS } from "../../sim/cast";
import { TroupeComponent } from "./troupe.component";

describe("la page de test des personnages", () => {
  const show = async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    // (jsdom n'a ni WebGPU ni son : la page doit rester utilisable)
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(TroupeComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const buttons = () => [...page.querySelectorAll("button")];
    const press = async (text: string) => {
      buttons()
        .find((b) => b.textContent?.includes(text))!
        .click();
      await fixture.whenStable();
    };
    return { page, buttons, press };
  };
  afterEach(() => vi.restoreAllMocks());

  it("montre tous les personnages", async () => {
    const { page } = await show();
    expect(page.querySelectorAll(".grid button").length).toBe(CASTS.length);
  });

  it("propose chaque cri du personnage choisi, et dit d'où vient sa voix", async () => {
    const { page, buttons, press } = await show();
    await press(CAST.hana.name);
    expect(page.querySelector("h1")?.textContent).toContain(CAST.hana.name);
    expect(page.textContent).toContain("Femme jeune");
    const { hit, fall } = voiceOf("hana");
    const named = (text: string) =>
      buttons().filter((b) => b.textContent?.trim().startsWith(text)).length;
    expect(named("Cri ")).toBe(hit.length);
    expect(named("Chute ")).toBe(fall.length);
    await press(CAST.noel.name);
    expect(page.textContent).toContain("Voix propre");
  });

  it("change la hauteur sans l'enregistrer", async () => {
    const { page, press } = await show();
    await press(CAST.hana.name);
    const { pitch } = voiceOf("hana");
    const shown = (value: number) => value.toFixed(2).replace(".", ",");
    expect(page.textContent).toContain(shown(pitch));
    await press("Plus aigu");
    expect(page.textContent).toContain(shown(pitch + 0.02));
    await press(CAST.noel.name);
    await press(CAST.hana.name);
    expect(page.textContent).toContain(shown(pitch));
  });
});
