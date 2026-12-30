import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { Router, provideRouter } from "@angular/router";
import {
  type Creation,
  MOST_CREATIONS,
  loadCreations,
  putCreation,
} from "../../game/creations";
import { loadLoadout } from "../../game/loadout";
import { OnlineService } from "../../net/online.service";
import type { Party } from "../../net/play";
import type { Catalog, PartSheet } from "../../render/look/catalog";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import {
  BODY_IDS,
  type BodyId,
  type Look,
  type Slot,
  SLOTS,
} from "../../sim/look";
import { CreationComponent } from "./creation.component";
import { STUDIO, type Studio } from "./studio";

const CHANNELS: Partial<Record<Slot, readonly string[]>> = {
  ...{ visage: ["peau", "fixe"], yeux: ["peau", "iris", "paupieres"] },
  ...{ sourcils: ["cheveux"], nez: ["peau"], bouche: ["peau", "levres"] },
  ...{ barbe: ["cheveux", "fixe"], coiffure: ["cheveux", "tissu1"] },
};
/** Des pièces de plus, pour un seul essai */
let extra: Record<string, PartSheet> = {};
const catalogOf = (body: BodyId, without: readonly Slot[] = []): Catalog => {
  const names = body === "femme" ? ["un", "deux"] : ["deux", "trois"];
  const bare = body === "femme" ? [...without, "barbe"] : without;
  const pieces = SLOTS.filter((slot) => !bare.includes(slot)).flatMap(
    (famille) =>
      names.map((nom) => {
        const canaux = CHANNELS[famille] ?? ["tissu1"];
        const sheet = { famille, nom: `${famille} ${nom}`, canaux };
        return [`${famille}-${nom}`, sheet as unknown as PartSheet];
      }),
  );
  return {
    pieces: { ...Object.fromEntries(pieces), ...extra },
  } as unknown as Catalog;
};
const LOOK: Look = {
  body: "femme",
  pieces: {
    ...{ yeux: "yeux-un", sourcils: "sourcils-un" },
    ...{ nez: "nez-un", bouche: "bouche-un" },
    ...{ visage: "visage-un", coiffure: "coiffure-un", haut: "haut-un" },
    ...{ bas: "bas-deux", chaussures: "chaussures-un" },
    jambes: "jambes-un",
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
    lacking: readonly Slot[] = [],
  ) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const worn: Look[] = [];
    const calls = { closed: 0, disposed: 0, close: false, tight: false };
    const manners: string[] = [];
    const runs: (string | null)[] = [];
    const missing = new Set(without);
    const studio: Studio = {
      catalog: (body) =>
        missing.has(body)
          ? Promise.reject(new Error("absent"))
          : Promise.resolve(catalogOf(body, lacking)),
      open: () =>
        Promise.resolve({
          wear: (look: Look) => Promise.resolve(worn.push(look) > 0),
          frame: (close: boolean, tight = false) =>
            void Object.assign(calls, { close, tight }),
          live: (pose, mood) => void manners.push(`${pose} ${mood}`),
          run: (gait) => void runs.push(gait),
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
    const texts = (selector: string) =>
      [...page.querySelectorAll(selector)].map((one) => one.textContent.trim());
    /** L1 et R1 */
    const turn = async (by: 1 | -1) => {
      fixture.debugElement
        .query(By.directive(PadMenuDirective))
        .injector.get(PadMenuDirective)
        .turned.emit(by);
      await settle();
    };
    const last = () => worn.at(-1)!;
    const leaving = () => fixture.componentInstance.mayLeave();
    const parts = { fixture, page, go, calls, manners, runs, missing, settle };
    return { ...parts, texts, turn, button, press, type, last, leaving };
  };
  beforeEach(() => {
    localStorage.clear();
    extra = {};
  });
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
    TestBed.inject(OnlineService)["party"].set({} as Party);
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
    await press("Vêtements", "Haut", "haut deux", "Rouge", "Enregistrer");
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
    await press("Coiffe", "Chapeau", "chapeau deux");
    expect(last().pieces.chapeau).toBe("chapeau-deux");
    expect(calls.close).toBe(true);
    await press("Aucun");
    expect("chapeau" in last().pieces).toBe(false);
    expect(button("Tissu")).toBeUndefined();
    await press("Voir en pied");
    expect(calls.close).toBe(false);
    await press("Visage", "Yeux", "Iris", "Violet");
    expect(last().colors.iris).toBe("#8a5ab8");
  });

  const TABS = [...["Corps", "Visage", "Coiffe", "Vêtements", "Attitude"]];
  const TRAITS = ["Forme", "Yeux", "Sourcils", "Nez", "Bouche"];

  it("range tout en cinq rubriques, et leurs parties dans une seconde rangée", async () => {
    const { texts, press, calls } = await show();
    expect(texts("nav.tabs button")).toEqual(TABS);
    expect(texts("nav.traits button")).toEqual(["Base et voix", "Silhouette"]);
    await press("Homme", "Visage");
    expect(texts("nav.traits button")).toEqual(TRAITS);
    // (un nez se choisit de tout près, une barbe d'un peu plus loin)
    await press("Nez");
    expect(calls).toMatchObject({ close: true, tight: true });
    await press("Coiffe", "Barbe");
    expect(calls).toMatchObject({ close: true, tight: false });
    expect(texts("nav [aria-current]")).toEqual(["Coiffe", "Barbe"]);
    expect(texts("nav.traits button")).toEqual([
      ...["Coiffure", "Barbe", "Chapeau"],
    ]);
    await press("Attitude");
    expect(texts("nav.traits button")).toEqual([]);
  });

  it("ne montre pas une famille sans pièce", async () => {
    const lacking = ["chapeau", "nez", "barbe"] as const;
    const { texts, press } = await show(undefined, [], undefined, lacking);
    await press("Homme", "Visage");
    expect(texts("nav.traits button")).toEqual(
      TRAITS.filter((name) => name !== "Nez"),
    );
    await press("Coiffe");
    expect(texts("nav.traits button")).toEqual(["Coiffure"]);
  });

  it("passe par toutes les rubriques avec L1 et R1, ou Page suivante", async () => {
    const { texts, turn, press, settle } = await show();
    await press("Homme");
    const now = () => texts("nav [aria-current]").at(-1);
    const order = [
      ...["Base et voix", "Silhouette", ...TRAITS],
      ...["Coiffure", "Barbe", "Chapeau", "Tenue", "Haut", "Bas"],
      ...["Jambes", "Chaussures", "Attitude"],
    ];
    const seen = [now()];
    for (let i = 1; i < order.length; i++) {
      await turn(1);
      seen.push(now());
      // (la manette repart de là, pas du haut de la page)
      expect(document.activeElement?.textContent.trim()).toBe(now());
    }
    expect(seen).toEqual(order);
    await turn(1);
    expect(now()).toBe("Attitude");
    // (au clavier, même si rien n'est encore choisi dans la page)
    (document.activeElement as HTMLElement).blur();
    for (const name of [...order].reverse().slice(1)) {
      const event = { code: "PageUp", bubbles: true, cancelable: true };
      document.activeElement!.dispatchEvent(
        new KeyboardEvent("keydown", event),
      );
      await settle();
      expect(now()).toBe(name);
    }
  });

  it("met chaque couleur à sa place", async () => {
    putCreation(ZOE);
    const { page, press, texts } = await show("zoe");
    const colors = () =>
      texts("app-colors .targets button").filter((name) => name !== "Libre");
    await press("Visage");
    expect(colors()).toEqual(["Peau"]);
    await press("Yeux");
    expect(colors()).toEqual(["Iris", "Paupières"]);
    await press("Sourcils");
    expect(colors()).toEqual(["Cheveux"]);
    await press("Nez");
    expect(page.querySelector("app-colors")).toBeNull();
    await press("Bouche");
    expect(colors()).toEqual(["Lèvres"]);
    await press("Coiffe");
    expect(colors()).toEqual(["Cheveux", "Mèches"]);
    await press("Vêtements", "Haut");
    expect(colors()).toEqual(["Tissu"]);
  });

  it("règle la silhouette, toute prête puis jauge par jauge", async () => {
    putCreation(ZOE);
    const { page, press, last, calls, settle } = await show("zoe");
    await press("Visage", "Corps", "Silhouette", "Ronde");
    expect(calls.close).toBe(false);
    expect(last().shape).toMatchObject({ ventre: 4 });
    const bras = [...page.querySelectorAll("app-silhouette label")]
      .find((one) => one.textContent.includes("Bras"))!
      .querySelector("input")!;
    bras.value = "-3";
    bras.dispatchEvent(new Event("input"));
    await settle();
    expect(last().shape).toMatchObject({ ventre: 4, bras: -3 });
    await press("Naturelle", "Enregistrer");
    expect(loadCreations()[0]!.look).toEqual(LOOK);
  });

  it("met une tenue complète, et l'enlève quand on choisit un haut", async () => {
    putCreation(ZOE);
    const { page, press, last } = await show("zoe");
    const pressed = () =>
      page.querySelector("app-pieces [aria-pressed=true]")?.textContent.trim();
    await press("Vêtements", "tenue deux");
    expect(last().pieces.tenue).toBe("tenue-deux");
    await press("Haut");
    expect(page.textContent).toContain("enlève la tenue complète");
    expect(page.querySelector("app-colors")).toBeNull();
    expect(pressed()).toBeUndefined();
    await press("haut un");
    expect("tenue" in last().pieces).toBe(false);
    expect(pressed()).toBe("haut un");
    // (aucune pièce de cet essai ne découvre les jambes)
    await press("Jambes");
    expect(page.textContent).toContain("Cachées pour l’instant");
  });

  it("propose « Aucune » barbe, et la retire à une femme", async () => {
    const { page, press, last, button } = await show();
    await press("Homme", "Coiffe", "Barbe", "barbe trois");
    expect(last().pieces.barbe).toBe("barbe-trois");
    await press("Aucune");
    expect("barbe" in last().pieces).toBe(false);
    expect(page.querySelector("app-colors")).toBeNull();
    await press("barbe deux", "Visage", "Yeux", "yeux deux", "Corps", "Femme");
    expect("barbe" in last().pieces).toBe(false);
    expect(last().pieces.yeux).toBe("yeux-deux");
    await press("Coiffe");
    expect(button("Barbe")).toBeUndefined();
  });

  it("défait et refait, un changement à la fois", async () => {
    putCreation(ZOE);
    const { page, press, last, type, button, leaving, settle } =
      await show("zoe");
    const off = (name: string) => button(name)!.getAttribute("aria-disabled");
    expect([off("Défaire"), off("Refaire")]).toEqual(["true", "true"]);
    await press("Défaire");
    await press("Vêtements", "Haut", "haut deux");
    await type("Zo");
    await type("Zora");
    expect(off("Défaire")).toBeNull();
    await press("Défaire");
    const field = page.querySelector<HTMLInputElement>("input[type=text]")!;
    expect(field.value).toBe("Zoé");
    await press("Défaire");
    expect(last()).toEqual(LOOK);
    expect(leaving()).toBe(true);
    const keys = async (init: KeyboardEventInit) => {
      const event = { ...init, bubbles: true, cancelable: true };
      page.dispatchEvent(new KeyboardEvent("keydown", event));
      await settle();
    };
    await keys({ key: "z", ctrlKey: true, shiftKey: true });
    expect(last().pieces.haut).toBe("haut-deux");
    await keys({ key: "z", metaKey: true });
    expect(last()).toEqual(LOOK);
    await keys({ key: "y", ctrlKey: true });
    expect(last().pieces.haut).toBe("haut-deux");
  });

  it("défait un glissement de jauge d'un coup", async () => {
    putCreation(ZOE);
    const { page, press, last, settle } = await show("zoe");
    await press("Silhouette");
    const tall = page.querySelector<HTMLInputElement>("app-silhouette input")!;
    const slide = async (...values: number[]) => {
      for (const value of values) {
        tall.value = `${value}`;
        tall.dispatchEvent(new Event("input", { bubbles: true }));
        await settle();
      }
      tall.dispatchEvent(new Event("change", { bubbles: true }));
    };
    await slide(1, 2, 3);
    await slide(4, 5);
    await press("Défaire");
    expect(last().shape).toMatchObject({ taille: 3 });
    await press("Défaire");
    expect(last().shape?.taille ?? 0).toBe(0);
  });

  it("quitte une partie que le corps retrouvé n'a pas", async () => {
    const { page, press, texts } = await show();
    await press("Homme", "Coiffe", "Barbe", "Défaire");
    expect(texts("nav [aria-current]")).toEqual(["Coiffe", "Coiffure"]);
    expect(page.querySelectorAll("app-pieces img")).toHaveLength(2);
  });

  it("verrouille une pièce à gagner, sauf si ce personnage la portait", async () => {
    // (le même nom qu'une vraie récompense, dans le catalogue de l'essai)
    const prize = { famille: "tenue", nom: "Imper", canaux: ["tissu1"] };
    extra["tenue-detective"] = prize as unknown as PartSheet;
    putCreation(ZOE);
    const shut = await show("zoe");
    await shut.press("Vêtements", "Tenue", "Imper");
    expect(shut.last().pieces.tenue).toBeUndefined();
    expect(shut.button("Imper")!.textContent).toContain("Argent dans");
    const pieces = { ...LOOK.pieces, tenue: "tenue-detective" };
    putCreation({ ...ZOE, look: { ...LOOK, pieces } });
    TestBed.resetTestingModule();
    const kept = await show("zoe");
    expect(kept.last().pieces.tenue).toBe("tenue-detective");
    await kept.press("Vêtements", "Tenue", "tenue un", "Imper");
    expect(kept.last().pieces.tenue).toBe("tenue-detective");
  });

  it("passe d'une pose à l'autre sous l'aperçu", async () => {
    const { press, manners, calls } = await show();
    await press("Voir le visage", "Pose suivante");
    expect(calls.close).toBe(false);
    expect(manners.at(-1)).toBe("fiere neutre");
    await press("Défaire");
    expect(manners.at(-1)).toBe("detendue neutre");
  });

  it("tire un visage au hasard, et rien d'autre", async () => {
    putCreation(ZOE);
    const { press, last, button } = await show("zoe");
    expect(button("Visage au hasard")).toBeUndefined();
    await press("Visage", "Nez", "Visage au hasard");
    const { pieces, ...rest } = last();
    expect(rest).toEqual({
      ...{ body: LOOK.body, colors: LOOK.colors, fabrics: LOOK.fabrics },
    });
    expect(pieces.visage).toBe("visage-deux");
    expect(pieces).toMatchObject({
      ...{ coiffure: "coiffure-un", haut: "haut-un", bas: "bas-deux" },
    });
  });

  it("montre la pièce portée, et charge les images à la demande", async () => {
    const boxes = vi
      .spyOn(Element.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: Element) {
        const list = this.closest("app-pieces");
        const at = [...(list?.children ?? [])].indexOf(this);
        return at < 0
          ? new DOMRect(0, 100, 300, 200)
          : new DOMRect(0, 1100 + at * 400 - list!.scrollTop, 100, 100);
      });
    putCreation(ZOE);
    const { page, press } = await show("zoe");
    await press("Vêtements", "Bas");
    const list = page.querySelector("app-pieces")!;
    // (« bas deux », la seconde : son milieu au milieu de la liste)
    expect(list.scrollTop).toBe(1350);
    const images = [...list.querySelectorAll("img")];
    expect(images.length).toBe(2);
    expect(images.every((one) => one.getAttribute("loading") === "lazy")).toBe(
      true,
    );
    boxes.mockRestore();
  });

  it("change une couleur avec les jauges", async () => {
    putCreation(ZOE);
    const { page, press, last, settle } = await show("zoe");
    await press("Vêtements", "Bas", "Libre");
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
    const { page } = await show(undefined, ["homme", "costaud"]);
    const bodies = page.querySelector("[aria-labelledby=body-title]")!;
    expect(bodies.textContent.trim()).toMatch(/^Femme\s+Costaude$/);
  });

  it("dit quand rien ne s'est chargé, et laisse réessayer", async () => {
    const { page, press, missing } = await show(undefined, BODY_IDS);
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
    await press("Vêtements", "Haut", "haut deux");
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

  it("choisit une pose et une humeur sans rhabiller le personnage", async () => {
    const { fixture, press, calls, manners, last } = await show();
    expect(manners).toEqual(["detendue neutre"]);
    const before = last();
    const dressed = vi.spyOn(fixture.componentInstance as never, "dress");
    await press("Attitude", "Fière");
    expect(calls.close).toBe(false);
    await press("Joyeuse");
    // (une humeur se voit de près)
    expect(calls).toMatchObject({ close: true, tight: true });
    expect(manners.at(-1)).toBe("fiere joie");
    expect(dressed).not.toHaveBeenCalled();
    await press("Bagarreuse", "Au hasard");
    expect(calls.close).toBe(false);
    expect(manners.at(-1)).toBe("bagarreuse joie");
    await press("Enregistrer");
    const { look } = loadCreations()[0]!;
    expect(look).toMatchObject({ pose: "bagarreuse", mood: "joie" });
    expect(last().pieces).not.toBe(before.pieces);
  });

  it("choisit une course, la montre et la garde", async () => {
    const { press, calls, runs } = await show();
    await press("Attitude", "Robot");
    expect(calls.close).toBe(false);
    await press("Ordinaire", "Marin", "Au hasard", "Enregistrer");
    expect(runs).toEqual(["robot", null, "marin"]);
    expect(loadCreations()[0]!.look.gait).toBe("marin");
  });

  it("libère tout en partant", async () => {
    const { fixture, calls } = await show();
    fixture.destroy();
    expect(calls).toMatchObject({ closed: 1, disposed: 1 });
  });
});
