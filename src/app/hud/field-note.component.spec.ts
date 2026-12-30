import { TestBed } from "@angular/core/testing";
import { type FieldNote, FieldNotes } from "../game/field-notes";
import { FieldNoteComponent } from "./field-note.component";

const TAKEN = {
  image: "data:image/jpeg;base64,AA==",
  where: {
    ...{ map: "karaoke", x: 1.5, y: 0, z: -4, yaw: 90, pitch: -10 },
    look: { x: -1, y: 0, z: 0 },
  },
  stats: null,
};

describe("commenter une capture", () => {
  const show = (works = true) => {
    const send = vi.fn<(note: FieldNote) => Promise<boolean>>(
      async () => works,
    );
    TestBed.configureTestingModule({
      providers: [{ provide: FieldNotes, useValue: { send } }],
    });
    const fixture = TestBed.createComponent(FieldNoteComponent);
    fixture.componentRef.setInput("taken", TAKEN);
    const closed: boolean[] = [];
    fixture.componentInstance.closed.subscribe((sent) => closed.push(sent));
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const text = page.querySelector("textarea")!;
    const key = (name: string, shiftKey = false) =>
      text.dispatchEvent(
        new KeyboardEvent("keydown", {
          ...{ key: name, shiftKey, bubbles: true, cancelable: true },
        }),
      );
    return { fixture, page, text, key, send, closed };
  };

  it("montre l'image et l'endroit", () => {
    const { page } = show();
    expect(page.querySelector("img")!.src).toBe(TAKEN.image);
    expect(page.querySelector("h2")!.textContent).toBe(
      "Karaoké-chō : x 1.5, y 0, z -4, angle 90° et -10°",
    );
  });

  it("Entrée envoie le commentaire avec le reste, et ferme", async () => {
    const { fixture, text, key, send, closed } = show();
    text.value = " Un trou dans le mur ";
    key("Enter", true);
    expect(send).not.toHaveBeenCalled();
    key("Enter");
    await fixture.whenStable();
    expect(send).toHaveBeenCalledExactlyOnceWith({
      ...{ ...TAKEN, comment: "Un trou dans le mur" },
    });
    expect(closed).toEqual([true]);
  });

  it("ce qu'on écrit ne commande pas le jeu, mais Échap referme", () => {
    const { key, closed } = show();
    const heard = vi.fn();
    window.addEventListener("keydown", heard);
    key("t");
    key("ArrowUp");
    expect(heard).not.toHaveBeenCalled();
    window.removeEventListener("keydown", heard);
    key("Escape");
    expect(closed).toEqual([false]);
  });

  it("pas parti : il le dit, et garde le texte", async () => {
    const { fixture, page, text, key, closed } = show(false);
    text.value = "Un trou";
    key("Enter");
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector("[role=alert]")!.textContent).toContain(
      "Pas envoyé",
    );
    expect(page.querySelector("textarea")!.value).toBe("Un trou");
    expect(closed).toEqual([]);
  });
});
