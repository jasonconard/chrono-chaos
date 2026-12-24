import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import {
  type Creation,
  MOST_CREATIONS,
  loadCreations,
  putCreation,
} from "../../game/creations";
import { loadLoadout } from "../../game/loadout";
import { OnlineService } from "../../net/online.service";
import type { Catalog, PartSheet } from "../../render/look/catalog";
import { type BodyId, type Look, SLOTS } from "../../sim/look";
import { CreationComponent } from "./creation.component";
import { STUDIO, type Studio } from "./studio";

const catalogOf = (body: BodyId): Catalog => {
  const names = body === "femme" ? ["un", "deux"] : ["deux", "trois"];
  const pieces = SLOTS.flatMap((famille) =>
    names.map((nom) => {
      const canaux = famille === "visage" ? ["peau", "iris"] : ["tissu1"];
      const sheet = { famille, nom: `${famille} ${nom}`, canaux };
      return [`${famille}-${nom}`, sheet as unknown as PartSheet];
    }),
  );
  return { pieces: Object.fromEntries(pieces) } as unknown as Catalog;
};
const LOOK: Look = {
  body: "femme",
  pieces: {
    ...{ yeux: "yeux-un", sourcils: "sourcils-un" },
    ...{ nez: "nez-un", bouche: "bouche-un" },
    ...{ visage: "visage-un", coiffure: "coiffure-un", haut: "haut-un" },
    ...{ bas: "bas-deux", chaussures: "chaussures-un" },
  },
  colors: {
    ...{ peau: "#f6d6c2", cheveux: "#8a3a1c", iris: "#4f9a5a" },
    ...{ levres: "#b8443f", paupieres: "#8a6a9a" },
  },
  fabrics: {},
};
const ZOE: Creation = {
  ...{ id: "zoe", name: "Zoé", voice: "ada", look: LOOK, portrait: "" },
};
const PORTRAIT = "data:image/webp;base64,abcd";

