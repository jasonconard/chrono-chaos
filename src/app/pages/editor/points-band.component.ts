import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import type { PointChoice } from "../../craft/points";
import { IconComponent } from "../../shared/icon.component";
import { POINT_KINDS } from "./labels";
import { PointsState } from "./points-state";

/** Les points de jeu à poser : on en prend un, puis chaque toucher en pose un autre */
@Component({
  selector: "app-points-band",
  imports: [IconComponent],
  template: `
    @for (one of kinds; track one.name) {
      <button
        class="cut"
        type="button"
        [style.--tone]="one.tone"
        [attr.aria-pressed]="chosen(one.choice)"
        [title]="one.about"
        [attr.aria-label]="one.name"
        [attr.aria-description]="one.about"
        (click)="points.take(one.choice)"
      >
        @if (one.icon; as icon) {
          <app-icon [name]="icon" />
        } @else {
          <b>{{ one.text }}</b>
        }
        <span>{{ one.name }}</span>
        @if (points.count(one.choice); as count) {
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
      flex: 1 0 66px;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      height: 74px;
      padding: 9px 2px 7px;
      font-size: 0.8rem;
      font-weight: 700;

      &[aria-pressed="true"] {
        --edge: #d5f8ff;
        --fill: #0b5a76;
      }
    }
    app-icon {
      font-size: 1.4rem;
      color: var(--tone);
    }
    b {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border: 2.5px solid var(--tone);
      border-radius: 4px;
      color: var(--tone);
      font-size: 1.05rem;
      line-height: 1;
    }
    small {
      position: absolute;
      top: 5px;
      right: 7px;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--dim);
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        overflow: visible;
      }
      button {
        height: 84px;
        padding-block: 12px 9px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PointsBandComponent {
  protected readonly points = inject(PointsState);
  protected readonly kinds = POINT_KINDS;

  protected chosen(choice: PointChoice): boolean {
    return JSON.stringify(this.points.brush()) === JSON.stringify(choice);
  }
}
