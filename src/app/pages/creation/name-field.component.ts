import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from "@angular/core";
import { LONGEST_NAME } from "../../game/creations";
import { typedName } from "../../game/look-draft";
import { IconComponent } from "../../shared/icon.component";

/** Le nom du personnage, à taper dans l'en-tête */
@Component({
  selector: "app-name-field",
  imports: [IconComponent],
  template: `
    <input
      type="text"
      aria-label="Nom du personnage"
      autocomplete="off"
      spellcheck="false"
      enterkeyhint="done"
      [maxLength]="longest"
      [placeholder]="fallback()"
      [value]="name()"
      (input)="type($event)"
      (change)="type($event)"
      (keydown.enter)="leave($event)"
    />
    <app-icon name="edit" />
  `,
  styles: `
    :host {
      position: relative;
      flex: 0 1 196px;
      min-width: 0;
    }
    input {
      width: 100%;
      height: 52px;
      padding: 0 42px 0 14px;
      border: 1.5px solid var(--line);
      border-radius: 0;
      color: var(--text);
      background: #030812;
      font: inherit;
      font-size: 1.1rem;
      font-weight: 700;

      &::placeholder {
        color: var(--dim);
        opacity: 1;
      }

      &:focus-visible {
        border-color: #fff;
        outline: 2px solid #fff;
      }
    }
    app-icon {
      position: absolute;
      top: 50%;
      right: 12px;
      color: var(--accent);
      translate: 0 -50%;
      pointer-events: none;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        flex-basis: 320px;
      }
      input {
        height: 64px;
        font-size: 1.4rem;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NameFieldComponent {
  readonly name = input.required<string>();
  /** Le nom gardé si on n'en tape pas */
  readonly fallback = input.required<string>();
  readonly named = output<string>();
  protected readonly longest = LONGEST_NAME;

  protected type(event: Event) {
    const field = event.target as HTMLInputElement;
    // (un accent en cours de frappe : on attend la lettre entière)
    if ((event as InputEvent).isComposing) {
      return;
    }
    const name = typedName(field.value);
    if (name !== field.value) {
      field.value = name;
    }
    this.named.emit(name);
  }

  protected leave(event: Event) {
    (event.target as HTMLInputElement).blur();
  }
}
