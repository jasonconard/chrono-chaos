import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { PadMenuDirective } from "./pad-menu.directive";

@Component({
  imports: [PadMenuDirective],
  template: `<div appPadMenu (back)="log.push('retour')">
    <button (click)="log.push('un')">1</button>
    <button (click)="log.push('deux')">2</button>
  </div>`,
})
class HostComponent {
  readonly log: string[] = [];
}

describe("PadMenuDirective", () => {
  const start = async () => {
    const fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const menu =
      fixture.debugElement.children[0]!.injector.get(PadMenuDirective);
    const pad = (...down: number[]) =>
      menu.update({
        axes: [0, 0],
        buttons: Array.from({ length: 17 }, (_, i) => ({
          pressed: down.includes(i),
          value: 0,
        })),
      });
    pad();
    return { log: fixture.componentInstance.log, pad };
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

  it("boucle du premier au dernier", async () => {
    const { log, pad } = await start();
    pad(13);
    pad();
    pad(12);
    pad();
    pad(0);
    expect(log).toEqual(["deux"]);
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
});