describe("l'écran de création", () => {
  const show = async (
    id?: string,
    without: readonly BodyId[] = [],
    retour?: string,
  ) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const worn: Look[] = [];
    const calls = { closed: 0, disposed: 0, close: false };
    const missing = new Set(without);
    const studio: Studio = {
      catalog: (body) =>
        missing.has(body)
          ? Promise.reject(new Error("absent"))
          : Promise.resolve(catalogOf(body)),
      open: () =>
        Promise.resolve({
          wear: (look: Look) => Promise.resolve(worn.push(look) > 0),
          frame: (close: boolean) => void (calls.close = close),
          rotate: () => undefined,
          steer: () => 0,
          portrait: () => Promise.resolve(PORTRAIT),
          dispose: () => calls.disposed++,
        }),
      close: () => calls.closed++,
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: STUDIO, useValue: studio }],
    });
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    const fixture = TestBed.createComponent(CreationComponent);
    fixture.componentRef.setInput("id", id);
    fixture.componentRef.setInput("retour", retour);
    const page = fixture.nativeElement as HTMLElement;
    document.body.appendChild(page);
    const settle = async () => {
      for (let i = 0; i < 4; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
      }
    };
    await settle();
    const button = (text: string) =>
      [...page.querySelectorAll("button")].find((one) =>
        (one.getAttribute("aria-label") ?? one.textContent)?.includes(text),
      );
    const press = async (...texts: string[]) => {
      for (const text of texts) {
        button(text)!.click();
        await settle();
      }
    };
    const type = async (text: string) => {
      const field = page.querySelector<HTMLInputElement>("input[type=text]")!;
      field.value = text;
      field.dispatchEvent(new Event("input"));
      await settle();
      return field.value;
    };
    const last = () => worn.at(-1)!;
    const leaving = () => fixture.componentInstance.mayLeave();
    const parts = { fixture, page, go, calls, missing, settle };
    return { ...parts, button, press, type, last, leaving };
  };
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("enregistre un nouveau personnage avec son portrait, puis revient au choix", async () => {
    const { press, type, last, go, leaving } = await show();
    expect(await type("<Miss> Zoé!")).toBe("Miss Zoé");
    await press("Homme", "Enregistrer");
    const [saved] = loadCreations();
    expect(saved).toMatchObject({ name: "Miss Zoé", portrait: PORTRAIT });
    expect(saved!.voice).toBe("bruno");
    expect(saved!.look).toEqual(last());
    expect(saved!.look.body).toBe("homme");
    // (créé pour être joué)
    expect(loadLoadout().made).toBe(saved!.id);
    expect(go).toHaveBeenCalledWith(["/arcade"], {
      ...{ queryParams: { etape: "perso" }, replaceUrl: true },
    });
    expect(leaving()).toBe(true);
  });

  it("revient au salon, et part en jeu quand l'hôte lance la partie", async () => {
    const { press, go, leaving, settle } = await show(
      undefined,
      [],
      "en-ligne",
    );
    await press("Annuler");
    expect(go).toHaveBeenLastCalledWith(["/arcade"], {
      queryParams: { etape: "perso", retour: "en-ligne" },
      replaceUrl: true,
    });
    await press("Homme");
    TestBed.inject(OnlineService).lobby.set({ step: "ready" });
    await settle();
    expect(go).toHaveBeenLastCalledWith(["/jeu"], {
      queryParams: { mode: "en-ligne" },
    });
    expect(leaving()).toBe(true);
  });

  it("donne un nom à qui n'en tape pas", async () => {
    putCreation(ZOE);
    const { press } = await show();
    await press("Enregistrer");
    expect(loadCreations()[1]!.name).toBe("Perso 2");
  });

  it("modifie à sa place celui qu'on a ouvert", async () => {
    putCreation(ZOE);
    const { page, press, last } = await show("zoe");
    expect(page.querySelector("h1")?.textContent).toContain("Zoé");
    expect(last()).toEqual(LOOK);
    await press("Haut", "haut deux", "Rouge", "Enregistrer");
    const list = loadCreations();
    expect(list.length).toBe(1);
    expect(list[0]).toMatchObject({ id: "zoe", name: "Zoé", voice: "ada" });
    expect(list[0]!.look.pieces.haut).toBe("haut-deux");
    expect(list[0]!.look.fabrics.haut?.[0]).toBe("#c4262e");
    expect(loadLoadout().made).toBeNull();
  });

  it("met à jour le personnage à chaque choix, et regarde de près la tête", async () => {
    putCreation(ZOE);
    const { press, last, calls, button } = await show("zoe");
    expect(calls.close).toBe(false);
    await press("Chapeau", "chapeau deux");
    expect(last().pieces.chapeau).toBe("chapeau-deux");
    expect(calls.close).toBe(true);
    await press("Aucun");
    expect("chapeau" in last().pieces).toBe(false);
    expect(button("Tissu")).toBeUndefined();
    await press("Voir en pied");
    expect(calls.close).toBe(false);
    await press("Visage", "Yeux", "Violet");
    expect(last().colors.iris).toBe("#8a5ab8");
  });

  it("change une couleur avec les jauges", async () => {
    putCreation(ZOE);
    const { page, press, last, settle } = await show("zoe");
    await press("Bas", "Libre");
    const [hue, vivid] =
      page.querySelectorAll<HTMLInputElement>("input[type=range]");
    vivid!.value = "100";
    vivid!.dispatchEvent(new Event("input"));
    await settle();
    hue!.value = "240";
    hue!.dispatchEvent(new Event("input"));
    await settle();
    const [r, g, b] = [1, 3, 5].map((at) =>
      parseInt(last().fabrics.bas![0].slice(at, at + 2), 16),
    );
    expect(b!).toBeGreaterThan(r! + 100);
    expect(r).toBe(g);
  });

  it("ne propose pas un corps sans pièces", async () => {
    const { page } = await show(undefined, ["homme"]);
    const bodies = page.querySelector("[aria-labelledby=body-title]")!;
    expect(bodies.textContent.trim()).toBe("Femme");
  });

  it("dit quand rien ne s'est chargé, et laisse réessayer", async () => {
    const { page, press, missing } = await show(undefined, ["femme", "homme"]);
    expect(page.querySelector("[role=alert]")).not.toBeNull();
    missing.clear();
    await press("Réessayer");
    expect(page.querySelector("[role=alert]")).toBeNull();
    expect(page.querySelector("app-identity")).not.toBeNull();
  });

  it("demande avant de perdre des changements", async () => {
    putCreation(ZOE);
    const { page, press, leaving, settle, button } = await show("zoe");
    expect(leaving()).toBe(true);
    await press("Haut", "haut deux");
    const first = leaving();
    await settle();
    expect(page.querySelector("[role=alertdialog]")).not.toBeNull();
    expect(page.querySelector(".page")!.hasAttribute("inert")).toBe(true);
    expect(document.activeElement).toBe(button("Rester"));
    await press("Rester");
    expect(await first).toBe(false);
    const second = leaving();
    await settle();
    await press("Quitter");
    expect(await second).toBe(true);
    // (défaire le changement suffit aussi)
    await press("haut un");
    expect(leaving()).toBe(true);
  });

  it("supprime après confirmation", async () => {
    putCreation(ZOE);
    const { press, go } = await show("zoe");
    await press("Supprimer", "Garder");
    expect(loadCreations().length).toBe(1);
    await press("Supprimer");
    const sure = document.querySelector<HTMLElement>("app-question .yes")!;
    sure.click();
    await new Promise((resolve) => setTimeout(resolve));
    expect(loadCreations()).toEqual([]);
    expect(go).toHaveBeenCalled();
  });

  it("prévient dès l'arrivée quand la liste est pleine", async () => {
    for (let i = 0; i < MOST_CREATIONS; i++) {
      putCreation({ ...ZOE, id: `${i}` });
    }
    const { page, press, go } = await show();
    expect(page.querySelector("app-question")?.textContent).toContain("pleine");
    await press("Compris", "Enregistrer");
    expect(page.querySelector("app-question")?.textContent).toContain("pleine");
    expect(go).not.toHaveBeenCalled();
  });

  it("prévient quand l'appareil refuse d'enregistrer", async () => {
    const { page, press, go } = await show();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("plein");
    });
    await press("Enregistrer");
    expect(page.querySelector("app-question")?.textContent).toContain("refusé");
    expect(go).not.toHaveBeenCalled();
    expect(loadCreations()).toEqual([]);
  });

  it("libère tout en partant", async () => {
    const { fixture, calls } = await show();
    fixture.destroy();
    expect(calls).toMatchObject({ closed: 1, disposed: 1 });
  });
});
