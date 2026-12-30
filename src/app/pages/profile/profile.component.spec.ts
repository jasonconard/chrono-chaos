import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { FEAT_CARDS } from "../../game/feat-cards";
import { myName } from "../../game/my-name";
import { addEnding, editProfile, loadProfile } from "../../game/profile";
import { LIVE } from "../../shared/live-cast.component";
import { FEATS } from "../../sim/feats";
import { MAP_IDS } from "../../sim/maps";
import { ProfileComponent, duration } from "./profile.component";

describe("le profil", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const live = () => Promise.reject(new Error("sans 3D"));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: LIVE, useValue: live }],
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const show = async () => {
    const fixture = TestBed.createComponent(ProfileComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (text: string) => {
      [...page.querySelectorAll("button")]
        .find((b) => (b.ariaLabel ?? b.textContent)!.trim().includes(text))!
        .click();
      await fixture.whenStable();
    };
    const all = (what: string) =>
      [...page.querySelectorAll(what)].map((one) =>
        one.textContent!.replace(/\s+/g, " ").trim(),
      );
    return { fixture, page, press, all };
  };

  it("d'un nouveau joueur, montre des zéros et rien de cassé", async () => {
    const { page, press, all } = await show();
    expect(all(".big")).toEqual(["0", "0", "0", "0 min"]);
    expect(all(".none")).toHaveLength(2);
    expect(page.querySelector("h2")!.textContent).toBe("Joueur");
    await press("Succès");
    expect(page.textContent).toContain("0 sur 33");
    expect(page.querySelectorAll("li.never")).toHaveLength(33);
  });

  it("montre ses chiffres et ses préférés", async () => {
    editProfile((from) => ({
      ...{ ...from, games: 48, wins: 19, kills: 412, time: 19_230 },
      ...{ casts: { rosa: 21, parti: 30 }, arms: { revolver: 160 } },
    }));
    const { all } = await show();
    expect(all(".big")).toEqual(["48", "19", "412", "5 h 20"]);
    const text = all("dl .cut").join(" ");
    expect(text).toContain("21 parties");
    expect(text).toContain("Revolver 160 victimes");
  });

  it("change de nom et d'emblème", async () => {
    const { fixture, page, press } = await show();
    await press("Nom");
    const field = page.querySelector("input")!;
    field.value = "Léo";
    field.dispatchEvent(new Event("input"));
    await press("Garder");
    expect(myName()).toBe("Léo");
    expect(page.querySelector("h2")!.textContent).toBe("Léo");
    await press("Emblème");
    page.querySelector<HTMLElement>(".cast .cut:not(.sealed)")!.click();
    await fixture.whenStable();
    expect(loadProfile().emblem).toBeTruthy();
    expect(page.querySelector("app-live-cast")).not.toBeNull();
  });

  it("porte un succès gagné, et peut l'enlever", async () => {
    editProfile((from) => ({ ...from, feats: { lynx: 14 } }));
    const { press, all } = await show();
    await press("Titre");
    expect(all(".tiles button")).toEqual(["Aucun titre", "Œil de lynx"]);
    await press("Œil de lynx");
    expect(all(".card p")).toEqual(["« Œil de lynx »"]);
    await press("Titre");
    await press("Aucun titre");
    expect(all(".card p")).toEqual([]);
    expect(loadProfile()).not.toHaveProperty("title");
  });

  it("compte chaque succès, et donne un indice pour les autres", async () => {
    editProfile((from) => ({ ...from, feats: { lynx: 14 } }));
    const { page, press, all } = await show();
    await press("Succès");
    expect(page.textContent).toContain("1 sur 33");
    expect(all("li:not(.never)")).toEqual(["× 14Œil de lynx"]);
    expect(all("li.never").at(-1)).toBe("GloutonTout ramasser");
  });

  it("a une carte pour chaque succès, et aucune de trop", () => {
    const ids = FEATS.map(({ id }) => id).filter((id) => id !== "extra");
    expect(Object.keys(FEAT_CARDS).sort()).toEqual(ids.sort());
  });

  it("montre les records de chaque mode, avec ses colonnes", async () => {
    const best = { kills: 17, streak: 6, held: 462, wave: 0 };
    editProfile((from) =>
      addEnding(from, {
        ...{ cast: "rosa", won: true, mode: "survival", place: "own", best },
      }),
    );
    const { press, all } = await show();
    await press("Records");
    expect(all(".line")).toHaveLength(MAP_IDS.length + 2);
    await press("Survie");
    expect(all(".names span")).toEqual([
      ...["Carte", "Victoires", "Victimes", "Série", "Tenu"],
    ]);
    expect(all(".line").at(-1)).toMatch(/Cartes créées ?1 ?17 ?6 ?7:42/);
    await press("Horde");
    expect(all(".names span")).toEqual([
      ...["Carte", "Vague", "Victimes", "Série"],
    ]);
  });

  it("revient d'un choix à sa carte, puis au titre", async () => {
    const { page, press } = await show();
    const go = vi.spyOn(TestBed.inject(Router), "navigate");
    go.mockResolvedValue(true);
    await press("Titre");
    await press("Retour");
    expect(go).not.toHaveBeenCalled();
    expect(page.querySelector(".me")).not.toBeNull();
    await press("Retour");
    expect(go).toHaveBeenCalledWith(["/"]);
  });

  it("dit un temps en minutes, puis en heures", () => {
    expect([0, 59, 720, 3600, 19_230].map(duration)).toEqual([
      ...["0 min", "0 min", "12 min", "1 h 00", "5 h 20"],
    ]);
  });
});
