import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from "@angular/core";

/** L'habillage du dernier coup : deux bandes de cinéma, et de quoi passer */
@Component({
  selector: "app-finale",
  template: `
    <p role="status">{{ title() }}</p>
    <button class="button button-quiet" type="button" (click)="skipped.emit()">
      Passer
    </button>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: end;
      justify-content: space-between;
      gap: 20px;
      padding: 0 var(--safe-x);
      animation: bars 350ms ease-out both;
      --bar: max(56px, calc(13 * var(--dvh)));
      box-shadow:
        inset 0 var(--bar) #000,
        inset 0 calc(var(--bar) * -1) #000;
    }
    p {
      height: var(--bar);
      font-size: 1.35rem;
      font-weight: 800;
      line-height: var(--bar);
      text-transform: uppercase;
      white-space: nowrap;
    }
    .button {
      min-height: 48px;
      margin-bottom: calc((var(--bar) - 48px) / 2);
    }
    @keyframes bars {
      from {
        opacity: 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinaleComponent {
  readonly title = input.required<string>();
  readonly skipped = output<void>();
}
