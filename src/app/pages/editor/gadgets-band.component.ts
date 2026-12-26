import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { isSource } from "../../craft/gadget-kinds";
import { IconComponent } from "../../shared/icon.component";
import { GadgetsState } from "./gadgets-state";
import { GADGET_KINDS } from "./labels";

/** Les mécanismes à poser : on en prend un, puis on touche où le mettre */
@Component({
  selector: "app-gadgets-band",
  imports: [IconComponent],
  template: `
    @for (one of kinds; track one.kind) {
      <button
        class="cut"
        type="button"
        [class.trigger]="one.trigger"
        [attr.aria-pressed]="works.brush() === one.kind"
        [title]="one.about"
        [attr.aria-label]="one.name"
        [attr.aria-description]="one.about"
        (click)="works.take(one.kind)"
      >
        <app-icon [name]="one.icon" />
        <span>{{ one.name }}</span>
        <em>{{ one.about }}</em>
        @if (works.count(one.kind); as count) {
          <small>{{ count }}</small>
        }
      </button>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    button {
      --corner: 9px;
      position: relative;
      display: flex;
      flex: 1 0 76px;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      height: 74px;
      padding: 9px 2px 7px;
      font-size: 0.8rem;
      font-weight: 700;
      line-height: 1.1;

      &[aria-pressed="true"] {
        --edge: #d5f8ff;
        --fill: #0b5a76;
        color: var(--text);
      }
    }
    app-icon {
      font-size: 1.4rem;
      color: var(--accent);
    }
    .trigger app-icon {
      color: #ffc93a;
    }
    small {
      position: absolute;
      top: 5px;
      right: 7px;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--dim);
    }
    em {
      display: none;
    }
    // À l'ordinateur, une ligne par pièce, avec ce qu'elle fait
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        flex-direction: column;
        overflow: visible;
      }
      button {
        display: grid;
        flex: none;
        grid-template-columns: 26px 1fr;
        gap: 1px 12px;
        align-content: center;
        justify-items: start;
        height: auto;
        min-height: 54px;
        padding: 7px 26px 7px 14px;
        font-size: 0.92rem;
        text-align: left;
      }
      app-icon {
        grid-row: 1 / 3;
        align-self: center;
      }
      em {
        display: block;
        font-size: 0.78rem;
        font-style: normal;
        font-weight: 600;
        line-height: 1.15;
        color: var(--dim);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GadgetsBandComponent {
  protected readonly works = inject(GadgetsState);
  protected readonly kinds = GADGET_KINDS.map((one) => ({
    ...one,
    trigger: isSource(one.kind),
  }));
}
