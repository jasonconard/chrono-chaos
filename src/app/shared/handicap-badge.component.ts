import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { HANDICAP_NAMES } from "../game/handicap-names";
import type { Handicap } from "../sim/handicap";
import { IconComponent } from "./icon.component";

/** Le handicap d'un joueur, à côté de son nom */
@Component({
  selector: "app-handicap-badge",
  imports: [IconComponent],
  template: `
    <app-icon [name]="handicap() === 'boost' ? 'thumb' : 'weight'" />
    <span class="unseen">Handicap : </span>
    <span [class.unseen]="tight()">{{ names[handicap()] }}</span>
  `,
  host: {
    "[class.aid]": "handicap() === 'boost'",
    "[title]": "names[handicap()]",
  },
  styles: `
    :host {
      display: inline-flex;
      gap: 4px;
      align-items: center;
      padding: 2px 7px 2px 5px;
      border: 1.5px solid currentColor;
      color: #ffa14a;
      background: #04101c;
      font-size: 0.75rem;
      font-weight: 700;
      line-height: 1.2;
      vertical-align: middle;
      white-space: nowrap;
    }

    :host(.aid) {
      color: #7dff9a;
    }

    app-icon {
      width: 15px;
      height: 15px;
    }

    .unseen {
      position: absolute;
      overflow: hidden;
      width: 1px;
      height: 1px;
      clip-path: inset(50%);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HandicapBadgeComponent {
  readonly handicap = input.required<Handicap>();
  /** L'icône seule, quand la place manque */
  readonly tight = input(false);
  protected readonly names = HANDICAP_NAMES;
}
