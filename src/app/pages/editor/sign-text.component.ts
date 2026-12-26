import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
  viewChild,
} from "@angular/core";
import { LONGEST_TEXT, PLACARDS, cleanText } from "../../craft/placards";
import { DecorState } from "./decor-state";

/** Ce qu'on écrit sur une pancarte, et à quoi elle ressemblera */
@Component({
  selector: "app-sign-text",
  template: `
    <section
      class="card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sign-text"
    >
      <h2 id="sign-text">Sur la pancarte</h2>
      <input
        #field
        type="text"
        aria-labelledby="sign-text"
        autocomplete="off"
        enterkeyhint="done"
        placeholder="Entrée interdite aux chevaux"
        [maxLength]="longest"
        [value]="typed()"
        (input)="typed.set(field.value)"
        (keydown.enter)="done()"
      />
      <div>
        <p class="board" [class.tower]="tower()" aria-hidden="true">
          {{ shown() || "…" }}
        </p>
        <small>{{ left() }} caractères</small>
        <button class="button" type="button" (click)="decor.closeText()">
          Annuler
        </button>
        <button class="button yes" type="button" (click)="done()">
          Terminé
        </button>
      </div>
    </section>
  `,
  styles: `
    // (en haut : le clavier du téléphone prend le bas)
    :host {
      position: fixed;
      inset: 0;
      z-index: 10;
      display: grid;
      place-content: start center;
      padding: var(--safe-y) var(--safe-x);
      background: #030812d9;
    }
    section {
      --edge: var(--accent);
      --thick: 2px;
      width: min(600px, 100%);
    }
    input {
      height: 52px;
      padding: 0 14px;
      border: 1.5px solid var(--line);
      border-radius: 0;
      color: var(--text);
      background: #030812;
      font: inherit;
      font-size: 1.2rem;
      font-weight: 700;

      &::placeholder {
        color: #6f94a6;
        font-weight: 500;
      }

      &:focus-visible {
        border-color: #fff;
        outline: 2px solid #fff;
      }
    }
    div {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .board {
      display: grid;
      flex: 0 0 150px;
      place-content: center;
      height: 60px;
      padding: 2px 8px;
      overflow: hidden;
      border: solid #9a6236;
      border-width: 5px 0;
      color: #241009;
      background: #efe6d2;
      font:
        700 0.82rem/1.1 Rockwell,
        "Noto Serif",
        Georgia,
        serif;
      text-align: center;
      text-wrap: balance;
    }
    .tower {
      border-color: #3f6fd8;
      border-bottom-width: 0;
      color: #10141c;
      background: #f2f4f6;
      font-family: inherit;
    }
    small {
      flex: 1;
      color: var(--dim);
      font-weight: 600;
    }
    .yes {
      --edge: #d5f8ff;
      --fill: var(--accent);
      color: var(--ink);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignTextComponent {
  protected readonly decor = inject(DecorState);
  protected readonly longest = LONGEST_TEXT;
  protected readonly typed = linkedSignal(() => this.decor.board()?.text ?? "");
  protected readonly shown = computed(() => cleanText(this.typed()));
  protected readonly left = computed(
    () => `${[...this.shown()].length} sur ${LONGEST_TEXT}`,
  );
  protected readonly tower = computed(
    () => PLACARDS[this.decor.board()?.piece ?? ""]?.hand === "tower",
  );
  private readonly field =
    viewChild.required<ElementRef<HTMLInputElement>>("field");

  constructor() {
    afterNextRender(() => this.field().nativeElement.select());
  }

  protected done() {
    this.decor.write(this.typed());
  }
}
