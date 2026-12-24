import { TestBed } from "@angular/core/testing";
import { DEFAULTS, saveSettings } from "../game/settings";
import { Haptics, PATTERNS } from "../haptics/haptics";
import { Cue, UiFeel, cueOf } from "./ui-feel";

describe("les retours de l'interface", () => {
  afterEach(() => {
    localStorage.clear();
    document.body.innerHTML = "";
  });

  const page = (html: string) => {
    document.body.innerHTML = html;
    return (pick: string) => cueOf(document.querySelector(pick));
  };

  it("reconnaît ce qu'on touche, même par son icône", () => {
    const cue = page(`
      <button id="menu"><i></i></button>
      <a href="#/x" id="lien">x</a>
      <button class="button-main"><i></i></button>
      <button aria-pressed="false" id="choix">Oui</button>
      <button id="retour"><app-icon name="back"></app-icon></button>
      <button data-cue="rumble" aria-pressed="false" id="fort">Oui</button>`);
    expect(cue("#menu i")).toBe("tap");
    expect(cue("#lien")).toBe("tap");
    expect(cue(".button-main i")).toBe("go");
    expect(cue("#choix")).toBe("pick");
    expect(cue("#retour app-icon")).toBe("back");
    expect(cue("#fort")).toBe("rumble");
  });

  it("ignore le décor, et les boutons du jeu qui ont déjà leur vibration", () => {
    const cue = page(`<p>x</p><button data-touch="fire">Tir</button>`);
    expect(cue("p")).toBeNull();
    expect(cue("[data-touch]")).toBeNull();
    expect(cueOf(null)).toBeNull();
  });

  it("répond aux appuis et à chaque cran d'une jauge", () => {
    const feel = TestBed.inject(UiFeel);
    const played: [Cue, number?][] = [];
    vi.spyOn(feel, "play").mockImplementation((...cue) => {
      played.push(cue);
    });
    page(`<button>x</button><input type="range" min="0" max="10" value="5" />
      <input type="text" />`);
    document.querySelector("button")!.click();
    for (const input of document.querySelectorAll("input")) {
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    expect(played).toEqual([["tap"], ["notch", 0.5]]);
  });

  it("vibre fort en cochant les vibrations, et plus du tout une fois coupées", () => {
    const buzzed: unknown[] = [];
    const feel = TestBed.inject(UiFeel);
    feel.haptics = new Haptics((steps) => buzzed.push(steps));
    saveSettings({ ...DEFAULTS, haptics: true });
    feel.play("rumble");
    expect(buzzed).toEqual([PATTERNS.rumble]);
    saveSettings({ ...DEFAULTS, haptics: false });
    feel.play("tap");
    feel.buzz("era");
    expect(buzzed).toHaveLength(1);
    saveSettings({ ...DEFAULTS, haptics: true });
    feel.buzz("era");
    expect(buzzed[1]).toEqual(PATTERNS.era);
  });
});
