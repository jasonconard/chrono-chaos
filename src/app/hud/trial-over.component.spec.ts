import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Result, record } from "../game/ligue";
import { findTrial, trialsOf } from "../game/trials";
import { UiFeel } from "../shared/ui-feel";
import { TrialOverComponent } from "./trial-over.component";

const trial = findTrial("bienvenue")!;

describe("la fin d'une épreuve", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  const show = (result: Result) => {
    const cues = vi.spyOn(TestBed.inject(UiFeel), "play");
    const fixture = TestBed.createComponent(TrialOverComponent);
    fixture.componentRef.setInput("trial", trial);
    fixture.componentRef.setInput("result", result);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const wait = (ms: number) => {
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
    };
    const title = () => page.querySelector("h1")!.textContent;
    const links = () =>
      [...page.querySelectorAll(".acts a")].map((a) => a.getAttribute("href"));
    return { page, wait, title, links, cues, fixture };
  };
  const play = (step: number) =>
    show(record(trial, { won: true, score: trial.steps[step]! }));

  it("annonce la médaille, la suivante et ce qui se débloque", () => {
    const { page, title, links } = play(1);
    expect(title()).toBe("Argent");
    expect(page.querySelector(".won")!.textContent).toContain("Barnabé");
    expect(page.querySelector(".aim")!.textContent).toContain(
      `${trial.steps[2]} points`,
    );
    expect(links()).toEqual([
      ...["/ligue?epreuve=portes-ouvertes", "/ligue?epreuve=bienvenue"],
    ]);
  });

  it("sans médaille, rappelle ce qu'il fallait", () => {
    const { page, title } = show(record(trial, { won: false, score: -2 }));
    expect(title()).toBe("Perdu");
    expect(page.querySelector(".aim")!.textContent).toContain("Gagner");
    expect(page.querySelector(".won")).toBeNull();
  });

  it("n'annonce pas de temps à celui qui n'est pas arrivé", () => {
    const race = findTrial("toits")!;
    const result = record(race, { won: false, score: 12 });
    const { page, fixture, title } = show(result);
    fixture.componentRef.setInput("trial", race);
    fixture.detectChanges();
    expect(title()).toBe("Temps écoulé");
    expect(page.querySelector(".score")!.textContent).not.toContain("0:12");
  });

  it("annonce une ligue qui s'ouvre", () => {
    trialsOf("amateur")
      .slice(1, 4)
      .forEach((one) => record(one, { won: true, score: one.steps[0]! }));
    const { page } = play(0);
    expect(page.querySelector(".opened")!.textContent).toContain("Ligue Pro");
  });

  it("après l'or, n'annonce rien de plus", () => {
    const { page } = play(2);
    expect(page.querySelector(".aim")).toBeNull();
    expect(page.innerHTML).not.toMatch(/platin/i);
  });

  it("montre l'or, puis le brise sur la vraie médaille", () => {
    const { page, title, wait, cues } = play(3);
    expect(title()).toBe("Or");
    expect(page.textContent).not.toMatch(/platin/i);
    wait(1800);
    expect(title()).toBe("Or");
    expect(page.querySelector(".prize")!.classList).toContain("crack");
    wait(1300);
    expect(title()).toBe("Platine !");
    expect(page.querySelectorAll(".shard").length).toBeGreaterThan(6);
    expect(cues.mock.calls.flat()).toEqual(["medal", "secret"]);
  });

  it("ne rejoue pas la surprise à qui l'a déjà eue", () => {
    record(trial, { won: true, score: trial.steps[3] });
    const { page, title } = play(3);
    expect(title()).toBe("Platine !");
    expect(page.querySelector(".shard")).toBeNull();
  });

  it("une infiltration : son titre, et ce que chaque faute a coûté", () => {
    const { page, title, fixture } = play(1);
    fixture.componentRef.setInput("trial", findTrial("coffre-du-patron")!);
    fixture.componentRef.setInput("tale", {
      ...{ title: "Fantôme", line: "Personne ne vous a soupçonné." },
      costs: [
        { name: "Alertes générales", count: "0", lost: 0 },
        { name: "Gardes assommés", count: "2", lost: 100 },
      ],
    });
    fixture.detectChanges();
    expect(title()).toBe("Fantôme");
    const rows = [...page.querySelectorAll("tr")].map((row) =>
      [...row.children].map((cell) => cell.textContent!.trim()),
    );
    expect(rows).toHaveLength(2);
    expect(rows[1]![0]).toBe("Gardes assommés");
    expect(rows[1]![2]).toContain("100");
    expect(page.querySelector(".acts")!.textContent).toContain("Les défis");
  });
});
