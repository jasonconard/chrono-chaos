import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from "@angular/core";

export interface Option<T> {
  readonly id: T;
  readonly name: string;
}

/** Une question et ses réponses côte à côte : une seule à la fois */
@Component({
  selector: "app-choice-row",
  template: `
    <span>{{ name() }}</span>
    <div
      role="group"
      [class]="grid() ? 'grid' : 'options'"
      [attr.aria-label]="name()"
    >
      @for (one of options(); track one.id) {
        <button
          [class]="grid() ? 'cut' : 'slant'"
          type="button"
          [attr.aria-pressed]="one.id === picked()"
          (click)="picked.set(one.id)"
        >
          {{ one.name }}
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: var(--label, 4.4rem) minmax(0, 1fr);
      align-items: center;
      font-weight: 600;
    }
    button {
      min-width: 0;
      min-height: 48px;
      padding: 0 6px;
    }
    // (un nom long prend plus de place que les autres)
    .options button {
      flex: 1 1 auto;
      padding: 0 13px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 6px;

      // (un nom long y tient sur deux lignes)
      button {
        --corner: 9px;
        font-size: 0.95rem;
        font-weight: 600;
        line-height: 1.1;

        &:not([aria-pressed="true"]) {
          --edge: #23627c;
          --fill: #04101c;
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoiceRowComponent<T extends string | number> {
  readonly name = input.required<string>();
  readonly options = input.required<readonly Option<T>[]>();
  readonly picked = model.required<T>();
  /** Trop de réponses pour une ligne : quatre par rangée */
  readonly grid = input(false);
}
