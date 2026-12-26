import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import type { Blueprint } from "../../craft/blueprint";
import { SAMPLES } from "../../craft/samples";
import { loadLoadout } from "../../game/loadout";
import { challenged, noted } from "../../game/map-scores";
import { MemoryShelf, SHELF, type SavedMap } from "../../game/map-shelf";
import { myName, rename } from "../../game/my-name";
import { unpack } from "../../game/parcel";
import { ShareMapComponent } from "./share-map.component";

const map = (more: Partial<SavedMap> = {}): SavedMap => ({
  ...{ id: "a", name: "Chez Gustave", plan: SAMPLES.petite, photo: "" },
  ...{ touched: 1, before: null },
  ...more,
});

/** Une course prête à courir */
const RACE: Blueprint = {
  ...SAMPLES.petite,
  quest: { kind: "race" },
  marks: [
    { x: 5, z: 5 },
    { x: 9, z: 5 },
  ],
};
const MAX = { by: "Max", value: 42 };

describe("partager une carte", () => {
  const sent: { name: string; bytes: string }[] = [];
  beforeEach(() => {
    localStorage.clear();
    sent.length = 0;
    vi.stubGlobal("FpsFeel", {
      vibrate: () => undefined,
      shareFile: (name: string, bytes: string) => sent.push({ name, bytes }),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const show = async (saved: SavedMap | null) => {
    const shelf = new MemoryShelf();
    if (saved) {
      await shelf.put(saved);
    }
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SHELF, useValue: shelf }],
    });
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    const fixture = TestBed.createComponent(ShareMapComponent);
    fixture.componentRef.setInput("id", "a");
    const settle = async () => {
      await fixture.whenStable();
      await new Promise((done) => setTimeout(done, 20));
      await fixture.whenStable();
    };
    await settle();
    const page = fixture.nativeElement as HTMLElement;
    const button = (name: string) =>
      [...page.querySelectorAll("button")].find((one) =>
        one.textContent!.includes(name),
      )!;
    const press = async (name: string) => {
      button(name).click();
      await settle();
    };
    return { page, go, button, press, settle };
  };

  it("dit ce qu'on envoie, et son poids", async () => {
    rename("Zoé");
    const { page } = await show(map());
    const text = page.textContent!;
    expect(text).toContain("Chez Gustave");
    expect(text).toContain("Chacun pour soi");
    await vi.waitFor(() => expect(page.textContent).toMatch(/\d+ Ko/));
    expect(text).toContain("d’après une carte de Zoé");
    expect(page.querySelector("input")!.value).toBe("Zoé");
  });

  it("l'envoie en fichier, signée du nom qu'on vient de taper", async () => {
    const { page, press, settle } = await show(map());
    const input = page.querySelector("input")!;
    input.value = "Max";
    input.dispatchEvent(new Event("input"));
    await settle();
    expect(myName()).toBe("Max");
    await press("Envoyer");
    expect(sent[0]!.name).toBe("Chez Gustave.chrono");
    const bytes = Uint8Array.from(atob(sent[0]!.bytes), (c) => c.charCodeAt(0));
    expect(await unpack(bytes)).toMatchObject({ key: "a", by: "Max" });
  });

  it("garde le nom de son auteur à une carte reçue", async () => {
    const origin = { key: "k9", by: "Lou", changed: false };
    const { page } = await show(map({ origin }));
    expect(page.querySelector("input")).toBeNull();
    expect(page.textContent).toContain("Une carte de Lou");
  });

  it("dit quel score part avec, et le signe", async () => {
    rename("Zoé");
    const { page } = await show(noted(map({ plan: RACE }), 50).map);
    expect(page.querySelector(".quest")!.textContent).toContain(
      "Votre record : 0:50,0",
    );
  });

  it("demande son nom pour un record fait sur la carte d'un autre", async () => {
    const origin = { key: "k9", by: "Lou", changed: false };
    const lou = challenged(map({ origin, plan: RACE }), {
      ...{ by: "Lou", value: 42 },
    });
    const { page, press, settle } = await show(noted(lou, 38).map);
    expect(page.textContent).toContain("Une carte de Lou");
    const input = page.querySelector("input")!;
    input.value = "Max";
    input.dispatchEvent(new Event("input"));
    await settle();
    await press("Envoyer");
    const bytes = Uint8Array.from(atob(sent[0]!.bytes), (c) => c.charCodeAt(0));
    expect(await unpack(bytes)).toMatchObject({
      ...{ key: "k9", by: "Lou", score: { by: "Max", value: 38 } },
    });
  });

  it("dit que le défi n'a pas encore de score", async () => {
    const { page } = await show(map({ plan: RACE }));
    expect(page.querySelector(".quest")!.textContent).toContain(
      "faites-y un score",
    );
  });

  it("ouvre un salon sur cette carte", async () => {
    const { press, go } = await show(map());
    await press("Créer la partie");
    expect(loadLoadout().mine).toBe("a");
    expect(go).toHaveBeenCalledWith(["/en-ligne"], {
      queryParams: { creer: "oui" },
    });
  });

  it("va prendre la photo pendant la visite", async () => {
    const { press, go } = await show(map());
    await press("Photo");
    expect(go).toHaveBeenCalledWith(["/editeur"], {
      queryParams: { id: "a", visite: "photo" },
    });
  });

  it("n'ouvre pas de salon sur un plan vide", async () => {
    const plan = {
      ...SAMPLES.petite,
      halls: [],
      houses: [],
      ground: undefined,
    };
    const { button } = await show(map({ plan }));
    expect(button("Créer la partie").disabled).toBe(true);
    expect(button("Envoyer").disabled).toBe(false);
  });

  it("revient aux cartes si celle-ci n'existe plus", async () => {
    const { go } = await show(null);
    expect(go).toHaveBeenCalledWith(["/cartes"], { replaceUrl: true });
  });
});
