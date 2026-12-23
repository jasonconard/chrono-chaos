import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { Rank } from "../game/standings";
import { MatchOverComponent } from "./match-over.component";

describe("la fin de partie", () => {
  const me: Rank = {
    name: "Vous",
    cast: "hana",
    kills: 10,
    deaths: 2,
    me: true,
    feats: [{ name: "Sniper", line: "Ses victimes tombent à 18 m" }],
  };
  const rosa: Rank = {
    ...{ name: "Rosa", cast: "rosa", kills: 7, deaths: 4, me: false },
    feats: [],
  };

  const show = async (inputs: Record<string, unknown>) => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(MatchOverComponent);
    for (const [name, value] of Object.entries({
      left: 116,
      time: 180,
      ...inputs,
    })) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const actions = [...page.querySelectorAll("a, button")].map((b) =>
      b.textContent?.trim(),
    );
    return { page, actions };
  };

  it("fête une victoire, avec le temps qu'elle a pris", async () => {
    const { page, actions } = await show({ ranks: [me, rosa] });
    expect(page.querySelector("h1")?.textContent).toBe("Victoire !");
    expect(page.textContent).toContain("10 points en 1:04");
    expect(actions).toEqual([
      ...["Rejouer", "Succès", "Changer la partie", "Quitter"],
    ]);
    expect(page.querySelectorAll("tbody app-face")).toHaveLength(2);
    expect(page.querySelector(".me")?.textContent).toContain("Vous");
  });

  it("donne ma place dans une défaite", async () => {
    const ranks = [rosa, { ...me, kills: 1 }];
    const { page } = await show({ ranks });
    expect(page.querySelector("h1")?.textContent).toBe("Rosa l'emporte");
    expect(page.textContent).toContain("Vous finissez n° 2, avec 1 point");
    expect(page.textContent).not.toContain("1 points");
  });

  it("ne propose pas à un invité ce qui lui ferait quitter la partie", async () => {
    const guest = { ranks: [me, rosa], host: false, online: true };
    const { page, actions } = await show(guest);
    expect(actions).toEqual(["Succès", "Quitter"]);
    expect(page.textContent).toContain("L’hôte peut relancer une partie");
  });

  it("laisse l'hôte relancer, sans quitter les autres", async () => {
    const { actions } = await show({ ranks: [me, rosa], online: true });
    expect(actions).toEqual(["Rejouer", "Succès", "Quitter"]);
  });

  it("montre les succès, puis leur explication d'un appui", async () => {
    const { page } = await show({ ranks: [me, rosa] });
    expect(page.querySelector("tbody .me small")?.textContent).toBe("Sniper");
    expect(page.textContent).not.toContain("tombent à 18 m");
    const button = [...page.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "Succès",
    )!;
    button.click();
    await new Promise((done) => setTimeout(done));
    expect(page.querySelector(".stories")?.textContent).toContain(
      "tombent à 18 m",
    );
    expect(button.textContent?.trim()).toBe("Classement");
  });

  it("n'en parle pas tant qu'ils ne sont pas arrivés", async () => {
    const { actions } = await show({ ranks: [{ ...me, feats: [] }, rosa] });
    expect(actions).not.toContain("Succès");
  });
});
