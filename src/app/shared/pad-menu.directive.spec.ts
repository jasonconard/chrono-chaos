import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { PadMenuDirective } from "./pad-menu.directive";
import { UiFeel } from "./ui-feel";

@Component({
  imports: [PadMenuDirective],
  template: `<div
    appPadMenu
    [padOff]="off()"
    (back)="log.push('retour')"
    (turned)="log.push('' + $event)"
  >
    <button (click)="log.push('un')">1</button>
    <button (click)="log.push('deux')">2</button>
  </div>`,
})
class HostComponent {
  readonly log: string[] = [];
  readonly off = signal(false);
}

describe("PadMenuDirective", () => {
  const start = async () => {
    const fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const menu =
      fixture.debugElement.children[0]!.injector.get(PadMenuDirective);
    /** Ces boutons enfoncés, à cet instant (ms) */
    const padAt = (now: number, ...down: number[]) =>
      menu.update(
        {
          axes: [0, 0],
          buttons: Array.from({ length: 17 }, (_, i) => ({
            pressed: down.includes(i),
            value: 0,
          })),
        },
        now,
      );
    const pad = (...down: number[]) => padAt(0, ...down);
    pad();
    const { log, off } = fixture.componentInstance;
    const turnOff = async (now: boolean) => {
      off.set(now);
      await fixture.whenStable();
    };
    return { log, pad, padAt, turnOff };
  };

  it("choisit avec la croix et valide avec A", async () => {
    const { log, pad } = await start();
    pad(13);
    pad();
    pad(13);
    pad();
    pad(0);
    expect(log).toEqual(["deux"]);
  });

  it("suit les flèches du clavier, même quand rien n'est encore choisi", async () => {
    const { log } = await start();
    const press = () =>
      (document.activeElement ?? document.body).dispatchEvent(
        new KeyboardEvent("keydown", {
          code: "ArrowDown",
          bubbles: true,
          cancelable: true,
        }),
      );
    (document.activeElement as HTMLElement | null)?.blur();
    press();
    (document.activeElement as HTMLElement).click();
    press();
    (document.activeElement as HTMLElement).click();
    expect(log).toEqual(["un", "deux"]);
  });

  it("fait glisser une jauge tant qu'on tient la croix", async () => {
    const { padAt } = await start();
    const gauge = document.createElement("input");
    Object.assign(gauge, { type: "range", min: "20", max: "80", value: "40" });
    document.querySelector("[appPadMenu]")!.appendChild(gauge);
    gauge.focus();
    padAt(0, 15);
    padAt(16, 15);
    // (un appui bref : un seul cran)
    expect(gauge.valueAsNumber).toBe(41);
    for (let now = 32; now <= 1300; now += 16) {
      padAt(now, 15);
    }
    expect(gauge.valueAsNumber).toBeGreaterThan(55);
    padAt(1316);
    const there = gauge.valueAsNumber;
    padAt(1332);
    expect(gauge.valueAsNumber).toBe(there);
    // Peu de crans : ils défilent sans courir au bout
    Object.assign(gauge, { min: "0", max: "10", value: "0" });
    for (let now = 2000; now <= 2600; now += 16) {
      padAt(now, 15);
    }
    expect(gauge.valueAsNumber).toBeLessThan(4);
    gauge.remove();
  });

  it("ne choisit rien derrière une question ouverte", async () => {
    const { log, pad } = await start();
    const [first] = document.querySelectorAll("button");
    first!.setAttribute("inert", "");
    pad(0);
    expect(log).toEqual(["deux"]);
  });

  it("laisse la manette et les flèches à la page qui les lit", async () => {
    const { log, pad, turnOff } = await start();
    await turnOff(true);
    const arrow = new KeyboardEvent("keydown", {
      ...{ code: "ArrowDown", bubbles: true, cancelable: true },
    });
    document.body.dispatchEvent(arrow);
    expect(arrow.defaultPrevented).toBe(false);
    pad(1);
    pad();
    pad(0);
    // Le bouton encore tenu en revenant au menu ne compte pas
    await turnOff(false);
    pad(0);
    expect(log).toEqual([]);
    pad();
    pad(0);
    expect(log).toEqual(["un"]);
  });

  it("boucle du premier au dernier", async () => {
    const { log, pad } = await start();
    pad(13);
    pad();
    pad(12);
    pad();
    pad(0);
    expect(log).toEqual(["deux"]);
  });

  it("fait entendre le déplacement et le retour", async () => {
    const play = vi.spyOn(TestBed.inject(UiFeel), "play");
    const { pad } = await start();
    pad(13);
    pad();
    pad(1);
    expect(play.mock.calls).toEqual([["move"], ["back"]]);
  });

  it("change d'onglet avec L1 et R1", async () => {
    const { log, pad } = await start();
    pad(5);
    pad();
    pad(4);
    expect(log).toEqual(["1", "-1"]);
  });

  it("revient en arrière avec B", async () => {
    const { log, pad } = await start();
    pad(1);
    expect(log).toEqual(["retour"]);
  });

  it("descend d'une ligne dans une grille", async () => {
    const { log, pad } = await start();
    const page = document.body.lastElementChild!;
    const buttons = [...page.querySelectorAll("button")];
    // Le deuxième est à droite, le troisième sous le premier
    const third = buttons[0]!.cloneNode(true) as HTMLButtonElement;
    third.addEventListener("click", () => log.push("trois"));
    buttons[1]!.after(third);
    [...buttons, third].forEach((button, i) => {
      const [x, y] = [(i % 2) * 100, Math.floor(i / 2) * 100];
      button.getBoundingClientRect = () => new DOMRect(x, y, 80, 80);
    });
    buttons[0]!.focus();
    pad(13);
    pad();
    pad(0);
    expect(log).toEqual(["trois"]);
  });

  it("règle un curseur de côté, et le quitte vers le bas", async () => {
    const { pad } = await start();
    const page = document.body.lastElementChild!;
    const slider = document.createElement("input");
    Object.assign(slider, { type: "range", min: 0, max: 10, value: 5 });
    slider.step = "1";
    const heard: string[] = [];
    slider.addEventListener("input", () => heard.push(slider.value));
    page.querySelector("button")!.before(slider);
    slider.focus();
    pad(15);
    pad();
    pad(14);
    pad();
    pad(14);
    pad();
    expect(heard).toEqual(["6", "5", "4"]);
    expect(document.activeElement).toBe(slider);
    pad(13);
    expect(document.activeElement?.textContent).toBe("1");
  });

  it("dort sous un écran posé par-dessus", async () => {
    const { pad, log } = await start();
    document.body.lastElementChild!.setAttribute("inert", "");
    pad(0);
    expect(log).toEqual([]);
  });

  it("laisse les flèches de côté à un champ de texte", async () => {
    await start();
    const page = document.body.lastElementChild!.querySelector("div")!;
    const field = page.appendChild(document.createElement("input"));
    field.focus();
    const side = new KeyboardEvent("keydown", {
      ...{ code: "ArrowLeft", bubbles: true, cancelable: true },
    });
    field.dispatchEvent(side);
    expect(side.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(field);
  });
});
