import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import type { Blueprint } from "../../craft/blueprint";
import { SAMPLES } from "../../craft/samples";
import { Inbox } from "../../game/inbox";
import { targetOf } from "../../game/map-scores";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { type Parcel, keepParcel, pack } from "../../game/parcel";
import { ReceivedMapComponent } from "./received-map.component";

const PARCEL: Parcel = {
  ...{ key: "k1", by: "Max", after: "Lou" },
  ...{ plan: SAMPLES.petite, photo: "" },
};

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

describe("une carte reçue", () => {
  let shelf: MemoryShelf;
  beforeEach(() => {
    shelf = new MemoryShelf();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SHELF, useValue: shelf }],
    });
  });

  const show = async (bytes: Uint8Array | null) => {
    if (bytes) {
      await TestBed.inject(Inbox).open(bytes);
    }
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    const fixture = TestBed.createComponent(ReceivedMapComponent);
    const settle = async () => {
      await fixture.whenStable();
      await new Promise((done) => setTimeout(done, 5));
      await fixture.whenStable();
    };
    await settle();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (name: string) => {
      [...page.querySelectorAll("button")]
        .find((one) => one.textContent!.includes(name))!
        .click();
      await settle();
    };
    return { page, go, press };
  };

  it("se présente avant d'être gardée", async () => {
    const { page, press, go } = await show(await pack(PARCEL));
    expect(page.textContent).toContain("Chez Gustave");
    expect(page.textContent).toContain("Une carte de Max");
    expect(page.textContent).toContain("d’après une carte de Lou");
    expect(await shelf.all()).toHaveLength(0);
    await press("Garder");
    const [kept] = await shelf.all();
    expect(kept).toMatchObject({ name: "Chez Gustave" });
    expect(go).toHaveBeenLastCalledWith(["/cartes"], { replaceUrl: true });
  });

  it("se garde aussi quand on y joue", async () => {
    const { press, go } = await show(await pack(PARCEL));
    await press("Jouer");
    const [kept] = await shelf.all();
    expect(go).toHaveBeenLastCalledWith(["/jeu"], {
      queryParams: { carte: kept!.id, retour: "editeur" },
      replaceUrl: true,
    });
  });

  it("lance le défi de Max, son score avec", async () => {
    const { page, press, go } = await show(
      await pack({ ...PARCEL, plan: RACE, score: MAX }),
    );
    expect(page.textContent).toContain("Course");
    expect(page.textContent).toContain("Battez Max : 0:42,0");
    await press("Relever le défi");
    const [kept] = await shelf.all();
    expect(targetOf(kept!)).toEqual(MAX);
    expect(go).toHaveBeenLastCalledWith(["/jeu"], {
      queryParams: { carte: kept!.id, defi: "oui" },
      replaceUrl: true,
    });
  });

  it("propose un défi que personne n'a encore tenté, et pas un défi inachevé", async () => {
    const { page } = await show(await pack({ ...PARCEL, plan: RACE }));
    expect(page.textContent).toContain("Relever le défi");
    expect(page.textContent).not.toContain("Battez");
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SHELF, useValue: shelf }],
    });
    const plan = { ...RACE, marks: [] };
    const other = await show(await pack({ ...PARCEL, plan }));
    expect(other.page.textContent).not.toContain("défi");
  });

  it("dit qu'on l'a déjà", async () => {
    await keepParcel(shelf, PARCEL);
    const { page, press } = await show(await pack(PARCEL));
    expect(page.textContent).toContain("Déjà dans vos cartes");
    await press("Jouer");
    expect(await shelf.all()).toHaveLength(1);
  });

  it("le dit quand l'appareil refuse", async () => {
    vi.spyOn(shelf, "put").mockResolvedValue(false);
    const { page, press, go } = await show(await pack(PARCEL));
    await press("Garder");
    expect(page.textContent).toContain("Pas enregistré");
    expect(go).not.toHaveBeenCalled();
  });

  it("explique un fichier qui n'est pas une carte", async () => {
    const { page } = await show(new TextEncoder().encode("bonjour"));
    expect(page.textContent).toContain("Ce fichier ne s’ouvre pas");
  });

  it("renvoie aux cartes quand il n'y a rien à montrer", async () => {
    const { go } = await show(null);
    expect(go).toHaveBeenCalledWith(["/cartes"], { replaceUrl: true });
  });
});
