import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { HitMark, HudState } from "../game/hud-state";

/** Le viseur, et la croix qui confirme un tir au but */
@Component({
  selector: "app-crosshair",
  template: `
    @if (scope() && draw() !== "none") {
      <div class="scope"></div>
    }
    <i></i><i></i><i></i><i></i>
    @for (m of marks(); track m.id) {
      <b [class.bull]="m.bull" [class.down]="m.down"></b>
    }
  `,
  styleUrl: "./crosshair.component.scss",
  host: {
    "[class.firing]": "firing()",
    "[class.pull]": "draw() !== 'none'",
    "[class.full]": "draw() === 'full'",
    "[style.--time]": "drawTime() + 's'",
    "aria-hidden": "true",
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CrosshairComponent {
  readonly firing = input(false);
  /** L'arc qu'on tend : le viseur se resserre, puis se dore à fond */
  readonly draw = input<HudState["draw"]>("none");
  readonly drawTime = input(0);
  /** On vise dans une lunette */
  readonly scope = input(false);
  readonly mark = input<HitMark | null>(null);
  /** Un élément neuf à chaque tir au but : son animation repart de zéro */
  protected readonly marks = computed(() => {
    const mark = this.mark();
    return mark ? [mark] : [];
  });
}
