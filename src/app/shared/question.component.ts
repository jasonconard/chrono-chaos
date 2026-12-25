import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
} from "@angular/core";

export interface Question {
  readonly title: string;
  readonly text: string;
  readonly yes: string;
  /** Absent : un simple message, à fermer */
  readonly no?: string;
}

/** Une question posée dans la page, au-dessus de tout le reste */
@Component({
  selector: "app-question",
  template: `
    <section
      class="card"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="question-title"
      aria-describedby="question-text"
    >
      <h2 id="question-title">{{ asked().title }}</h2>
      <p id="question-text">{{ asked().text }}</p>
      <div>
        @if (asked().no; as no) {
          <button class="button" type="button" (click)="answered.emit(false)">
            {{ no }}
          </button>
        }
        <button class="button yes" type="button" (click)="answered.emit(true)">
          {{ asked().yes }}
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
      background: #030812d9;
    }
    section {
      --edge: var(--accent);
      --thick: 2px;
      width: min(460px, 100%);
      padding: 22px 26px;
    }
    div {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 6px;
    }
    .yes {
      --edge: #d5f8ff;
      --fill: var(--accent);
      color: var(--ink);

      &:focus-visible {
        --edge: #fff;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionComponent {
  readonly asked = input.required<Question>();
  readonly answered = output<boolean>();

  constructor() {
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // (la réponse prudente est la première)
    afterNextRender(() =>
      page
        .querySelector("button")
        ?.focus({ focusVisible: true } as FocusOptions),
    );
  }
}
