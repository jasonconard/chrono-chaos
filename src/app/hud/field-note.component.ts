import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { FieldNotes, type FieldNote } from "../game/field-notes";
import { PadMenuDirective } from "../shared/pad-menu.directive";
import { MAPS, knownMap } from "../sim/maps";

/** Une capture prise en balade : on dit ce qui ne va pas, et on l'envoie */
@Component({
  selector: "app-field-note",
  imports: [PadMenuDirective],
  template: `
    <section
      class="card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-title"
      appPadMenu
      (back)="closed.emit(false)"
    >
      <h2 id="note-title">{{ place() }}</h2>
      <img [src]="taken().image" alt="La capture" />
      <textarea
        #text
        aria-label="Commentaire"
        placeholder="Qu’est-ce qui ne va pas ici ?"
        rows="3"
        (keydown)="typed($event)"
      ></textarea>
      @if (failed()) {
        <p role="alert">Pas envoyé : le serveur ne répond pas. Réessayez.</p>
      }
      <div>
        <button class="button" type="button" (click)="closed.emit(false)">
          Annuler
        </button>
        <button
          class="button button-main"
          type="button"
          [disabled]="sending()"
          (click)="send()"
        >
          Envoyer
        </button>
      </div>
    </section>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 10;
      display: grid;
      place-content: center;
      padding: var(--safe-y) var(--safe-x);
      background: #030812b3;
    }
    section {
      display: grid;
      gap: 10px;
      width: min(620px, 100%);
      padding: 16px 20px;
    }
    h2,
    p {
      margin: 0;
    }
    img {
      justify-self: center;
      max-width: 100%;
      max-height: calc(42 * var(--dvh));
    }
    textarea {
      box-sizing: border-box;
      width: 100%;
      padding: 10px 12px;
      border: 1.5px solid var(--line);
      color: inherit;
      font: inherit;
      font-size: 1rem;
      background: #04101c;
      resize: none;

      &:focus-visible {
        outline: 2px solid var(--accent);
      }
    }
    div {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
    }
  `,
  host: { "(window:keydown.escape)": "closed.emit(false)" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldNoteComponent {
  readonly taken = input.required<Omit<FieldNote, "comment">>();
  /** Vrai : c'est parti ; faux : on y renonce */
  readonly closed = output<boolean>();
  protected readonly sending = signal(false);
  protected readonly failed = signal(false);
  protected readonly place = computed(() => {
    const { map, x, y, z, yaw, pitch } = this.taken().where;
    const known = knownMap(map);
    const name = known ? MAPS[known].name : map;
    return `${name} : x ${x}, y ${y}, z ${z}, angle ${yaw}° et ${pitch}°`;
  });
  private readonly notes = inject(FieldNotes);
  private readonly text =
    viewChild.required<ElementRef<HTMLTextAreaElement>>("text");

  constructor() {
    afterNextRender(() => this.text().nativeElement.focus());
  }

  /** Entrée envoie, Maj + Entrée passe à la ligne ; le reste ne va qu'au texte */
  protected typed(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      return;
    }
    event.stopPropagation();
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void this.send();
    }
  }

  protected async send(): Promise<void> {
    if (this.sending()) {
      return;
    }
    this.sending.set(true);
    this.failed.set(false);
    const comment = this.text().nativeElement.value.trim();
    const sent = await this.notes.send({ ...this.taken(), comment });
    this.sending.set(false);
    if (sent) {
      this.closed.emit(true);
    } else {
      this.failed.set(true);
    }
  }
}
