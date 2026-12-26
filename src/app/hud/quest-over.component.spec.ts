import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { Blueprint } from "../craft/blueprint";
import { openCraft } from "../game/craft";
import { questOf } from "../game/map-quests";
import type { Score } from "../game/map-scores";
import { UiFeel } from "../shared/ui-feel";
import { QuestOverComponent } from "./quest-over.component";

const PLAN: Blueprint = {
  ...{ version: 1, name: "Le Ravin", halls: [], arms: [] },
  ...{ ground: { x: 0, z: 0, w: 20, d: 20 }, spawns: [{ x: 3, z: 3 }] },
  quest: { kind: "race" },
  marks: [
    { x: 5, z: 5 },
    { x: 9, z: 5 },
  ],
};
const MAX = { by: "Max", value: 42 };

describe("la fin du défi d'une carte", () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ providers: [provideRouter([])] }),
  );
  const show = (
    score: number,
    more: {
      readonly rival?: Score;
      readonly won?: boolean;
      readonly record?: boolean;
      readonly best?: number | null;
      readonly built?: boolean;
      readonly kept?: boolean;
    } = {},
  ) => {
    const { rival = null, won = true, record = true } = more;
    const cues = vi.spyOn(TestBed.inject(UiFeel), "play");
    const fixture = TestBed.createComponent(QuestOverComponent);
    const inputs = {
      ...{ quest: questOf(openCraft("carte1", PLAN), rival)! },
      ...{ map: "carte1", name: "Le Ravin", outcome: { won, score } },
      best: more.best === undefined ? score : more.best,
      ...{ record, kept: more.kept ?? true, built: more.built ?? false },
    };
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const links = () =>
      [...page.querySelectorAll(".acts a")].map((a) => a.getAttribute("href"));
    return { page, links, cues, title: page.querySelector("h1")!.textContent };
  };

  it("dit qu'on a battu l'autre, et propose de lui renvoyer la carte", () => {
    const { page, title, links } = show(38, { rival: MAX });
    expect(title).toBe("Or");
    expect(page.textContent).toContain("Course · Le Ravin");
    expect(page.textContent).toContain("0:38,0");
    expect(page.textContent).toContain("à Max de vous battre");
    expect(links()).toEqual(["/cartes/partager?id=carte1", "/cartes"]);
    expect(page.querySelector(".button-main")!.textContent).toContain(
      "Envoyer",
    );
  });

  it("dit ce qu'il fallait quand on ne l'a pas battu", () => {
    const silver = show(45, { rival: MAX });
    expect(silver.title).toBe("Argent");
    expect(silver.page.querySelector(".aim")!.textContent).toContain(
      "Battre Max : 0:42,0",
    );
    expect(silver.page.querySelector(".button-main")!.textContent) //
      .toContain("Rejouer");
  });

  it("sans personne à battre, retient son record", () => {
    const { page, title } = show(50);
    expect(title).toBe("Record à battre");
    expect(page.querySelector("app-medal")).toBeNull();
    expect(page.textContent).toContain("vos amis");
    const again = show(55, { record: false, best: 50 });
    expect(again.title).toBe("Terminé");
    expect(again.page.textContent).toContain("Votre meilleur : 0:50,0");
  });

  it("une course inachevée n'a pas de temps, ni rien à envoyer", () => {
    const { page, title, links } = show(600, {
      ...{ won: false, record: false, best: null },
    });
    expect(title).toBe("Temps écoulé");
    expect(page.textContent).not.toContain("10:00");
    expect(links()).toEqual(["/cartes"]);
  });

  it("revient dans l'éditeur quand on en vient, et dit si rien n'est gardé", () => {
    const { page, links } = show(50, { built: true, kept: false });
    expect(links().at(-1)).toBe("/editeur?id=carte1");
    expect(page.querySelector("[role=alert]")!.textContent).toContain(
      "pas pu être gardé",
    );
  });
});
