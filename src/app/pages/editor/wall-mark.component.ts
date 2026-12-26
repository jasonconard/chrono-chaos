import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { Joint } from "../../craft/blueprint";

/** L'ouverture dessinée dans le mur (52 × 52) ; indéfini : pas de mur du tout */
const HOLES: Readonly<Partial<Record<Joint, string>>> = {
  wall: "",
  door: "M18 48V17H34V48M30 33H31",
  swing: "M14 48V17H38V48M14 27Q21 28 25 32V42H14M38 27Q31 28 27 32V42H38",
  arch: "M15 48V24Q26 8 37 24V48",
  window: "M15 19H37V35H15ZM26 19V35M15 27H37",
  glass: "M9 14H43V44H9ZM16 34L26 20M24 40L36 23",
  curtain: "M9 13H43V48H9ZM15 40L27 22M24 44L38 23",
};
const RAILS = "M5 28H47M9 28V48M17 28V48M26 28V48M35 28V48M43 28V48";
const BARS = "M5 14H47M5 31H47M9 9V48M17.5 9V48M26 9V48M34.5 9V48M43 9V48";
const MERLONS = "M7 48V20H17V33H21V20H31V33H35V20H45V48M7 40H45";
const RAILINGS: Readonly<Partial<Record<Joint, string>>> = {
  bars: BARS,
  battlement: MERLONS,
};

/** Un morceau de mur, comme sur un plan : le mur en cyan, l'ouverture en jaune */
@Component({
  selector: "app-wall-mark",
  template: `
    <svg viewBox="0 4 52 48">
      @if (kind() === "none") {
        <path class="wall" d="M5 48H14M20 48H32M38 48H47" />
      } @else if (hole() === undefined) {
        <path class="wall" d="M5 48H47" />
        <path class="hole" [attr.d]="rails()" />
      } @else {
        <path class="wall plain" d="M5 9H47V48H5Z" />
        <path class="hole" [attr.d]="hole()" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      width: 46px;
      height: 42px;
    }
    svg {
      width: 100%;
      height: 100%;
      fill: none;
      stroke-width: 2.4;
    }
    .wall {
      stroke: var(--accent);
    }
    .plain {
      fill: #35e0ff2e;
    }
    .hole {
      stroke: #ffd42a;
    }
    .plain + .hole {
      fill: var(--ink);
    }
  `,
  host: { "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WallMarkComponent {
  readonly kind = input.required<Joint>();
  protected readonly hole = computed(() => HOLES[this.kind()]);
  protected readonly rails = computed(() => RAILINGS[this.kind()] ?? RAILS);
}
