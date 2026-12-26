import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import type { Blueprint } from "../../craft/blueprint";
import { Inbox } from "../../game/inbox";
import { SAMPLES } from "../../craft/samples";
import { challenged, noted } from "../../game/map-scores";
import { MemoryShelf, SHELF, type SavedMap } from "../../game/map-shelf";
import { pack } from "../../game/parcel";
import { MapsComponent } from "./maps.component";

const plan = (name: string): Blueprint => ({
  ...{ version: 1, name, halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 20, d: 20 },
});
const saved = (id: string, name: string, touched: number): SavedMap => ({
  ...{ id, name, plan: plan(name), photo: "", touched, before: null },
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

describe("mes cartes", () => {
  let shelf: MemoryShelf;
  beforeEach(() => {
    shelf = new MemoryShelf();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SHELF, useValue: shelf }],
    });
  });

  const show = async (...maps: SavedMap[]) => {
    for (const map of maps) {
      await shelf.put(map);
    }
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    const fixture = TestBed.createComponent(MapsComponent);
    const settle = async () => {
      await fixture.whenStable();
      await new Promise((done) => setTimeout(done));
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
    const names = () =>
      [...page.querySelectorAll("li b")].map((one) => one.textContent);
    return { page, button, press, names, go };
  };

  it("invite à créer la première", async () => {
    const { page, button } = await show();
    expect(page.textContent).toContain("Aucune carte");
    expect(button("Jouer")).toBeUndefined();
    expect(page.querySelector("[href='/cartes/nouvelle']")).not.toBeNull();
  });

  it("choisit la plus récente, et joue ou modifie celle qu'on veut", async () => {
    const { button, press, names, go } = await show(
      saved("a", "Le Bar", 1),
      saved("b", "Le Relais", 2),
    );
    expect(names()).toEqual(["Le Relais", "Le Bar"]);
    expect(button("Le Relais").getAttribute("aria-pressed")).toBe("true");
    await press("Jouer");
    expect(go).toHaveBeenLastCalledWith(["/jeu"], {
      // (la pause et la fin de partie ramènent à cette carte)
      queryParams: { carte: "b", retour: "editeur" },
    });
    await press("Le Bar");
    await press("Modifier");
    expect(go).toHaveBeenLastCalledWith(["/editeur"], {
      queryParams: { id: "a" },
    });
  });

  it("mène au défi des cartes qui en ont un, avec le score à battre", async () => {
    const race = challenged({ ...saved("b", "Rue", 2), plan: RACE }, MAX);
    const { page, button, press, go } = await show(saved("a", "Bar", 1), race);
    expect(page.querySelector(".quest")!.textContent).toContain("0:42,0");
    await press("Défi");
    expect(go).toHaveBeenCalledWith(["/jeu"], {
      queryParams: { carte: "b", defi: "oui" },
    });
    await press("Bar");
    expect(button("Défi")).toBeUndefined();
  });

  it("montre son propre record quand il est meilleur", async () => {
    const race = challenged({ ...saved("b", "Rue", 2), plan: RACE }, MAX);
    const { page } = await show(noted(race, 38).map);
    expect(page.querySelector(".quest")!.textContent).toContain("0:38,0");
  });

  it("duplique sous un autre nom", async () => {
    const { button, press, names } = await show(saved("a", "Le Bar", 1));
    await press("Dupliquer");
    expect(names()).toEqual(["Le Bar 2", "Le Bar"]);
    expect(button("Le Bar 2").getAttribute("aria-pressed")).toBe("true");
  });

  it("mène au partage de la carte choisie", async () => {
    const { press, go } = await show(saved("a", "Le Bar", 1));
    await press("Partager");
    expect(go).toHaveBeenLastCalledWith(["/cartes/partager"], {
      queryParams: { id: "a" },
    });
  });

  it("nomme l'auteur d'une carte reçue", async () => {
    const origin = { key: "k1", by: "Max", changed: false };
    const { page } = await show({ ...saved("a", "Le Bar", 1), origin });
    expect(page.querySelector("li small")!.textContent).toBe(
      "Une carte de Max",
    );
  });

  it("ouvre un fichier, et le montre avant de le garder", async () => {
    const { page, go, names } = await show(saved("a", "Le Bar", 1));
    const input = page.querySelector<HTMLInputElement>("input[type=file]")!;
    const parcel = { key: "k1", by: "Max", plan: plan("Reçue"), photo: "" };
    const file = new File([(await pack(parcel)) as BlobPart], "Reçue.chrono");
    Object.defineProperty(input, "files", { value: [file] });
    input.dispatchEvent(new Event("change"));
    await vi.waitFor(() =>
      expect(go).toHaveBeenLastCalledWith(["/cartes/recue"]),
    );
    expect(TestBed.inject(Inbox).parcel()?.by).toBe("Max");
    expect(names()).toEqual(["Le Bar"]);
  });

  it("demande avant de supprimer", async () => {
    const { page, press, names } = await show(
      saved("a", "Le Bar", 1),
      saved("b", "Le Relais", 2),
    );
    await press("Supprimer");
    expect(page.querySelector("[role=alertdialog]")!.textContent).toContain(
      "Le Relais",
    );
    await press("Garder");
    expect(names()).toHaveLength(2);
    await press("Supprimer");
    page.querySelector<HTMLElement>("[role=alertdialog] .yes")!.click();
    await new Promise((done) => setTimeout(done, 20));
    expect(names()).toEqual(["Le Bar"]);
    expect(await shelf.find("b")).toBeNull();
  });

  it("ne laisse que supprimer une carte illisible", async () => {
    const { page, button } = await show({
      ...saved("a", "Vieille carte", 1),
      ...{ plan: null, raw: { version: 9 } },
    });
    expect(page.textContent).toContain("Illisible");
    expect(button("Jouer").disabled).toBe(true);
    expect(button("Modifier").disabled).toBe(true);
    expect(button("Dupliquer").disabled).toBe(true);
    expect(button("Supprimer").disabled).toBe(false);
  });

  it("le dit quand l'appareil refuse", async () => {
    const { page, press, names } = await show(saved("a", "Le Bar", 1));
    vi.spyOn(shelf, "copy").mockResolvedValue(null);
    await press("Dupliquer");
    expect(page.textContent).toContain("Pas enregistré");
    await press("Compris");
    expect(names()).toEqual(["Le Bar"]);
  });
});
